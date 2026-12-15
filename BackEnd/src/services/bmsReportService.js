const sql = require("mssql");
const { getPool } = require("../config/db");

function resolveCustomerId({ auth, user, query }) {
  const raw =
    user?.CustomerID ??
    user?.customer_id ??
    user?.customerId ??
    auth?.CustomerID ??
    auth?.customerId ??
    query?.customerId;

  const customerId = Number(raw);
  if (!Number.isSafeInteger(customerId) || customerId <= 0) {
    const error = new Error("CustomerID claim is missing or invalid.");
    error.statusCode = 401;
    error.code = "INVALID_CUSTOMER_CLAIM";
    throw error;
  }

  return customerId;
}

function parseOptionalId(val) {
  if (val === undefined || val === null || String(val).trim() === "") {
    return null;
  }
  const num = Number(val);
  return Number.isSafeInteger(num) && num > 0 ? num : null;
}

function parseOptionalString(val, maxLen = 100) {
  if (val === undefined || val === null) return null;
  const str = String(val).trim();
  return str ? str.slice(0, maxLen) : null;
}
function dateOnly(value) {
  if (value == null) return null;

  if (typeof value === "string") {
    return value.slice(0, 10);
  }

  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString().slice(0, 10);
  }

  return null;
}
function toSqlDate(val, fallback) {
  if (!val) return fallback;
  const str = String(val).trim();
  const datePart = str.includes("T") ? str.split("T")[0] : str.split(" ")[0];
  if (!/^\d{4}-\d{2}-\d{2}$/.test(datePart)) {
    return fallback;
  }
  return new Date(`${datePart}T00:00:00.000Z`);
}

function parseOptionalDateTime(val) {
  if (val === undefined || val === null || String(val).trim() === "") {
    return null;
  }
  const d = new Date(String(val).trim());
  return Number.isNaN(d.getTime()) ? null : d;
}

function toNumOrNull(val) {
  if (val === null || val === undefined || val === "") return null;
  const n = Number(val);
  return Number.isFinite(n) ? n : null;
}

function mapSummaryRow(row) {
  const reportDate = row.ReportDate ?? null;
  const minCellV = toNumOrNull(row.MinCellVoltageV ?? row.MinCellVoltage);
  const maxCellV = toNumOrNull(row.MaxCellVoltageV ?? row.MaxCellVoltage);
  const avgCellV = toNumOrNull(row.AvgCellVoltageV ?? row.AvgCellVoltage);
  const deltaCellV = toNumOrNull(row.CellVoltageDeltaV);
  const minCellT = toNumOrNull(row.MinCellTempC ?? row.MinCellTemperature);
  const maxCellT = toNumOrNull(row.MaxCellTempC ?? row.MaxCellTemperature);
  const avgCellT = toNumOrNull(row.AvgCellTempC ?? row.AvgCellTemperature);

  const vehicleNo =
    row.VehicleNo != null && String(row.VehicleNo).trim() !== ""
      ? String(row.VehicleNo)
          .trim()
          .replace(/^asset\s*#?\s*/i, "")
      : row.AssetID != null
        ? String(row.AssetID)
        : null;

  return {
    CustomerID: row.CustomerID ?? null,
    AssetID: row.AssetID ?? null,
    BatteryID: row.BatteryID ?? null,
    VehicleNo: vehicleNo,
    LastContact: reportDate,
    ReportDate: reportDate,
    TelemetryCount: toNumOrNull(row.TelemetryCount) ?? 0,
    MinCellVoltage: minCellV,
    MaxCellVoltage: maxCellV,
    AvgCellVoltage: avgCellV,
    CellVoltageDeltaV: deltaCellV,
    MinCellTempC: minCellT,
    MaxCellTempC: maxCellT,
    AvgCellTempC: avgCellT,
    MinCellTemperature: minCellT,
    MaxCellTemperature: maxCellT,
    AvgCellTemperature: avgCellT,
    AlarmCount: toNumOrNull(row.AlarmCount) ?? 0,
    HighSeverityAlarmCount: toNumOrNull(row.HighSeverityAlarmCount) ?? 0,
    AlarmCodes: row.AlarmCodes ?? null,
    TotalRows: toNumOrNull(row.TotalRows) ?? 0,
  };
}
// Daily Summary mapping helpers. These deliberately reuse toNumOrNull()
// so the existing BMS summary and cell report behavior remains unchanged.
function integerOrNull(value) {
  const number = toNumOrNull(value);
  return number !== null && Number.isSafeInteger(number) ? number : null;
}

function isoUtcOrNull(value) {
  if (value === null || value === undefined || value === "") return null;

  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function parseRequiredSqlDate(value, fieldName) {
  const raw = value instanceof Date ? dateOnly(value) : String(value ?? "").trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw);

  if (!match) {
    const error = new Error(`${fieldName} must be a valid date in YYYY-MM-DD format.`);
    error.statusCode = 400;
    throw error;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));

  // Reject normalized dates such as 2026-02-31 rather than silently changing them.
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    const error = new Error(`${fieldName} must be a real calendar date.`);
    error.statusCode = 400;
    throw error;
  }

  return date;
}

function mapRow(row) {
  return {
    reportDate: dateOnly(row.ReportDate),
    customerID: integerOrNull(row.CustomerID),
    assetID: integerOrNull(row.AssetID),
    assetCode: row.AssetCode ?? null,
    assetName: row.AssetName ?? null,
    batteryID: integerOrNull(row.BatteryID),
    batterySerialNo: row.BatterySerialNo ?? null,
    openingSOCPercent: toNumOrNull(row.OpeningSOCPercent),
    closingSOCPercent: toNumOrNull(row.ClosingSOCPercent),
    minimumSOCPercent: toNumOrNull(row.MinimumSOCPercent),
    maximumSOCPercent: toNumOrNull(row.MaximumSOCPercent),
    averageSOCPercent: toNumOrNull(row.AverageSOCPercent),
    averageSOHPercent: toNumOrNull(row.AverageSOHPercent),
    minimumPackVoltageV: toNumOrNull(row.MinimumPackVoltageV),
    maximumPackVoltageV: toNumOrNull(row.MaximumPackVoltageV),
    averagePackVoltageV: toNumOrNull(row.AveragePackVoltageV),
    energyConsumedKWh: toNumOrNull(row.EnergyConsumedKWh),
    energyChargedKWh: toNumOrNull(row.EnergyChargedKWh),
    chargingMinutes: toNumOrNull(row.ChargingMinutes),
    chargingSessions: integerOrNull(row.ChargingSessions) ?? 0,
    minimumBatteryTemperatureC: toNumOrNull(row.MinimumBatteryTemperatureC),
    maximumBatteryTemperatureC: toNumOrNull(row.MaximumBatteryTemperatureC),
    averageBatteryTemperatureC: toNumOrNull(row.AverageBatteryTemperatureC),
    maximumCellDeltaV: toNumOrNull(row.MaximumCellDeltaV),
    minimumCellVoltageV: toNumOrNull(row.MinimumCellVoltageV),
    maximumCellVoltageV: toNumOrNull(row.MaximumCellVoltageV),
    cycleCount: integerOrNull(row.CycleCount),
    faultCount: integerOrNull(row.FaultCount) ?? 0,
    batteryCondition: row.BatteryCondition ?? "HEALTHY",
    firstEventDateTimeUtc: isoUtcOrNull(row.FirstEventDateTimeUtc),
    lastEventDateTimeUtc: isoUtcOrNull(row.LastEventDateTimeUtc),
  };
}

function emptyKpis() {
  return {
    assetDays: 0,
    assets: 0,
    averageClosingSOCPercent: null,
    averageSOHPercent: null,
    totalEnergyConsumedKWh: 0,
    totalEnergyChargedKWh: 0,
    totalChargingHours: 0,
    totalChargingSessions: 0,
    totalFaults: 0,
    attentionRequiredRows: 0,
  };
}

function mapKpis(row) {
  if (!row) return emptyKpis();

  return {
    assetDays: integerOrNull(row.AssetDays) ?? 0,
    assets: integerOrNull(row.Assets) ?? 0,
    averageClosingSOCPercent: toNumOrNull(row.AverageClosingSOCPercent),
    averageSOHPercent: toNumOrNull(row.AverageSOHPercent),
    totalEnergyConsumedKWh: toNumOrNull(row.TotalEnergyConsumedKWh) ?? 0,
    totalEnergyChargedKWh: toNumOrNull(row.TotalEnergyChargedKWh) ?? 0,
    totalChargingHours: toNumOrNull(row.TotalChargingHours) ?? 0,
    totalChargingSessions: integerOrNull(row.TotalChargingSessions) ?? 0,
    totalFaults: integerOrNull(row.TotalFaults) ?? 0,
    attentionRequiredRows: integerOrNull(row.AttentionRequiredRows) ?? 0,
  };
}

async function getDailyEvBatterySummary(customerId, query = {}, abortSignal) {
  // The controller supplies customerId from the authenticated JWT claim.
  const normalizedCustomerId = parseOptionalId(customerId);
  if (!normalizedCustomerId) {
    const error = new Error("Authenticated CustomerID is missing or invalid.");
    error.statusCode = 401;
    error.code = "INVALID_CUSTOMER_CLAIM";
    throw error;
  }

  const fromDate = parseRequiredSqlDate(query.fromDate, "fromDate");
  const toDate = parseRequiredSqlDate(query.toDate, "toDate");

  if (fromDate > toDate) {
    const error = new Error("fromDate cannot be later than toDate.");
    error.statusCode = 400;
    throw error;
  }

  const rawAssetId = query.assetId;
  const assetId = parseOptionalId(rawAssetId);
  if (rawAssetId !== undefined && rawAssetId !== null && String(rawAssetId).trim() !== "" && !assetId) {
    const error = new Error("assetId must be a positive integer.");
    error.statusCode = 400;
    throw error;
  }

  const rawPageNumber = Number(query.pageNumber);
  const rawPageSize = Number(query.pageSize);
  const pageNumber = Number.isSafeInteger(rawPageNumber) && rawPageNumber > 0
    ? rawPageNumber
    : 1;
  const pageSize = Number.isSafeInteger(rawPageSize) && rawPageSize > 0
    ? Math.min(rawPageSize, 200)
    : 50;

  const search = parseOptionalString(query.search, 100);
  const sortBy = parseOptionalString(query.sortBy, 30) || "ReportDate";
  const requestedDirection = String(query.sortDirection || "DESC").toUpperCase();
  const sortDirection = requestedDirection === "ASC" ? "ASC" : "DESC";

  if (abortSignal?.aborted) {
    const error = new Error("The report request was cancelled.");
    error.name = "AbortError";
    throw error;
  }

  const pool = await getPool();
  const request = pool.request();
  const cancelRequest = () => {
    try {
      request.cancel();
    } catch {
      // The SQL request may already have completed.
    }
  };

  if (abortSignal) {
    abortSignal.addEventListener("abort", cancelRequest, { once: true });
  }

  try {
    request.input("CustomerID", sql.BigInt, normalizedCustomerId);
    request.input("FromDate", sql.Date, fromDate);
    request.input("ToDate", sql.Date, toDate);
    request.input("AssetID", sql.BigInt, assetId);
    request.input("Search", sql.NVarChar(100), search);
    request.input("PageNumber", sql.Int, pageNumber);
    request.input("PageSize", sql.Int, pageSize);
    request.input("SortBy", sql.NVarChar(30), sortBy);
    request.input("SortDirection", sql.NVarChar(4), sortDirection);

    const result = await request.execute("dbo.usp_Report_DailyEVBatterySummary");
    const reportRows = result.recordsets?.[0] ?? [];
    const kpiRows = result.recordsets?.[1] ?? [];

    const items = reportRows.map(mapRow);
    const totalRows = integerOrNull(reportRows[0]?.TotalRows) ?? 0;

    return {
      items,
      kpis: mapKpis(kpiRows[0]),
      totalRows,
      pageNumber,
      pageSize,
    };
  } finally {
    if (abortSignal) {
      abortSignal.removeEventListener("abort", cancelRequest);
    }
  }
}

async function fetchBmsSummaryReport({ auth, user, query = {} }) {
  const customerId = resolveCustomerId({ auth, user, query });
  const pool = await getPool();
  const request = pool.request();

  const now = new Date();
  const defaultDate = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  );

  const fromDate = toSqlDate(query.fromDate, defaultDate);
  const toDate = toSqlDate(query.toDate, defaultDate);

  const rawVehicle = parseOptionalString(query.vehicleNo, 100);
  const extractedAssetFromVehicle = rawVehicle
    ? rawVehicle.replace(/^asset\s*#?\s*/i, "").trim()
    : null;

  const assetId =
    parseOptionalId(query.assetId) ??
    parseOptionalId(extractedAssetFromVehicle);

  const searchParts = [
    parseOptionalString(query.search, 100),
    !assetId ? rawVehicle : null,
    parseOptionalString(query.deviceImei, 100),
  ].filter(Boolean);

  const search =
    searchParts.length > 0 ? searchParts.join(" ").slice(0, 100) : null;

  const rawPage = Number(query.pageNumber);
  const rawSize = Number(query.pageSize);
  const pageNumber = Number.isSafeInteger(rawPage) && rawPage > 0 ? rawPage : 1;
  const pageSize =
    Number.isSafeInteger(rawSize) && rawSize > 0 ? Math.min(rawSize, 200) : 50;

  const allowedSortCols = new Set([
    "ReportDate",
    "AssetID",
    "AlarmCount",
    "MaxCellTempC",
  ]);
  const sortBy = allowedSortCols.has(String(query.sortBy))
    ? String(query.sortBy)
    : "ReportDate";
  const sortDirection =
    String(query.sortDirection || "DESC").toUpperCase() === "ASC"
      ? "ASC"
      : "DESC";

  request.input("CustomerID", sql.BigInt, customerId);
  request.input("FromDate", sql.Date, fromDate);
  request.input("ToDate", sql.Date, toDate);
  request.input("AssetID", sql.BigInt, assetId);
  request.input("Search", sql.NVarChar(100), search);
  request.input("PageNumber", sql.Int, pageNumber);
  request.input("PageSize", sql.Int, pageSize);
  request.input("SortBy", sql.NVarChar(30), sortBy);
  request.input("SortDirection", sql.NVarChar(4), sortDirection);

  const result = await request.execute("dbo.usp_Report_BmsSummaryReport");
  const reportRows = result.recordsets?.[0] ?? [];
  console.log("Report", reportRows);
  return reportRows.map(mapSummaryRow);
}

async function fetchBmsCellReport({ auth, user, query = {} }) {
  const customerId = resolveCustomerId({ auth, user, query });
  const pool = await getPool();
  const request = pool.request();

  const assetId = parseOptionalId(query.assetId);
  const batteryId = parseOptionalId(query.batteryId);
  const batteryTelemetryId = parseOptionalId(query.batteryTelemetryId);
  const fromDateTime = parseOptionalDateTime(query.fromDate);
  const toDateTime = parseOptionalDateTime(query.toDate);
  const vehicleNo = parseOptionalString(query.vehicleNo, 100);
  const deviceImei = parseOptionalString(query.deviceImei, 100);

  request.input("CustomerID", sql.BigInt, customerId);
  request.input("AssetID", sql.BigInt, assetId);
  request.input("BatteryID", sql.BigInt, batteryId);
  request.input("BatteryTelemetryID", sql.BigInt, batteryTelemetryId);
  request.input("FromDateTime", sql.DateTime2, fromDateTime);
  request.input("ToDateTime", sql.DateTime2, toDateTime);
  request.input("VehicleNo", sql.NVarChar(100), vehicleNo);
  request.input("DeviceIMEI", sql.NVarChar(100), deviceImei);

  const cellQuery = `
    SELECT TOP 500
      c.CellReadingID,
      c.BatteryTelemetryID,
      c.CustomerID,
      c.AssetID,
      c.BatteryID,
      c.CellNo,
      c.CellVoltageV,
      c.CellTemperatureC,
      t.EventDateTimeUtc
    FROM dbo.AssetBatteryCellReading AS c
    INNER JOIN dbo.AssetBatteryTelemetry AS t
      ON t.BatteryTelemetryID = c.BatteryTelemetryID
    WHERE c.CustomerID = @CustomerID
      AND (@AssetID IS NULL OR c.AssetID = @AssetID)
      AND (@BatteryID IS NULL OR c.BatteryID = @BatteryID)
      AND (@BatteryTelemetryID IS NULL OR c.BatteryTelemetryID = @BatteryTelemetryID)
      AND (@FromDateTime IS NULL OR t.EventDateTimeUtc >= @FromDateTime)
      AND (@ToDateTime IS NULL OR t.EventDateTimeUtc <= @ToDateTime)
      AND (@VehicleNo IS NULL OR CAST(c.AssetID AS NVARCHAR(50)) LIKE N'%' + @VehicleNo + N'%')
      AND (@DeviceIMEI IS NULL OR CAST(c.BatteryID AS NVARCHAR(50)) LIKE N'%' + @DeviceIMEI + N'%')
    ORDER BY t.EventDateTimeUtc DESC, c.CellNo ASC
  `;

  const result = await request.query(cellQuery);
  const rows = result.recordset ?? [];

  return {
    cellReadings: rows,
    temperatureReadings: rows.map((r) => ({
      CellReadingID: r.CellReadingID,
      BatteryTelemetryID: r.BatteryTelemetryID,
      AssetID: r.AssetID,
      BatteryID: r.BatteryID,
      CellNo: r.CellNo,
      CellTemperatureC: r.CellTemperatureC,
      EventDateTimeUtc: r.EventDateTimeUtc,
    })),
  };
}

module.exports = {
  fetchBmsSummaryReport,
  fetchBmsCellReport,
  getDailyEvBatterySummary,
};
