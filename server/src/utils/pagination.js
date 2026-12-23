// NexORA — shared pagination clamping.
// Query-string page/limit are untrusted: NaN, negative, or huge values
// must never reach skip()/limit() (500s or full-table dumps).
const parsePagination = (query = {}, defaultLimit = 50, maxLimit = 500) => {
  const pageNum = Math.max(1, Math.floor(Number(query.page)) || 1);
  const limitNum = Math.min(maxLimit, Math.max(1, Math.floor(Number(query.limit)) || defaultLimit));
  return { pageNum, limitNum, skip: (pageNum - 1) * limitNum };
};

module.exports = { parsePagination };
