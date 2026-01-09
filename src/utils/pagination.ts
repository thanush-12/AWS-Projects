import { type PaginationQuery, type PaginatedResponse } from "../types/init.js";

export const parsePaginationQuery = (query: any): PaginationQuery => {
  return {
    page: Math.max(1, parseInt(query.page) || 1),
    limit: Math.min(100, Math.max(1, parseInt(query.limit) || 10)),
    sortBy: query.sortBy || "created_at",
    sortOrder: (query.sortOrder?.toUpperCase === "DESC" ? "DESC" : "ASC") as
      | "ASC"
      | "DESC",
  };
};

export const buildPaginatedResponse = <T>(
  data: T[],
  total: number,
  page: number,
  limit: number
): PaginatedResponse<T> => {
  return {
    data,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};
