import { z } from "zod";

const updateUserRole = z.object({
  role: z.enum(["STUDENT", "MANAGER", "ADMIN"]),
});

const updateUserStatus = z.object({
  status: z.enum(["ACTIVE", "BLOCKED", "INACTIVE"]),
  reason: z.string().trim().max(300).optional(),
});

const listUsersQuery = z.object({
  search: z.string().trim().optional(),
  role: z.enum(["STUDENT", "MANAGER", "ADMIN"]).optional(),
  status: z.enum(["ACTIVE", "BLOCKED", "INACTIVE"]).optional(),
  dateFrom: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD format")
    .optional(),
  dateTo: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD format")
    .optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

const listAuditLogsQuery = z.object({
  action: z.string().trim().optional(),
  search: z.string().trim().optional(),
  dateFrom: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD format")
    .optional(),
  dateTo: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD format")
    .optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(15),
});

export const adminValidation = {
  updateUserRole,
  updateUserStatus,
  listUsersQuery,
  listAuditLogsQuery,
};
