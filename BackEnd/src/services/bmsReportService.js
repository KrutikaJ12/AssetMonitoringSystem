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
      ? String(row.VehicleNo).trim().replace(/^asset\s*#?\s*/i, "")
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

async function fetchBmsSummaryReport({ auth, user, query = {} }) {
  const customerId = resolveCustomerId({ auth, user, query });
  const pool = await getPool();
  const request = pool.request();

  const now = new Date();
  const defaultDate = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  );

  const fromDate = toSqlDate(query.fromDate, defaultDate);
  const toDate = toSqlDate(query.toDate, defaultDate);

  const rawVehicle = parseOptionalString(query.vehicleNo, 100);
  const extractedAssetFromVehicle = rawVehicle
    ? rawVehicle.replace(/^asset\s*#?\s*/i, "").trim()
    : null;

  const assetId =
    parseOptionalId(query.assetId) ?? parseOptionalId(extractedAssetFromVehicle);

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
};