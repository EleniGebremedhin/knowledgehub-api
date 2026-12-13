function paginationFromQuery(query) {
  const page = query.page;
  const limit = query.limit;
  return {
    page,
    limit,
    skip: (page - 1) * limit
  };
}

function paginationMeta(page, limit, total) {
  return {
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit)
  };
}

module.exports = { paginationFromQuery, paginationMeta };
