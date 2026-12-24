import { Prisma } from "../../../generated/prisma/client";

export interface DateRangeInput {
  dateFrom?: string;
  dateTo?: string;
}

/**
 * Builds a Prisma DateTimeFilter from optional YYYY-MM-DD bounds (inclusive full day in UTC).
 */
export function buildDateRangeFilter(
  dateFrom?: string,
  dateTo?: string,
): Prisma.DateTimeFilter | undefined {
  const filter: Prisma.DateTimeFilter = {};
  if (dateFrom && /^\d{4}-\d{2}-\d{2}$/.test(dateFrom)) {
    filter.gte = new Date(`${dateFrom}T00:00:00.000Z`);
  }
  if (dateTo && /^\d{4}-\d{2}-\d{2}$/.test(dateTo)) {
    filter.lte = new Date(`${dateTo}T23:59:59.999Z`);
  }
  return Object.keys(filter).length > 0 ? filter : undefined;
}
