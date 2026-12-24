import { z } from "zod";

const listHostelsQuery = z.object({
  search: z.string().trim().optional(),
  city: z.string().trim().optional(),
  gender: z.enum(["MALE", "FEMALE", "OTHER"]).optional(),
  minRent: z.coerce.number().int().min(0).optional(),
  maxRent: z.coerce.number().int().min(0).optional(),
  isAc: z
    .enum(["true", "false", "1", "0"])
    .transform((v) => v === "true" || v === "1")
    .optional(),
  sort: z.enum(["newest", "rent_asc", "rent_desc", "rating"]).default("newest"),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
});

const createHostel = z.object({
  name: z.string().trim().min(3, "Hostel name must be at least 3 characters").max(120),
  description: z.string().trim().min(20, "Description must be at least 20 characters").max(1500),
  address: z.string().trim().min(5, "Address is required").max(240),
  city: z.string().trim().min(2, "City is required").max(80),
  area: z.string().trim().min(2, "Area is required").max(80),
  genderType: z.enum(["MALE", "FEMALE", "OTHER"]),
  amenities: z
    .union([
      z.array(z.string().trim().min(1)),
      z.string().transform((val) => {
        try {
          const parsed = JSON.parse(val);
          return Array.isArray(parsed) ? parsed.map(String) : [val];
        } catch {
          return val
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean);
        }
      }),
    ])
    .refine((arr) => arr.length >= 1, "Pick at least one amenity"),
  imageUrl: z.string().trim().url().optional().nullable(),
  isPublished: z
    .union([
      z.boolean(),
      z.enum(["true", "false"]).transform((v) => v === "true"),
    ])
    .optional()
    .default(false),
  managerId: z.string().uuid("Invalid manager ID").optional(),
});

const updateHostel = createHostel.partial();

const createRoom = z.object({
  roomNumber: z.string().trim().min(1, "Room number is required").max(20),
  floor: z.coerce.number().int().min(0).max(30),
  isAc: z
    .union([
      z.boolean(),
      z.enum(["true", "false"]).transform((v) => v === "true"),
    ])
    .default(false),
  monthlyRent: z.coerce
    .number()
    .int()
    .min(100000, "Monthly rent must be at least ৳1,000 (100000 poisha)"),
  seats: z.coerce.number().int().min(1).max(10).optional().default(4),
});

const updateRoom = z
  .object({
    roomNumber: z.string().trim().min(1).max(20).optional(),
    floor: z.coerce.number().int().min(0).max(30).optional(),
    isAc: z.boolean().optional(),
    monthlyRent: z.coerce
      .number()
      .int()
      .min(100000, "Monthly rent must be at least ৳1,000 (100000 poisha)")
      .optional(),
  })
  .refine((v) => Object.keys(v).length > 0, "At least one field must be provided");

const createSeat = z.object({
  label: z.string().trim().min(1).max(10).optional(),
  isActive: z.boolean().optional().default(true),
});

const updateSeat = z
  .object({
    label: z.string().trim().min(1).max(10).optional(),
    isActive: z.boolean().optional(),
  })
  .refine((v) => Object.keys(v).length > 0, "At least one field must be provided");

const listManagerHostelsQuery = z.object({
  search: z.string().trim().optional(),
  city: z.string().trim().optional(),
  gender: z.enum(["MALE", "FEMALE", "OTHER"]).optional(),
  isPublished: z
    .enum(["true", "false"])
    .transform((v) => v === "true")
    .optional(),
  dateFrom: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD format")
    .optional(),
  dateTo: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD format")
    .optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(9),
});

export const hostelValidation = {
  listHostelsQuery,
  listManagerHostelsQuery,
  createHostel,
  updateHostel,
  createRoom,
  updateRoom,
  createSeat,
  updateSeat,
};
