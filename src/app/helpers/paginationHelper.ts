import type {
  IPaginationOptions,
  IPaginationResult,
} from "../interfaces/pagination";

const MAX_LIMIT = 50;

const calculatePagination = (
  options: IPaginationOptions,
  defaultSortBy = "createdAt",
  defaultSortOrder: "asc" | "desc" = "desc",
): IPaginationResult => {
  const page = Math.max(1, Number(options.page) || 1);
  const rawLimit = Number(options.limit) || 12;
  const limit = Math.min(MAX_LIMIT, Math.max(1, rawLimit));
  const skip = (page - 1) * limit;
  const sortBy = options.sortBy || defaultSortBy;
  const sortOrder = options.sortOrder === "asc" ? "asc" : defaultSortOrder;

  return {
    page,
    limit,
    skip,
    sortBy,
    sortOrder,
  };
};

export function buildPaginationMeta(page: number, limit: number, total: number) {
  const totalPages = Math.max(1, Math.ceil(total / limit));
  return {
    page,
    limit,
    total,
    totalPages,
    hasPrevPage: page > 1,
    hasNextPage: page * limit < total,
  };
}

export const paginationHelper = {
  calculatePagination,
  buildPaginationMeta,
};
