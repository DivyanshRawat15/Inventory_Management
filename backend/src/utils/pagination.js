export const parsePagination = (query) => {
  const page = Math.max(Number.parseInt(query.page || "1", 10) || 1, 1);
  const limit = Math.min(Math.max(Number.parseInt(query.limit || "10", 10) || 10, 1), 100);
  const offset = (page - 1) * limit;

  return { page, limit, offset };
};

export const buildPaginatedResponse = ({ items, page, limit, total }) => ({
  items,
  pagination: {
    page,
    limit,
    total,
    totalPages: Math.max(Math.ceil(total / limit), 1),
  },
});
