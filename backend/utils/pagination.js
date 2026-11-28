export function parsePagination(
  query,
  { defaultLimit = 20, maxLimit = 100 } = {},
) {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(
    maxLimit,
    Math.max(1, Number(query.limit) || defaultLimit),
  );
  const offset = (page - 1) * limit;
  return { page, limit, offset };
}

export function buildMeta({ page, limit, total }) {
  return {
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit) || 1,
  };
}
