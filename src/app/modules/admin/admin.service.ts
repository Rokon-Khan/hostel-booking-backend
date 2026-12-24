import httpStatus from "http-status";
import { Prisma } from "../../../../generated/prisma/client";
import {
  BookingStatus,
  PaymentStatus,
  ReviewStatus,
  UserRole,
  UserStatus,
} from "../../../../generated/prisma/enums";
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
  bookingService,
  expireOpenSessionsForBooking,
} from "../booking/booking.service";
import { paymentService } from "../payment/payment.service";
import { userService } from "../user/user.service";

function buildLastMonthsBuckets(monthsCount = 6) {
  const now = new Date();
  const buckets: Array<{ key: string; label: string; revenue: number }> = [];
  for (let i = monthsCount - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
    const label = d.toLocaleString("en-GB", { month: "short", timeZone: "UTC" });
    buckets.push({ key, label, revenue: 0 });
  }
  return buckets;
}

const listUsers = async (params: {
  search?: string;
  role?: string;
  status?: string;
  dateFrom?: string;
  dateTo?: string;
  page?: number;
  limit?: number;
}) => {
  return userService.getAllFromDB(
    {
      searchTerm: params.search,
      role: params.role,
      status: params.status,
      dateFrom: params.dateFrom,
      dateTo: params.dateTo,
    },
    { page: params.page, limit: params.limit },
  );
};

const changeUserRole = async (
  admin: IAuthUser,
  userId: string,
  nextRole: UserRole,
  ip?: string,
) => {
  if (admin.id === userId) {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      "You cannot change your own role.",
    );
  }

  const target = await prisma.user.findUnique({ where: { id: userId } });
  if (!target || target.status === UserStatus.DELETED) {
    throw new ApiError(httpStatus.NOT_FOUND, "User not found.");
  }

  if (target.role === nextRole) {
    return target;
  }

  if (target.role === UserRole.MANAGER && nextRole !== UserRole.MANAGER) {
    const hostelCount = await prisma.hostel.count({
      where: { managerId: userId, deletedAt: null },
    });
    if (hostelCount > 0) {
      throw new ApiError(
        httpStatus.CONFLICT,
        "This manager still owns active hostels. Reassign or delete them before changing the role.",
      );
    }
  }

  const updated = await prisma.$transaction(async (tx) => {
    const user = await tx.user.update({
      where: { id: userId },
      data: { role: nextRole },
      select: {
        id: true,
        email: true,
        fullName: true,
        phoneNumber: true,
        profilePhoto: true,
        role: true,
        status: true,
        university: true,
        gender: true,
        isEmailVerified: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    await writeAuditLog(
      {
        actorId: admin.id,
        action: "ROLE_CHANGED",
        targetType: "User",
        targetId: user.id,
        deviceIp: ip,
        metadata: {
          name: user.fullName,
          from: target.role,
          to: nextRole,
        },
      },
      tx,
    );

    return user;
  });

  return updated;
};

const changeUserStatus = async (
  admin: IAuthUser,
  userId: string,
  nextStatus: UserStatus,
  reason?: string,
  ip?: string,
) => {
  if (admin.id === userId) {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      "You cannot block or deactivate your own account.",
    );
  }

  const target = await prisma.user.findUnique({ where: { id: userId } });
  if (!target || target.status === UserStatus.DELETED) {
    throw new ApiError(httpStatus.NOT_FOUND, "User not found.");
  }

  if (target.status === nextStatus) {
    return target;
  }

  if (nextStatus === UserStatus.BLOCKED) {
    // Expire open Stripe sessions on any APPROVED bookings belonging to this user
    const approvedBookings = await prisma.booking.findMany({
      where: { studentId: userId, status: BookingStatus.APPROVED },
      select: { id: true },
    });

    for (const b of approvedBookings) {
      await expireOpenSessionsForBooking(b.id);
    }

    return prisma.$transaction(async (tx) => {
      const updatedUser = await tx.user.update({
        where: { id: userId },
        data: { status: nextStatus },
        select: {
          id: true,
          email: true,
          fullName: true,
          role: true,
          status: true,
          updatedAt: true,
        },
      });

      if (approvedBookings.length > 0) {
        await tx.booking.updateMany({
          where: { id: { in: approvedBookings.map((b) => b.id) } },
          data: {
            status: BookingStatus.CANCELLED,
            cancelReason: reason?.trim() || "Account blocked by admin.",
            cancelledAt: new Date(),
          },
        });
      }

      await writeAuditLog(
        {
          actorId: admin.id,
          action: "USER_BLOCKED",
          targetType: "User",
          targetId: userId,
          deviceIp: ip,
          metadata: {
            name: target.fullName,
            ...(reason ? { reason } : {}),
          },
        },
        tx,
      );

      return updatedUser;
    });
  }

  return prisma.$transaction(async (tx) => {
    const updatedUser = await tx.user.update({
      where: { id: userId },
      data: { status: nextStatus },
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        status: true,
        updatedAt: true,
      },
    });

    await writeAuditLog(
      {
        actorId: admin.id,
        action:
          nextStatus === UserStatus.ACTIVE
            ? "USER_UNBLOCKED"
            : "USER_STATUS_CHANGED",
        targetType: "User",
        targetId: userId,
        deviceIp: ip,
        metadata: { name: target.fullName, status: nextStatus },
      },
      tx,
    );

    return updatedUser;
  });
};

const listAllBookings = async (params: {
  status?: BookingStatus;
  search?: string;
  dateFrom?: string;
  dateTo?: string;
  page?: number;
  limit?: number;
}) => {
  const { page, limit, skip } = paginationHelper.calculatePagination(params);

  const andConditions: Prisma.BookingWhereInput[] = [];
  if (params.status) andConditions.push({ status: params.status });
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
      include: bookingService.bookingInclude,
    }),
    prisma.booking.count({ where }),
  ]);

  return {
    meta: buildPaginationMeta(page, limit, total),
    data,
  };
};

const listAllPayments = async (params: {
  search?: string;
  status?: PaymentStatus;
  dateFrom?: string;
  dateTo?: string;
  page?: number;
  limit?: number;
}) => {
  const { page, limit, skip } = paginationHelper.calculatePagination(params);
  const conditions = paymentService.buildPaymentSearchAndDateWhere(params);
  const where: Prisma.PaymentWhereInput = conditions.length
    ? { AND: conditions }
    : {};

  const [payments, total, totalAllRecords, succeededAgg, refundedAgg] =
    await Promise.all([
      prisma.payment.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: "desc" },
        include: paymentService.paymentInclude,
      }),
      prisma.payment.count({ where }),
      prisma.payment.count(),
      prisma.payment.aggregate({
        where: { status: PaymentStatus.SUCCEEDED },
        _sum: { amount: true },
        _count: { _all: true },
      }),
      prisma.payment.aggregate({
        where: { status: PaymentStatus.REFUNDED },
        _sum: { amount: true },
        _count: { _all: true },
      }),
    ]);

  return {
    meta: buildPaginationMeta(page, limit, total),
    data: {
      payments,
      summary: {
        collected: succeededAgg._sum.amount ?? 0,
        succeededCount: succeededAgg._count._all,
        refunded: refundedAgg._sum.amount ?? 0,
        refundedCount: refundedAgg._count._all,
        totalRecords: totalAllRecords,
      },
    },
  };
};

const listAuditLogs = async (params: {
  action?: string;
  search?: string;
  dateFrom?: string;
  dateTo?: string;
  page?: number;
  limit?: number;
}) => {
  const { page, limit, skip } = paginationHelper.calculatePagination(params);
  const andConditions: Prisma.AuditLogWhereInput[] = [];

  if (params.action && params.action !== "all") {
    andConditions.push({ action: params.action });
  }
  const dateFilter = buildDateRangeFilter(params.dateFrom, params.dateTo);
  if (dateFilter) andConditions.push({ createdAt: dateFilter });
  if (params.search) {
    andConditions.push({
      OR: [
        { action: { contains: params.search, mode: "insensitive" } },
        { targetId: { contains: params.search, mode: "insensitive" } },
        { actor: { fullName: { contains: params.search, mode: "insensitive" } } },
        { actor: { email: { contains: params.search, mode: "insensitive" } } },
      ],
    });
  }

  const where: Prisma.AuditLogWhereInput = andConditions.length
    ? { AND: andConditions }
    : {};

  const [data, total] = await Promise.all([
    prisma.auditLog.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: "desc" },
      include: {
        actor: {
          select: { id: true, fullName: true, email: true, role: true },
        },
      },
    }),
    prisma.auditLog.count({ where }),
  ]);

  return { meta: buildPaginationMeta(page, limit, total), data };
};

const getAdminStats = async () => {
  const [
    usersByRole,
    blockedUsers,
    bookingsByStatus,
    totalHostels,
    publishedHostels,
    totalSeats,
    occupiedSeats,
    heldSeats,
    succeededPayments,
    refundedAgg,
    recentLogs,
  ] = await Promise.all([
    prisma.user.groupBy({
      by: ["role"],
      where: { status: { not: UserStatus.DELETED } },
      _count: { _all: true },
    }),
    prisma.user.count({ where: { status: UserStatus.BLOCKED } }),
    prisma.booking.groupBy({
      by: ["status"],
      _count: { _all: true },
    }),
    prisma.hostel.count(),
    prisma.hostel.count({ where: { isPublished: true, deletedAt: null } }),
    prisma.seat.count({ where: { isActive: true, room: { deletedAt: null, hostel: { deletedAt: null } } } }),
    prisma.booking.count({ where: { status: BookingStatus.PAID } }),
    prisma.booking.count({ where: { status: BookingStatus.APPROVED } }),
    prisma.payment.findMany({
      where: { status: PaymentStatus.SUCCEEDED },
      select: { amount: true, paidAt: true, createdAt: true },
    }),
    prisma.payment.aggregate({
      where: { status: PaymentStatus.REFUNDED },
      _sum: { amount: true },
    }),
    prisma.auditLog.findMany({
      take: 6,
      orderBy: { createdAt: "desc" },
      include: {
        actor: { select: { id: true, fullName: true, email: true, role: true } },
      },
    }),
  ]);

  const roleCounts = { STUDENT: 0, MANAGER: 0, ADMIN: 0 };
  for (const r of usersByRole) roleCounts[r.role] = r._count._all;

  const statusCounts = {
    PENDING: 0,
    APPROVED: 0,
    PAID: 0,
    COMPLETED: 0,
    REJECTED: 0,
    CANCELLED: 0,
  };
  for (const b of bookingsByStatus) statusCounts[b.status] = b._count._all;

  const totalRevenue = succeededPayments.reduce((s, p) => s + p.amount, 0);
  const buckets = buildLastMonthsBuckets(6);
  for (const p of succeededPayments) {
    const dt = p.paidAt ?? p.createdAt;
    const key = `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, "0")}`;
    const bucket = buckets.find((b) => b.key === key);
    if (bucket) bucket.revenue += p.amount;
  }

  return {
    users: {
      total: roleCounts.STUDENT + roleCounts.MANAGER + roleCounts.ADMIN,
      students: roleCounts.STUDENT,
      managers: roleCounts.MANAGER,
      admins: roleCounts.ADMIN,
      blocked: blockedUsers,
    },
    hostels: {
      total: totalHostels,
      published: publishedHostels,
      draftOrRemoved: Math.max(0, totalHostels - publishedHostels),
    },
    occupancy: {
      totalSeats,
      occupiedSeats,
      heldSeats,
      rate: totalSeats
        ? Math.round(((occupiedSeats + heldSeats) / totalSeats) * 100)
        : 0,
    },
    bookings: {
      total: Object.values(statusCounts).reduce((a, b) => a + b, 0),
      active:
        statusCounts.PENDING + statusCounts.APPROVED + statusCounts.PAID,
      byStatus: statusCounts,
    },
    revenue: {
      collected: totalRevenue,
      refunded: refundedAgg._sum.amount ?? 0,
      monthly: buckets,
    },
    recentLogs,
  };
};

const getManagerStats = async (actor: IAuthUser) => {
  const hostelWhere = {
    deletedAt: null,
    ...(actor.role === UserRole.ADMIN ? {} : { managerId: actor.id }),
  };

  const hostels = await prisma.hostel.findMany({
    where: hostelWhere,
    include: {
      rooms: {
        where: { deletedAt: null },
        include: {
          seats: {
            where: { isActive: true },
            include: {
              bookings: {
                where: { status: { in: [BookingStatus.APPROVED, BookingStatus.PAID] } },
                select: { status: true },
              },
            },
          },
        },
      },
    },
  });

  const hostelIds = hostels.map((h) => h.id);
  const [pendingCount, paidBookingsCount, payments] = await Promise.all([
    prisma.booking.count({
      where: {
        status: BookingStatus.PENDING,
        seat: { room: { hostelId: { in: hostelIds } } },
      },
    }),
    prisma.booking.count({
      where: {
        status: BookingStatus.PAID,
        seat: { room: { hostelId: { in: hostelIds } } },
      },
    }),
    prisma.payment.findMany({
      where: {
        status: PaymentStatus.SUCCEEDED,
        booking: { seat: { room: { hostelId: { in: hostelIds } } } },
      },
      select: { amount: true, paidAt: true, createdAt: true },
    }),
  ]);

  let totalSeats = 0;
  let filledSeats = 0;
  const hostelOccupancy = hostels.map((h) => {
    const seats = h.rooms.flatMap((r) => r.seats);
    const filled = seats.filter((s) => s.bookings.length > 0).length;
    totalSeats += seats.length;
    filledSeats += filled;
    return {
      id: h.id,
      name: h.name,
      imageUrl: h.imageUrl,
      isPublished: h.isPublished,
      totalSeats: seats.length,
      filledSeats: filled,
      occupancyRate: seats.length
        ? Math.round((filled / seats.length) * 100)
        : 0,
    };
  });

  const revenueCollected = payments.reduce((s, p) => s + p.amount, 0);
  const buckets = buildLastMonthsBuckets(6);
  for (const p of payments) {
    const dt = p.paidAt ?? p.createdAt;
    const key = `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, "0")}`;
    const bucket = buckets.find((b) => b.key === key);
    if (bucket) bucket.revenue += p.amount;
  }

  return {
    pendingRequests: pendingCount,
    paidStays: paidBookingsCount,
    hostels: {
      total: hostels.length,
      published: hostels.filter((h) => h.isPublished).length,
      draft: hostels.filter((h) => !h.isPublished).length,
    },
    seats: {
      total: totalSeats,
      filled: filledSeats,
      occupancyRate: totalSeats
        ? Math.round((filledSeats / totalSeats) * 100)
        : 0,
    },
    revenue: {
      collected: revenueCollected,
      monthly: buckets,
    },
    hostelOccupancy,
  };
};

const getStudentStats = async (student: IAuthUser) => {
  const [bookings, payments] = await Promise.all([
    prisma.booking.findMany({
      where: { studentId: student.id },
      orderBy: { createdAt: "desc" },
      include: bookingService.bookingInclude,
    }),
    prisma.payment.findMany({
      where: {
        booking: { studentId: student.id },
        status: PaymentStatus.SUCCEEDED,
      },
      select: { amount: true },
    }),
  ]);

  const activeBooking =
    bookings.find((b) =>
      ([BookingStatus.PENDING, BookingStatus.APPROVED, BookingStatus.PAID] as BookingStatus[]).includes(
        b.status,
      ),
    ) ?? null;

  return {
    totalBookings: bookings.length,
    pendingCount: bookings.filter((b) => b.status === BookingStatus.PENDING).length,
    approvedDue:
      bookings.find((b) => b.status === BookingStatus.APPROVED) ?? null,
    activeBooking,
    totalPaid: payments.reduce((s, p) => s + p.amount, 0),
    succeededPaymentsCount: payments.length,
  };
};

const getPublicStats = async () => {
  const [publishedHostels, totalSeats, activeCities, recentReviews, avgRatingAgg] =
    await Promise.all([
      prisma.hostel.count({ where: { isPublished: true, deletedAt: null } }),
      prisma.seat.count({
        where: {
          isActive: true,
          room: {
            deletedAt: null,
            hostel: { isPublished: true, deletedAt: null },
          },
        },
      }),
      prisma.hostel.findMany({
        where: { isPublished: true, deletedAt: null },
        distinct: ["city"],
        select: { city: true },
      }),
      prisma.review.findMany({
        where: { status: ReviewStatus.APPROVED },
        orderBy: { createdAt: "desc" },
        take: 3,
        include: {
          student: { select: { id: true, fullName: true, profilePhoto: true } },
          hostel: { select: { id: true, name: true, city: true } },
        },
      }),
      prisma.review.aggregate({
        where: { status: ReviewStatus.APPROVED },
        _avg: { rating: true },
        _count: { rating: true },
      }),
    ]);

  return {
    hostelCount: publishedHostels,
    seatCount: totalSeats,
    cityCount: activeCities.length,
    avgRating: avgRatingAgg._avg.rating
      ? Number(avgRatingAgg._avg.rating.toFixed(1))
      : 0,
    reviewCount: avgRatingAgg._count.rating,
    featuredReviews: recentReviews,
  };
};

export const adminService = {
  listUsers,
  changeUserRole,
  changeUserStatus,
  listAllBookings,
  listAllPayments,
  listAuditLogs,
  getAdminStats,
  getManagerStats,
  getStudentStats,
  getPublicStats,
};
