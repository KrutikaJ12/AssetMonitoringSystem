const ALLOWED_SORT_FIELDS = new Set([
  "ReportDate",
  "AssetCode",
  "ClosingSOCPercent",
  "AverageSOHPercent",
  "EnergyConsumedKWh",
  "FaultCount"
]);

function isRealIsoDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value ?? "")) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year
    && date.getUTCMonth() === month - 1
    && date.getUTCDate() === day;
}

function toUtcDayNumber(value) {
  const [year, month, day] = value.split("-").map(Number);
  return Math.floor(Date.UTC(year, month - 1, day) / 86400000);
}

function positiveInt(value, fallback, max = Number.MAX_SAFE_INTEGER) {
  if (value === undefined || value === null || value === "") return fallback;
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1 || n > max) return null;
  return n;
}

function validateDailySummaryQuery(query) {
  const errors = [];
  const fromDate = String(query.fromDate ?? "").trim();
  const toDate = String(query.toDate ?? "").trim();

  if (!isRealIsoDate(fromDate)) errors.push("fromDate is required in YYYY-MM-DD format.");
  if (!isRealIsoDate(toDate)) errors.push("toDate is required in YYYY-MM-DD forma.");

  if (errors.length === 0) {
    const fromDay = toUtcDayNumber(fromDate);
    const toDay = toUtcDayNumber(toDate);
    if (toDay < fromDay) errors.push("toDate must be on or after fromDate.");
    if (toDay - fromDay > 366) errors.push("Date range cannot exceed 366 days.");
  }

  const pageNumber = positiveInt(query.pageNumber, 1);
  const pageSize = positiveInt(query.pageSize, 50, 500);
  if (pageNumber === null) errors.push("pageNumber must be a positive integer.");
  if (pageSize === null) errors.push("pageSize must be between 1 and 500.");

  let assetId = null;
  if (query.assetId !== undefined && query.assetId !== null && query.assetId !== "") {
    assetId = positiveInt(query.assetId, null);
    if (assetId === null) errors.push("assetId must be a positive integer.");
  }

  const search = String(query.search ?? "").trim();
  if (search.length > 100) errors.push("search cannot exceed 100 characters.");

  const sortBy = ALLOWED_SORT_FIELDS.has(String(query.sortBy ?? ""))
    ? String(query.sortBy)
    : "ReportDate";

  const sortDirection = String(query.sortDirection ?? "DESC").toUpperCase() === "ASC"
    ? "ASC"
    : "DESC";

  if (errors.length) {
    const error = new Error(errors.join(" "));
    error.statusCode = 400;
    error.code = "INVALID_REPORT_QUERY";
    throw error;
  }

  return {
    fromDate,
    toDate,
    assetId,
    search: search || null,
    pageNumber,
    pageSize,
    sortBy,
    sortDirection
  };
}

module.exports = {
  validateDailySummaryQuery,
  ALLOWED_SORT_FIELDS
};
