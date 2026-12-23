import type {
  IPaginationOptions,
  IPaginationResult,
} from "../interfaces/pagination";

const calculatePagination = (
  options: IPaginationOptions,
): IPaginationResult => {
  const page = Math.max(1, Number(options.page) || 1);

  const limit = Math.max(1, Number(options.limit) || 10);

  const skip = (page - 1) * limit;

  const sortBy = options.sortBy || "createdAt";

  const sortOrder = options.sortOrder || "desc";

  return {
    page,
    limit,
    skip,
    sortBy,
    sortOrder,
  };
};

export const paginationHelper = {
  calculatePagination,
};
