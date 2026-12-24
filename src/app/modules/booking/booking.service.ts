import httpStatus from "http-status";
import { Prisma } from "../../../../generated/prisma/client";
import {
  BookingStatus,
  PaymentStatus,
  UserRole,
} from "../../../../generated/prisma/enums";
import { getStripe, isStripeConfigured } from "../../../config/stripe.config";
import { prisma } from "../../../lib/prisma";
import ApiError from "../../errorHelpers/ApiError";
import {
  buildPaginationMeta,
  paginationHelper,
} from "../../helpers/paginationHelper";
import { IAuthUser } from "../../interfaces/common";
import { writeAuditLog } from "../../utils/auditLog";
import { buildDateRangeFilter } from "../../utils/dateFilter";
import {
  sendBookingApprovedEmail,
  sendBookingRejectedEmail,
} from "../../utils/emailTemplates";
import logger from "../../utils/logger";

const ACTIVE_BOOKING_STATUSES: BookingStatus[] = [
  BookingStatus.PENDING,
  BookingStatus.APPROVED,
  BookingStatus.PAID,
];

const SEAT_LOCK_STATUSES: BookingStatus[] = [
  BookingStatus.APPROVED,
  BookingStatus.PAID,
];

const bookingInclude = {
  student: {
    select: {
      id: true,
      fullName: true,
      email: true,
      phoneNumber: true,
      university: true,
      gender: true,
      profilePhoto: true,
    },
  },
  approvedBy: {
    select: { id: true, fullName: true, email: true, role: true },
  },
  seat: {
    include: {
      room: {
        include: {
          hostel: {
            include: {
              manager: {
                select: {
                  id: true,
                  fullName: true,
                  email: true,
                  phoneNumber: true,
                },
              },
            },
          },
        },
      },
    },
  },
  payments: {
    orderBy: { createdAt: "desc" as const },
    include: {
      invoice: {
        select: {
          id: true,
          invoiceNumber: true,
          status: true,
          pdfUrl: true,
          issuedAt: true,
        },
      },
    },
  },
} as const;

function parseDateOnlyUtc(dateStr: string): Date {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

function computeStayEndDate(startDate: Date, months: number): Date {
  const targetYear = startDate.getUTCFullYear();
  const targetMonth = startDate.getUTCMonth() + months;
  const day = startDate.getUTCDate();
  const end = new Date(Date.UTC(targetYear, targetMonth, 1));
  const lastDayOfTargetMonth = new Date(
    Date.UTC(end.getUTCFullYear(), end.getUTCMonth() + 1, 0),
  ).getUTCDate();
  end.setUTCDate(Math.min(day, lastDayOfTargetMonth));
  end.setUTCHours(23, 59, 59, 999);
  return end;
}

function isBookingUnexpiredActive(
  booking: { status: BookingStatus; startDate: Date; months: number },
  now = new Date(),
): boolean {
  if (
    booking.status === BookingStatus.PENDING ||
    booking.status === BookingStatus.APPROVED
  ) {
    return true;
  }
  if (booking.status === BookingStatus.PAID) {
    return computeStayEndDate(booking.startDate, booking.months).getTime() > now.getTime();
  }
  return false;
}

function assertNotPastDate(dateStr: string) {
  const target = parseDateOnlyUtc(dateStr);
  const now = new Date();
  const todayUtc = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  );
  if (Number.isNaN(target.getTime()) || target.getTime() < todayUtc.getTime()) {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      "Start date cannot be in the past.",
    );
  }
  return target;
}

export async function expireOpenSessionsForBooking(bookingId: string) {
  const pendingPayments = await prisma.payment.findMany({
    where: { bookingId, status: PaymentStatus.PENDING },
  });

  if (pendingPayments.length === 0) return;

  if (isStripeConfigured()) {
    const stripe = getStripe();
    for (const p of pendingPayments) {
      if (p.stripeSessionId.startsWith("cs_")) {
        await stripe.checkout.sessions
          .expire(p.stripeSessionId)
          .catch((err) =>
            logger.warn(
              { err: err.message, sessionId: p.stripeSessionId },
              "Failed to expire Stripe session",
            ),
          );
      }
    }
  }

  await prisma.payment.updateMany({
    where: { bookingId, status: PaymentStatus.PENDING },
    data: { status: PaymentStatus.EXPIRED },
  });
}

const createBooking = async (
  student: IAuthUser,
  payload: { seatId: string; startDate: string; months: number; note?: string | null },
) => {
  const startDate = assertNotPastDate(payload.startDate);

  const studentRecord = await prisma.user.findUnique({
    where: { id: student.id },
    select: { id: true, gender: true, status: true, role: true },
  });

  if (!studentRecord) {
    throw new ApiError(httpStatus.NOT_FOUND, "Student account not found.");
  }
  if (
    !studentRecord.gender ||
    (studentRecord.gender !== "MALE" && studentRecord.gender !== "FEMALE")
  ) {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      "Please set your gender to Male or Female in your profile before applying for a seat.",
    );
  }

  return prisma.$transaction(async (tx) => {
    const seat = await tx.seat.findUnique({
      where: { id: payload.seatId },
      include: {
        room: {
          include: { hostel: true },
        },
      },
    });

    if (!seat || !seat.isActive || seat.room.deletedAt || seat.room.hostel.deletedAt) {
      throw new ApiError(httpStatus.NOT_FOUND, "Selected seat is not available.");
    }

    if (!seat.room.hostel.isPublished) {
      throw new ApiError(
        httpStatus.BAD_REQUEST,
        "This hostel is not currently accepting applications.",
      );
    }

    if (studentRecord.gender !== seat.room.hostel.genderType) {
      const hostelKind =
        seat.room.hostel.genderType === "FEMALE" ? "girls" : "boys";
      const studentKind = studentRecord.gender === "FEMALE" ? "Female" : "Male";
      throw new ApiError(
        httpStatus.BAD_REQUEST,
        `${studentKind} students cannot book a seat in a ${hostelKind} hostel.`,
      );
    }

    const now = new Date();

    // 1. Block duplicate booking in the same hostel until existing stay expires
    const sameHostelBookings = await tx.booking.findMany({
      where: {
        studentId: student.id,
        status: { in: ACTIVE_BOOKING_STATUSES },
        seat: {
          room: {
            hostelId: seat.room.hostelId,
          },
        },
      },
      include: {
        seat: {
          include: { room: true },
        },
      },
    });

    const activeSameHostel = sameHostelBookings.find((b) =>
      isBookingUnexpiredActive(b, now),
    );
    if (activeSameHostel) {
      if (activeSameHostel.status === BookingStatus.PAID) {
        const endDateStr = computeStayEndDate(
          activeSameHostel.startDate,
          activeSameHostel.months,
        )
          .toISOString()
          .slice(0, 10);
        throw new ApiError(
          httpStatus.CONFLICT,
          `You already have an active paid seat in ${seat.room.hostel.name} (Room ${activeSameHostel.seat.room.roomNumber}, Seat ${activeSameHostel.seat.label}) valid until ${endDateStr}. You cannot book another seat in the same hostel before it expires.`,
        );
      }
      throw new ApiError(
        httpStatus.CONFLICT,
        `You already have an active ${activeSameHostel.status.toLowerCase()} booking in ${seat.room.hostel.name} (Room ${activeSameHostel.seat.room.roomNumber}, Seat ${activeSameHostel.seat.label}).`,
      );
    }

    // 2. Keep 1 active unexpired booking rule across all hostels
    const otherActiveBookings = await tx.booking.findMany({
      where: {
        studentId: student.id,
        status: { in: ACTIVE_BOOKING_STATUSES },
      },
      select: { id: true, status: true, startDate: true, months: true },
    });
    if (otherActiveBookings.some((b) => isBookingUnexpiredActive(b, now))) {
      throw new ApiError(
        httpStatus.CONFLICT,
        "You already have an active booking or pending application.",
      );
    }

    const seatTaken = await tx.booking.findFirst({
      where: {
        seatId: seat.id,
        status: { in: SEAT_LOCK_STATUSES },
      },
      select: { id: true },
    });
    if (seatTaken) {
      throw new ApiError(
        httpStatus.CONFLICT,
        "This seat is already occupied or held for another student.",
      );
    }

    // Server calculates rent snapshot & totalAmount
    const monthlyRent = seat.room.monthlyRent;
    const totalAmount = monthlyRent * payload.months;

    return tx.booking.create({
      data: {
        studentId: student.id,
        seatId: seat.id,
        status: BookingStatus.PENDING,
        startDate,
        months: payload.months,
        monthlyRent,
        totalAmount,
        note: payload.note?.trim() || null,
      },
      include: bookingInclude,
    });
  });
};

const getMyBookings = async (
  student: IAuthUser,
  params: {
    status?: BookingStatus;
    search?: string;
    dateFrom?: string;
    dateTo?: string;
    page?: number;
    limit?: number;
  } = {},
) => {
  const { page, limit, skip } = paginationHelper.calculatePagination(params);
  const andConditions: Prisma.BookingWhereInput[] = [
    { studentId: student.id },
  ];
  if (params.status) andConditions.push({ status: params.status });
  const dateFilter = buildDateRangeFilter(params.dateFrom, params.dateTo);
  if (dateFilter) andConditions.push({ createdAt: dateFilter });
  if (params.search) {
    andConditions.push({
      OR: [
        { id: { contains: params.search, mode: "insensitive" } },
        {
          seat: {
            room: {
              hostel: { name: { contains: params.search, mode: "insensitive" } },
            },
          },
        },
        {
          seat: {
            room: {
              hostel: { city: { contains: params.search, mode: "insensitive" } },
            },
          },
        },
      ],
    });
  }

  const where: Prisma.BookingWhereInput = { AND: andConditions };
  const [data, total] = await Promise.all([
    prisma.booking.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: "desc" },
      include: bookingInclude,
    }),
    prisma.booking.count({ where }),
  ]);

  return {
    meta: buildPaginationMeta(page, limit, total),
    data,
  };
};

const getBookingById = async (id: string, viewer: IAuthUser) => {
  const booking = await prisma.booking.findUnique({
    where: { id },
    include: bookingInclude,
  });

  if (!booking) {
    throw new ApiError(httpStatus.NOT_FOUND, "Booking not found.");
  }

  const isStudentOwner = booking.studentId === viewer.id;
  const isManagerOwner = booking.seat.room.hostel.managerId === viewer.id;
  const isAdmin = viewer.role === UserRole.ADMIN;

  if (!isStudentOwner && !isManagerOwner && !isAdmin) {
    throw new ApiError(httpStatus.FORBIDDEN, "Access denied.");
  }

  return booking;
};

const updatePendingBooking = async (
  id: string,
  student: IAuthUser,
  payload: { startDate?: string; months?: number; note?: string | null },
) => {
  const booking = await prisma.booking.findUnique({ where: { id } });
  if (!booking) throw new ApiError(httpStatus.NOT_FOUND, "Booking not found.");
  if (booking.studentId !== student.id && student.role !== UserRole.ADMIN) {
    throw new ApiError(httpStatus.FORBIDDEN, "Access denied.");
  }
  if (booking.status !== BookingStatus.PENDING) {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      "Only pending applications can be edited.",
    );
  }

  const nextStartDate = payload.startDate
    ? assertNotPastDate(payload.startDate)
    : booking.startDate;
  const nextMonths = payload.months ?? booking.months;
  const nextTotal = booking.monthlyRent * nextMonths;

  return prisma.booking.update({
    where: { id },
    data: {
      startDate: nextStartDate,
      months: nextMonths,
      totalAmount: nextTotal,
      note: payload.note !== undefined ? payload.note?.trim() || null : booking.note,
    },
    include: bookingInclude,
  });
};

const cancelBooking = async (
  id: string,
  actor: IAuthUser,
  reason?: string,
  ip?: string,
) => {
  const booking = await prisma.booking.findUnique({
    where: { id },
    include: { seat: { include: { room: { include: { hostel: true } } } } },
  });
  if (!booking) throw new ApiError(httpStatus.NOT_FOUND, "Booking not found.");

  const isOwner = booking.studentId === actor.id;
  const isAdmin = actor.role === UserRole.ADMIN;
  if (!isOwner && !isAdmin) {
    throw new ApiError(
      httpStatus.FORBIDDEN,
      "You can only cancel your own booking.",
    );
  }

  const allowedStatuses: BookingStatus[] = isAdmin
    ? [BookingStatus.PENDING, BookingStatus.APPROVED, BookingStatus.PAID]
    : [BookingStatus.PENDING, BookingStatus.APPROVED];

  if (!allowedStatuses.includes(booking.status)) {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      "This booking can no longer be cancelled.",
    );
  }

  await expireOpenSessionsForBooking(id);

  const cancelReason =
    reason?.trim() ||
    (isAdmin && !isOwner ? "Cancelled by admin." : "Cancelled by student.");

  const updated = await prisma.booking.update({
    where: { id },
    data: {
      status: BookingStatus.CANCELLED,
      cancelReason,
      cancelledAt: new Date(),
    },
    include: bookingInclude,
  });

  if (isAdmin) {
    await writeAuditLog({
      actorId: actor.id,
      action: "BOOKING_CANCELLED",
      targetType: "Booking",
      targetId: id,
      deviceIp: ip,
      metadata: {
        reason: cancelReason,
        hostel: booking.seat.room.hostel.name,
      },
    });
  }

  return updated;
};

const deleteBooking = async (id: string, actor: IAuthUser) => {
  const booking = await prisma.booking.findUnique({
    where: { id },
    include: { _count: { select: { payments: true } } },
  });
  if (!booking) throw new ApiError(httpStatus.NOT_FOUND, "Booking not found.");
  if (booking.studentId !== actor.id && actor.role !== UserRole.ADMIN) {
    throw new ApiError(httpStatus.FORBIDDEN, "Access denied.");
  }
  const deletable: BookingStatus[] = [
    BookingStatus.REJECTED,
    BookingStatus.CANCELLED,
  ];
  if (!deletable.includes(booking.status)) {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      "Only rejected or cancelled bookings can be deleted.",
    );
  }
  if (booking._count.payments > 0) {
    throw new ApiError(
      httpStatus.CONFLICT,
      "Bookings with payment records cannot be deleted.",
    );
  }

  await prisma.booking.delete({ where: { id } });
  return null;
};

const listManagerBookings = async (
  actor: IAuthUser,
  params: {
    status?: BookingStatus;
    search?: string;
    dateFrom?: string;
    dateTo?: string;
    page?: number;
    limit?: number;
  },
) => {
  const { page, limit, skip } = paginationHelper.calculatePagination(params);

  const andConditions: Prisma.BookingWhereInput[] = [];
  if (actor.role !== UserRole.ADMIN) {
    andConditions.push({
      seat: { room: { hostel: { managerId: actor.id } } },
    });
  }
  if (params.status) {
    andConditions.push({ status: params.status });
  }
  const dateFilter = buildDateRangeFilter(params.dateFrom, params.dateTo);
  if (dateFilter) andConditions.push({ createdAt: dateFilter });
  if (params.search) {
    andConditions.push({
      OR: [
        { id: { contains: params.search, mode: "insensitive" } },
        { student: { fullName: { contains: params.search, mode: "insensitive" } } },
        { student: { email: { contains: params.search, mode: "insensitive" } } },
        {
          seat: {
            room: {
              hostel: { name: { contains: params.search, mode: "insensitive" } },
            },
          },
        },
      ],
    });
  }

  const where: Prisma.BookingWhereInput = andConditions.length
    ? { AND: andConditions }
    : {};

  const [data, total] = await Promise.all([
    prisma.booking.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: "desc" },
      include: bookingInclude,
    }),
    prisma.booking.count({ where }),
  ]);

  return {
    meta: buildPaginationMeta(page, limit, total),
    data,
  };
};

const approveBooking = async (id: string, actor: IAuthUser) => {
  const booking = await prisma.$transaction(async (tx) => {
    const existing = await tx.booking.findUnique({
      where: { id },
      include: bookingInclude,
    });
    if (!existing) throw new ApiError(httpStatus.NOT_FOUND, "Booking not found.");

    const isOwner = existing.seat.room.hostel.managerId === actor.id;
    if (!isOwner && actor.role !== UserRole.ADMIN) {
      throw new ApiError(httpStatus.FORBIDDEN, "Not allowed to approve this booking.");
    }
    if (existing.status !== BookingStatus.PENDING) {
      throw new ApiError(
        httpStatus.BAD_REQUEST,
        "Only pending applications can be approved.",
      );
    }

    const studentOtherSameHostel = await tx.booking.findMany({
      where: {
        id: { not: id },
        studentId: existing.studentId,
        status: { in: SEAT_LOCK_STATUSES },
        seat: { room: { hostelId: existing.seat.room.hostelId } },
      },
      select: { id: true, status: true, startDate: true, months: true },
    });
    if (studentOtherSameHostel.some((b) => isBookingUnexpiredActive(b))) {
      throw new ApiError(
        httpStatus.CONFLICT,
        "This student already has an approved or active paid seat in this hostel.",
      );
    }

    const seatTaken = await tx.booking.findFirst({
      where: {
        id: { not: id },
        seatId: existing.seatId,
        status: { in: SEAT_LOCK_STATUSES },
      },
      select: { id: true },
    });
    if (seatTaken) {
      throw new ApiError(
        httpStatus.CONFLICT,
        "This seat is already held or occupied by another approved/paid booking.",
      );
    }

    const approvedAt = new Date();
    const paymentDueAt = new Date(approvedAt.getTime() + 48 * 60 * 60 * 1000);

    return tx.booking.update({
      where: { id },
      data: {
        status: BookingStatus.APPROVED,
        approvedById: actor.id,
        approvedAt,
        paymentDueAt,
      },
      include: bookingInclude,
    });
  });

  // Fire-and-forget approval email notification
  if (booking.paymentDueAt) {
    void sendBookingApprovedEmail(booking.student.email, {
      studentName: booking.student.fullName,
      hostelName: booking.seat.room.hostel.name,
      roomNumber: booking.seat.room.roomNumber,
      seatLabel: booking.seat.label,
      totalAmount: booking.totalAmount,
      paymentDueAt: booking.paymentDueAt,
    }).catch((err) =>
      logger.warn({ err, bookingId: id }, "Failed to send booking approval email"),
    );
  }

  return booking;
};

const rejectBooking = async (
  id: string,
  actor: IAuthUser,
  reason: string,
) => {
  const existing = await prisma.booking.findUnique({
    where: { id },
    include: bookingInclude,
  });
  if (!existing) throw new ApiError(httpStatus.NOT_FOUND, "Booking not found.");

  const isOwner = existing.seat.room.hostel.managerId === actor.id;
  if (!isOwner && actor.role !== UserRole.ADMIN) {
    throw new ApiError(httpStatus.FORBIDDEN, "Not allowed to reject this booking.");
  }
  if (existing.status !== BookingStatus.PENDING) {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      "Only pending applications can be rejected.",
    );
  }

  const updated = await prisma.booking.update({
    where: { id },
    data: {
      status: BookingStatus.REJECTED,
      rejectionReason: reason.trim(),
      approvedById: actor.id,
      approvedAt: new Date(),
    },
    include: bookingInclude,
  });

  void sendBookingRejectedEmail(updated.student.email, {
    studentName: updated.student.fullName,
    hostelName: updated.seat.room.hostel.name,
    roomNumber: updated.seat.room.roomNumber,
    seatLabel: updated.seat.label,
    reason: reason.trim(),
  }).catch((err) =>
    logger.warn({ err, bookingId: id }, "Failed to send booking rejection email"),
  );

  return updated;
};

const completeBooking = async (id: string, actor: IAuthUser) => {
  const existing = await prisma.booking.findUnique({
    where: { id },
    include: { seat: { include: { room: { include: { hostel: true } } } } },
  });
  if (!existing) throw new ApiError(httpStatus.NOT_FOUND, "Booking not found.");

  const isOwner = existing.seat.room.hostel.managerId === actor.id;
  if (!isOwner && actor.role !== UserRole.ADMIN) {
    throw new ApiError(httpStatus.FORBIDDEN, "Not allowed to complete this booking.");
  }
  if (existing.status !== BookingStatus.PAID) {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      "Only paid bookings can be marked as completed.",
    );
  }

  return prisma.booking.update({
    where: { id },
    data: {
      status: BookingStatus.COMPLETED,
      completedAt: new Date(),
    },
    include: bookingInclude,
  });
};

export const bookingService = {
  createBooking,
  getMyBookings,
  getBookingById,
  updatePendingBooking,
  cancelBooking,
  deleteBooking,
  listManagerBookings,
  approveBooking,
  rejectBooking,
  completeBooking,
  bookingInclude,
};
