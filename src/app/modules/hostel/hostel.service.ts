import { Request } from "express";
import httpStatus from "http-status";
import { Prisma } from "../../../../generated/prisma/client";
import {
  BookingStatus,
  Gender,
  ReviewStatus,
  UserRole,
  UserStatus,
} from "../../../../generated/prisma/enums";
import { prisma } from "../../../lib/prisma";
import ApiError from "../../errorHelpers/ApiError";
import { fileUploader } from "../../helpers/fileUploader";
import { buildPaginationMeta } from "../../helpers/paginationHelper";
import { IAuthUser } from "../../interfaces/common";
import { writeAuditLog } from "../../utils/auditLog";
import { buildDateRangeFilter } from "../../utils/dateFilter";

const ACTIVE_BOOKING_STATUSES: BookingStatus[] = [
  BookingStatus.PENDING,
  BookingStatus.APPROVED,
  BookingStatus.PAID,
];

const SEAT_LOCK_STATUSES: BookingStatus[] = [
  BookingStatus.APPROVED,
  BookingStatus.PAID,
];

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

export interface ListHostelsParams {
  search?: string;
  city?: string;
  gender?: Gender;
  minRent?: number;
  maxRent?: number;
  isAc?: boolean;
  sort?: "newest" | "rent_asc" | "rent_desc" | "rating";
  page?: number;
  limit?: number;
}

function assertHostelOwnership(hostelManagerId: string, user: IAuthUser) {
  if (user.role !== UserRole.ADMIN && hostelManagerId !== user.id) {
    throw new ApiError(
      httpStatus.FORBIDDEN,
      "You do not have permission to manage this hostel.",
    );
  }
}

async function resolveHostelManagerId(
  requestedManagerId: string | undefined,
  actor: IAuthUser,
): Promise<{ managerId: string; managerName?: string }> {
  if (actor.role !== UserRole.ADMIN || !requestedManagerId) {
    return { managerId: actor.id };
  }

  const target = await prisma.user.findUnique({
    where: { id: requestedManagerId },
    select: { id: true, fullName: true, role: true, status: true },
  });

  if (!target || target.status !== UserStatus.ACTIVE) {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      "Selected manager account was not found or is not active.",
    );
  }

  if (target.role !== UserRole.MANAGER && target.role !== UserRole.ADMIN) {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      "Hostels can only be assigned to an active Manager or Admin account.",
    );
  }

  return { managerId: target.id, managerName: target.fullName };
}

async function computeHostelStats(hostelIds: string[]) {
  if (hostelIds.length === 0) {
    return new Map<
      string,
      {
        minRent: number | null;
        maxRent: number | null;
        hasAc: boolean;
        roomCount: number;
        totalSeats: number;
        availableSeats: number;
        heldSeats: number;
        occupiedSeats: number;
        occupancyRate: number;
        avgRating: number;
        reviewCount: number;
      }
    >();
  }

  const [rooms, reviews] = await Promise.all([
    prisma.room.findMany({
      where: { hostelId: { in: hostelIds }, deletedAt: null },
      include: {
        seats: {
          include: {
            bookings: {
              where: { status: { in: SEAT_LOCK_STATUSES } },
              select: { id: true, status: true },
            },
          },
        },
      },
    }),
    prisma.review.groupBy({
      by: ["hostelId"],
      where: { hostelId: { in: hostelIds }, status: ReviewStatus.APPROVED },
      _avg: { rating: true },
      _count: { rating: true },
    }),
  ]);

  const reviewMap = new Map(
    reviews.map((r) => [
      r.hostelId,
      {
        avgRating: r._avg.rating ? Number(r._avg.rating.toFixed(2)) : 0,
        reviewCount: r._count.rating,
      },
    ]),
  );

  const statsMap = new Map<
    string,
    {
      minRent: number | null;
      maxRent: number | null;
      hasAc: boolean;
      roomCount: number;
      totalSeats: number;
      availableSeats: number;
      heldSeats: number;
      occupiedSeats: number;
      occupancyRate: number;
      avgRating: number;
      reviewCount: number;
    }
  >();

  for (const id of hostelIds) {
    const hostelRooms = rooms.filter((r) => r.hostelId === id);
    const rents = hostelRooms.map((r) => r.monthlyRent);
    const activeSeats = hostelRooms.flatMap((r) =>
      r.seats.filter((s) => s.isActive),
    );
    let heldSeats = 0;
    let occupiedSeats = 0;
    for (const s of activeSeats) {
      if (s.bookings.some((b) => b.status === BookingStatus.PAID)) {
        occupiedSeats++;
      } else if (s.bookings.some((b) => b.status === BookingStatus.APPROVED)) {
        heldSeats++;
      }
    }
    const totalSeats = activeSeats.length;
    const availableSeats = Math.max(0, totalSeats - heldSeats - occupiedSeats);
    const occupancyRate = totalSeats
      ? Math.round(((occupiedSeats + heldSeats) / totalSeats) * 100)
      : 0;
    const rev = reviewMap.get(id) ?? { avgRating: 0, reviewCount: 0 };

    statsMap.set(id, {
      minRent: rents.length ? Math.min(...rents) : null,
      maxRent: rents.length ? Math.max(...rents) : null,
      hasAc: hostelRooms.some((r) => r.isAc),
      roomCount: hostelRooms.length,
      totalSeats,
      availableSeats,
      heldSeats,
      occupiedSeats,
      occupancyRate,
      avgRating: rev.avgRating,
      reviewCount: rev.reviewCount,
    });
  }

  return statsMap;
}

const listPublicHostels = async (params: ListHostelsParams) => {
  const page = Math.max(1, Number(params.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(params.limit) || 12));
  const sort = params.sort || "newest";

  const andConditions: Prisma.HostelWhereInput[] = [
    { isPublished: true, deletedAt: null },
  ];

  if (params.search) {
    andConditions.push({
      OR: [
        { name: { contains: params.search, mode: "insensitive" } },
        { city: { contains: params.search, mode: "insensitive" } },
        { area: { contains: params.search, mode: "insensitive" } },
        { address: { contains: params.search, mode: "insensitive" } },
        { description: { contains: params.search, mode: "insensitive" } },
      ],
    });
  }

  if (params.city && params.city.toLowerCase() !== "all") {
    andConditions.push({
      city: { equals: params.city, mode: "insensitive" },
    });
  }

  if (params.gender) {
    andConditions.push({ genderType: params.gender });
  }

  if (params.isAc !== undefined) {
    andConditions.push({
      rooms: { some: { deletedAt: null, isAc: params.isAc } },
    });
  }

  if (params.minRent !== undefined || params.maxRent !== undefined) {
    const rentFilter: Prisma.IntFilter = {};
    if (params.minRent !== undefined) rentFilter.gte = params.minRent;
    if (params.maxRent !== undefined) rentFilter.lte = params.maxRent;
    andConditions.push({
      rooms: { some: { deletedAt: null, monthlyRent: rentFilter } },
    });
  }

  const where: Prisma.HostelWhereInput = { AND: andConditions };

  // Fetch matching hostels with manager preview, enrich with aggregated stats, and sort cleanly
  const matching = await prisma.hostel.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: {
      manager: {
        select: {
          id: true,
          fullName: true,
          phoneNumber: true,
          profilePhoto: true,
          role: true,
        },
      },
    },
  });

  const statsMap = await computeHostelStats(matching.map((h) => h.id));
  let enriched = matching.map((h) => ({
    ...h,
    ...(statsMap.get(h.id) ?? {
      minRent: null,
      maxRent: null,
      hasAc: false,
      roomCount: 0,
      totalSeats: 0,
      availableSeats: 0,
      heldSeats: 0,
      occupiedSeats: 0,
      occupancyRate: 0,
      avgRating: 0,
      reviewCount: 0,
    }),
  }));

  // Refine minRent/maxRent against lowest room rent accurately when budget filter supplied
  if (params.minRent !== undefined) {
    enriched = enriched.filter(
      (h) => h.minRent !== null && h.minRent >= params.minRent!,
    );
  }
  if (params.maxRent !== undefined) {
    enriched = enriched.filter(
      (h) => h.minRent !== null && h.minRent <= params.maxRent!,
    );
  }

  if (sort === "rent_asc") {
    enriched.sort(
      (a, b) =>
        (a.minRent ?? Number.MAX_SAFE_INTEGER) -
        (b.minRent ?? Number.MAX_SAFE_INTEGER),
    );
  } else if (sort === "rent_desc") {
    enriched.sort((a, b) => (b.minRent ?? -1) - (a.minRent ?? -1));
  } else if (sort === "rating") {
    enriched.sort(
      (a, b) => b.avgRating - a.avgRating || b.reviewCount - a.reviewCount,
    );
  }

  const total = enriched.length;
  const skip = (page - 1) * limit;
  const data = enriched.slice(skip, skip + limit);

  return {
    meta: buildPaginationMeta(page, limit, total),
    data,
  };
};

const getHostelById = async (id: string, viewer?: IAuthUser) => {
  const hostel = await prisma.hostel.findFirst({
    where: { id, deletedAt: null },
    include: {
      manager: {
        select: {
          id: true,
          fullName: true,
          email: true,
          phoneNumber: true,
          profilePhoto: true,
          role: true,
        },
      },
    },
  });

  if (!hostel) {
    throw new ApiError(httpStatus.NOT_FOUND, "Hostel not found.");
  }

  if (
    !hostel.isPublished &&
    (!viewer ||
      (viewer.role !== UserRole.ADMIN && viewer.id !== hostel.managerId))
  ) {
    throw new ApiError(httpStatus.NOT_FOUND, "Hostel not found.");
  }

  const statsMap = await computeHostelStats([hostel.id]);
  const stats = statsMap.get(hostel.id);

  return {
    ...hostel,
    ...stats,
  };
};

const getHostelRooms = async (hostelId: string, viewer?: IAuthUser) => {
  const hostel = await prisma.hostel.findFirst({
    where: { id: hostelId, deletedAt: null },
    select: { id: true, managerId: true, isPublished: true },
  });

  if (!hostel) {
    throw new ApiError(httpStatus.NOT_FOUND, "Hostel not found.");
  }

  const isPrivileged =
    viewer &&
    (viewer.role === UserRole.ADMIN || viewer.id === hostel.managerId);

  if (!hostel.isPublished && !isPrivileged) {
    throw new ApiError(httpStatus.NOT_FOUND, "Hostel not found.");
  }

  const rooms = await prisma.room.findMany({
    where: { hostelId, deletedAt: null },
    orderBy: [{ floor: "asc" }, { roomNumber: "asc" }],
    include: {
      seats: {
        orderBy: { label: "asc" },
        include: {
          bookings: {
            where: { status: { in: SEAT_LOCK_STATUSES } },
            select: {
              id: true,
              status: true,
              student: isPrivileged
                ? { select: { id: true, fullName: true, email: true } }
                : false,
            },
          },
        },
      },
    },
  });

  return rooms.map((room) => ({
    id: room.id,
    hostelId: room.hostelId,
    roomNumber: room.roomNumber,
    floor: room.floor,
    isAc: room.isAc,
    monthlyRent: room.monthlyRent,
    createdAt: room.createdAt,
    updatedAt: room.updatedAt,
    seats: room.seats.map((seat) => {
      const paidBooking = seat.bookings.find(
        (b) => b.status === BookingStatus.PAID,
      );
      const heldBooking = seat.bookings.find(
        (b) => b.status === BookingStatus.APPROVED,
      );
      const availability: "AVAILABLE" | "HELD" | "OCCUPIED" | "INACTIVE" =
        !seat.isActive
          ? "INACTIVE"
          : paidBooking
            ? "OCCUPIED"
            : heldBooking
              ? "HELD"
              : "AVAILABLE";

      return {
        id: seat.id,
        roomId: seat.roomId,
        label: seat.label,
        isActive: seat.isActive,
        availability,
        createdAt: seat.createdAt,
        ...(isPrivileged && (paidBooking || heldBooking)
          ? {
              activeBooking: {
                id: (paidBooking || heldBooking)!.id,
                status: (paidBooking || heldBooking)!.status,
                student: (paidBooking || heldBooking)!.student,
              },
            }
          : {}),
      };
    }),
  }));
};

const listManagerHostels = async (
  user: IAuthUser,
  params: {
    search?: string;
    city?: string;
    gender?: Gender;
    isPublished?: boolean;
    dateFrom?: string;
    dateTo?: string;
    page?: number;
    limit?: number;
  } = {},
) => {
  const page = Math.max(1, Number(params.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(params.limit) || 9));
  const skip = (page - 1) * limit;

  const andConditions: Prisma.HostelWhereInput[] = [
    { deletedAt: null },
    ...(user.role === UserRole.ADMIN ? [] : [{ managerId: user.id }]),
  ];

  if (params.search) {
    andConditions.push({
      OR: [
        { name: { contains: params.search, mode: "insensitive" } },
        { city: { contains: params.search, mode: "insensitive" } },
        { area: { contains: params.search, mode: "insensitive" } },
        { address: { contains: params.search, mode: "insensitive" } },
        { manager: { fullName: { contains: params.search, mode: "insensitive" } } },
      ],
    });
  }
  if (params.city && params.city.toLowerCase() !== "all") {
    andConditions.push({ city: { equals: params.city, mode: "insensitive" } });
  }
  if (params.gender) {
    andConditions.push({ genderType: params.gender });
  }
  if (params.isPublished !== undefined) {
    andConditions.push({ isPublished: params.isPublished });
  }
  const dateFilter = buildDateRangeFilter(params.dateFrom, params.dateTo);
  if (dateFilter) {
    andConditions.push({ createdAt: dateFilter });
  }

  const where: Prisma.HostelWhereInput = { AND: andConditions };

  const [hostels, total] = await Promise.all([
    prisma.hostel.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: "desc" },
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
    }),
    prisma.hostel.count({ where }),
  ]);

  const statsMap = await computeHostelStats(hostels.map((h) => h.id));
  return {
    meta: buildPaginationMeta(page, limit, total),
    data: hostels.map((h) => ({
      ...h,
      ...(statsMap.get(h.id) ?? {
        minRent: null,
        maxRent: null,
        hasAc: false,
        roomCount: 0,
        totalSeats: 0,
        availableSeats: 0,
        heldSeats: 0,
        occupiedSeats: 0,
        occupancyRate: 0,
        avgRating: 0,
        reviewCount: 0,
      }),
    })),
  };
};

const createHostel = async (user: IAuthUser, req: Request) => {
  const { managerId, managerName } = await resolveHostelManagerId(
    req.body.managerId,
    user,
  );
  let imageUrl: string | null = req.body.imageUrl ?? null;

  if (req.file) {
    const uploaded = await fileUploader.uploadToCloudinary(req.file, {
      folder: "thikana/hostels",
    });
    imageUrl = uploaded.secure_url;
  }

  const hostel = await prisma.hostel.create({
    data: {
      managerId,
      name: req.body.name,
      description: req.body.description,
      address: req.body.address,
      city: req.body.city,
      area: req.body.area,
      genderType: req.body.genderType,
      amenities: req.body.amenities,
      imageUrl,
      isPublished: Boolean(req.body.isPublished),
    },
    include: {
      manager: {
        select: { id: true, fullName: true, email: true, phoneNumber: true },
      },
    },
  });

  if (user.role === UserRole.ADMIN && managerId !== user.id) {
    await writeAuditLog({
      actorId: user.id,
      action: "HOSTEL_MANAGER_ASSIGNED",
      targetType: "Hostel",
      targetId: hostel.id,
      deviceIp: req.ip,
      metadata: {
        name: hostel.name,
        toManagerId: managerId,
        toManagerName: managerName ?? hostel.manager.fullName,
      },
    });
  }

  return hostel;
};

const updateHostel = async (id: string, user: IAuthUser, req: Request) => {
  const existing = await prisma.hostel.findFirst({
    where: { id, deletedAt: null },
  });
  if (!existing) throw new ApiError(httpStatus.NOT_FOUND, "Hostel not found.");
  assertHostelOwnership(existing.managerId, user);

  const updateData: Prisma.HostelUpdateInput = {};
  if (req.body.name !== undefined) updateData.name = req.body.name;
  if (req.body.description !== undefined)
    updateData.description = req.body.description;
  if (req.body.address !== undefined) updateData.address = req.body.address;
  if (req.body.city !== undefined) updateData.city = req.body.city;
  if (req.body.area !== undefined) updateData.area = req.body.area;
  if (req.body.genderType !== undefined)
    updateData.genderType = req.body.genderType;
  if (req.body.amenities !== undefined)
    updateData.amenities = req.body.amenities;
  if (req.body.isPublished !== undefined)
    updateData.isPublished = Boolean(req.body.isPublished);
  if (req.body.imageUrl !== undefined) updateData.imageUrl = req.body.imageUrl;

  let assignedManagerName: string | undefined;
  let managerChanged = false;
  if (req.body.managerId !== undefined && user.role === UserRole.ADMIN) {
    const resolved = await resolveHostelManagerId(req.body.managerId, user);
    if (resolved.managerId !== existing.managerId) {
      updateData.manager = { connect: { id: resolved.managerId } };
      assignedManagerName = resolved.managerName;
      managerChanged = true;
    }
  }

  if (req.file) {
    const uploaded = await fileUploader.uploadToCloudinary(req.file, {
      folder: "thikana/hostels",
      oldImageUrl: existing.imageUrl,
      publicId: `hostel_${id}_${Date.now()}`,
    });
    updateData.imageUrl = uploaded.secure_url;
  }

  const updated = await prisma.hostel.update({
    where: { id },
    data: updateData,
    include: {
      manager: {
        select: { id: true, fullName: true, email: true, phoneNumber: true },
      },
    },
  });

  if (
    req.body.isPublished !== undefined &&
    req.body.isPublished !== existing.isPublished
  ) {
    await writeAuditLog({
      actorId: user.id,
      action: updated.isPublished ? "HOSTEL_PUBLISHED" : "HOSTEL_UNPUBLISHED",
      targetType: "Hostel",
      targetId: updated.id,
      deviceIp: req.ip,
      metadata: { name: updated.name },
    });
  }

  if (managerChanged) {
    await writeAuditLog({
      actorId: user.id,
      action: "HOSTEL_MANAGER_ASSIGNED",
      targetType: "Hostel",
      targetId: updated.id,
      deviceIp: req.ip,
      metadata: {
        name: updated.name,
        fromManagerId: existing.managerId,
        toManagerId: updated.managerId,
        toManagerName: assignedManagerName ?? updated.manager.fullName,
      },
    });
  }

  return updated;
};

const deleteHostel = async (id: string, user: IAuthUser, ip?: string) => {
  const existing = await prisma.hostel.findFirst({
    where: { id, deletedAt: null },
  });
  if (!existing) throw new ApiError(httpStatus.NOT_FOUND, "Hostel not found.");
  assertHostelOwnership(existing.managerId, user);

  const activeBooking = await prisma.booking.findFirst({
    where: {
      status: { in: ACTIVE_BOOKING_STATUSES },
      seat: { room: { hostelId: id } },
    },
    select: { id: true },
  });

  if (activeBooking) {
    throw new ApiError(
      httpStatus.CONFLICT,
      "Cannot delete a hostel while it has active bookings (pending, approved, or paid).",
    );
  }

  const deleted = await prisma.hostel.update({
    where: { id },
    data: { deletedAt: new Date(), isPublished: false },
  });

  await writeAuditLog({
    actorId: user.id,
    action: "HOSTEL_DELETED",
    targetType: "Hostel",
    targetId: id,
    deviceIp: ip,
    metadata: { name: existing.name },
  });

  return deleted;
};

const addRoom = async (
  hostelId: string,
  user: IAuthUser,
  payload: {
    roomNumber: string;
    floor: number;
    isAc: boolean;
    monthlyRent: number;
    seats: number;
  },
) => {
  const hostel = await prisma.hostel.findFirst({
    where: { id: hostelId, deletedAt: null },
  });
  if (!hostel) throw new ApiError(httpStatus.NOT_FOUND, "Hostel not found.");
  assertHostelOwnership(hostel.managerId, user);

  const clash = await prisma.room.findFirst({
    where: {
      hostelId,
      roomNumber: { equals: payload.roomNumber, mode: "insensitive" },
    },
  });

  if (clash && !clash.deletedAt) {
    throw new ApiError(
      httpStatus.CONFLICT,
      `Room ${payload.roomNumber} already exists in this hostel.`,
    );
  }

  return prisma.$transaction(async (tx) => {
    const room = clash?.deletedAt
      ? await tx.room.update({
          where: { id: clash.id },
          data: {
            floor: payload.floor,
            isAc: payload.isAc,
            monthlyRent: payload.monthlyRent,
            deletedAt: null,
          },
        })
      : await tx.room.create({
          data: {
            hostelId,
            roomNumber: payload.roomNumber,
            floor: payload.floor,
            isAc: payload.isAc,
            monthlyRent: payload.monthlyRent,
          },
        });

    const existingSeats = await tx.seat.findMany({ where: { roomId: room.id } });
    if (existingSeats.length === 0) {
      const seatCount = Math.min(10, Math.max(1, payload.seats || 4));
      await tx.seat.createMany({
        data: Array.from({ length: seatCount }, (_, idx) => ({
          roomId: room.id,
          label: ALPHABET[idx] || String(idx + 1),
          isActive: true,
        })),
      });
    }

    return tx.room.findUnique({
      where: { id: room.id },
      include: { seats: { orderBy: { label: "asc" } } },
    });
  });
};

const updateRoom = async (
  roomId: string,
  user: IAuthUser,
  payload: {
    roomNumber?: string;
    floor?: number;
    isAc?: boolean;
    monthlyRent?: number;
  },
) => {
  const room = await prisma.room.findFirst({
    where: { id: roomId, deletedAt: null },
    include: { hostel: true },
  });
  if (!room) throw new ApiError(httpStatus.NOT_FOUND, "Room not found.");
  assertHostelOwnership(room.hostel.managerId, user);

  if (payload.roomNumber && payload.roomNumber !== room.roomNumber) {
    const clash = await prisma.room.findFirst({
      where: {
        hostelId: room.hostelId,
        roomNumber: { equals: payload.roomNumber, mode: "insensitive" },
        id: { not: roomId },
        deletedAt: null,
      },
    });
    if (clash) {
      throw new ApiError(
        httpStatus.CONFLICT,
        `Room ${payload.roomNumber} already exists in this hostel.`,
      );
    }
  }

  return prisma.room.update({
    where: { id: roomId },
    data: payload,
  });
};

const deleteRoom = async (roomId: string, user: IAuthUser) => {
  const room = await prisma.room.findFirst({
    where: { id: roomId, deletedAt: null },
    include: { hostel: true },
  });
  if (!room) throw new ApiError(httpStatus.NOT_FOUND, "Room not found.");
  assertHostelOwnership(room.hostel.managerId, user);

  const activeBooking = await prisma.booking.findFirst({
    where: {
      status: { in: ACTIVE_BOOKING_STATUSES },
      seat: { roomId },
    },
    select: { id: true },
  });
  if (activeBooking) {
    throw new ApiError(
      httpStatus.CONFLICT,
      "Cannot delete a room that has active bookings.",
    );
  }

  return prisma.room.update({
    where: { id: roomId },
    data: { deletedAt: new Date() },
  });
};

const addSeat = async (
  roomId: string,
  user: IAuthUser,
  payload: { label?: string; isActive?: boolean },
) => {
  const room = await prisma.room.findFirst({
    where: { id: roomId, deletedAt: null },
    include: { hostel: true, seats: true },
  });
  if (!room) throw new ApiError(httpStatus.NOT_FOUND, "Room not found.");
  assertHostelOwnership(room.hostel.managerId, user);

  let label = payload.label?.trim().toUpperCase();
  if (!label) {
    const usedLabels = new Set(room.seats.map((s) => s.label.toUpperCase()));
    label = ALPHABET.find((l) => !usedLabels.has(l));
    if (!label) {
      throw new ApiError(
        httpStatus.BAD_REQUEST,
        "Room has reached the maximum seat limit.",
      );
    }
  } else if (room.seats.some((s) => s.label.toUpperCase() === label)) {
    throw new ApiError(
      httpStatus.CONFLICT,
      `Seat ${label} already exists in room ${room.roomNumber}.`,
    );
  }

  return prisma.seat.create({
    data: {
      roomId,
      label,
      isActive: payload.isActive ?? true,
    },
  });
};

const updateSeat = async (
  seatId: string,
  user: IAuthUser,
  payload: { label?: string; isActive?: boolean },
) => {
  const seat = await prisma.seat.findUnique({
    where: { id: seatId },
    include: { room: { include: { hostel: true, seats: true } } },
  });
  if (!seat || seat.room.deletedAt) {
    throw new ApiError(httpStatus.NOT_FOUND, "Seat not found.");
  }
  assertHostelOwnership(seat.room.hostel.managerId, user);

  if (payload.isActive === false && seat.isActive) {
    const activeBooking = await prisma.booking.findFirst({
      where: { seatId, status: { in: ACTIVE_BOOKING_STATUSES } },
      select: { id: true },
    });
    if (activeBooking) {
      throw new ApiError(
        httpStatus.CONFLICT,
        "Cannot deactivate a seat with an active booking.",
      );
    }
  }

  const nextLabel = payload.label?.trim().toUpperCase();
  if (
    nextLabel &&
    nextLabel !== seat.label.toUpperCase() &&
    seat.room.seats.some(
      (s) => s.id !== seatId && s.label.toUpperCase() === nextLabel,
    )
  ) {
    throw new ApiError(
      httpStatus.CONFLICT,
      `Seat ${nextLabel} already exists in this room.`,
    );
  }

  return prisma.seat.update({
    where: { id: seatId },
    data: {
      ...(nextLabel ? { label: nextLabel } : {}),
      ...(payload.isActive !== undefined ? { isActive: payload.isActive } : {}),
    },
  });
};

const deleteSeat = async (seatId: string, user: IAuthUser) => {
  const seat = await prisma.seat.findUnique({
    where: { id: seatId },
    include: { room: { include: { hostel: true } } },
  });
  if (!seat || seat.room.deletedAt) {
    throw new ApiError(httpStatus.NOT_FOUND, "Seat not found.");
  }
  assertHostelOwnership(seat.room.hostel.managerId, user);

  const activeBooking = await prisma.booking.findFirst({
    where: { seatId, status: { in: ACTIVE_BOOKING_STATUSES } },
    select: { id: true },
  });
  if (activeBooking) {
    throw new ApiError(
      httpStatus.CONFLICT,
      "Cannot delete a seat with an active booking.",
    );
  }

  const bookingHistoryCount = await prisma.booking.count({
    where: { seatId },
  });
  if (bookingHistoryCount > 0) {
    return prisma.seat.update({
      where: { id: seatId },
      data: { isActive: false },
    });
  }

  return prisma.seat.delete({ where: { id: seatId } });
};

export const hostelService = {
  listPublicHostels,
  getHostelById,
  getHostelRooms,
  listManagerHostels,
  createHostel,
  updateHostel,
  deleteHostel,
  addRoom,
  updateRoom,
  deleteRoom,
  addSeat,
  updateSeat,
  deleteSeat,
};
