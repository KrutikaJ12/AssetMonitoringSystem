const { sql, getPool } = require("../config/db");

function resolveCustomerId(auth, user, queryCustomerId) {
  const candidates = [
    auth?.customerId,
    auth?.CustomerID,
    user?.CustomerID,
    user?.customerId,
    user?.customerID,
    queryCustomerId,
  ];

  for (const val of candidates) {
    if (val !== null && val !== undefined && String(val).trim() !== "") {
      const num = Number(val);
      if (!Number.isNaN(num) && num > 0) {
        return num;
      }
    }
  }

  

  return 1;
}

function toSqlDateTimeString(value, isEndOfDay = false) {
  if (!value || String(value).trim() === "") return null;
  let str = String(value).trim();

  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
    str = `${str}T${isEndOfDay ? "23:59:59.999" : "00:00:00.000"}`;
  }

  // Strip trailing Z or timezone offset so local wall-clock time is preserved for SQL DATETIME/DATETIME2
  const cleaned = str.replace(/(Z|[+-]\d{2}:?\d{2})$/i, "").replace("T", " ");
  const parts = cleaned.split(" ");
  const datePart = parts[0];
  let timePart = parts[1] || (isEndOfDay ? "23:59:59.999" : "00:00:00.000");

  if (/^\d{2}:\d{2}$/.test(timePart)) {
    timePart = `${timePart}:${isEndOfDay ? "59.999" : "00.000"}`;
  } else if (/^\d{2}:\d{2}:\d{2}$/.test(timePart)) {
    timePart = `${timePart}.${isEndOfDay ? "999" : "000"}`;
  }

  const sqlDt = `${datePart} ${timePart}`;
  const check = new Date(sqlDt.replace(" ", "T"));
  return Number.isNaN(check.getTime()) ? null : sqlDt;
}

function applyCommonFilters(request, sqlQuery, query = {}) {
  let updatedQuery = sqlQuery;

  if (query.vehicleNo && String(query.vehicleNo).trim() !== "") {
    const vehicleTerm = `%${String(query.vehicleNo).trim()}%`;
    request.input("VehicleNo", sql.NVarChar(50), vehicleTerm);
    updatedQuery +=
      " AND ([VehicleNo] LIKE @VehicleNo OR [DeviceIMEI] LIKE @VehicleNo)";
  }

  if (query.deviceImei && String(query.deviceImei).trim() !== "") {
    request.input(
      "DeviceIMEI",
      sql.VarChar(30),
      `%${String(query.deviceImei).trim()}%`
    );
    updatedQuery += " AND [DeviceIMEI] LIKE @DeviceIMEI";
  }

  const fromSql = toSqlDateTimeString(query.fromDate, false);
  if (fromSql) {
    request.input("FromDate", sql.VarChar(30), fromSql);
    updatedQuery += " AND [LastContact] >= CAST(@FromDate AS DATETIME2)";
  }

  const toSql = toSqlDateTimeString(query.toDate, true);
  if (toSql) {
    request.input("ToDate", sql.VarChar(30), toSql);
    updatedQuery += " AND [LastContact] <= CAST(@ToDate AS DATETIME2)";
  }

  return updatedQuery;
}

async function fetchBmsSummaryReport({ auth, user, query = {} }) {
  const customerId = resolveCustomerId(auth, user, query.customerId);
  const pool = getPool();
  const request = pool.request();
  request.input("CustomerID", sql.Int, customerId);

  let sqlQuery = `
    SELECT
      [BmsSummaryId],
      [CustomerID],
      [AssetID],
      [VehicleNo],
      [DeviceIMEI],
      [LastContact],
      [Label],
      [Manufacturer],
      [ProductionDate],
      [BatteryType],
      [Capacity],
      [Rating],
      [BatteryTemperature],
      [BmsCurrent],
      [CellTemperatureArray],
      [CellVoltageArray],
      [PackVoltage],
      [StateOfCharge],
      [BatteryChargingStatus],
      [BatteryFaultClass],
      [BatterySerialNumber],
      [BatteryStringLossStatus],
      [BatteryStringReady],
      [BmsSerialNumber],
      [MaxCellTemperature],
      [MaxCellVoltage],
      [MinCellTemperature],
      [MinCellVoltage],
      [ProtocolVersion],
      [CreatedDate]
    FROM [AssetsDB].[dbo].[BmsSummaryReport]
    WHERE [CustomerID] = @CustomerID
  `;

  sqlQuery = applyCommonFilters(request, sqlQuery, query);
  sqlQuery += " ORDER BY [LastContact] DESC, [BmsSummaryId] DESC;";

  const result = await request.query(sqlQuery);
  return result.recordset;
}

async function fetchBmsCellReport({ auth, user, query = {} }) {
  const customerId = resolveCustomerId(auth, user, query.customerId);
  const pool = getPool();
  const request = pool.request();
  request.input("CustomerID", sql.Int, customerId);

  let sqlQuery = `
    SELECT
      [BmsCellId],
      [BmsSummaryId],
      [CustomerID],
      [AssetID],
      [VehicleNo],
      [DeviceIMEI],
      [LastContact],
      [CellIndex],
      [CellLabel],
      [CellVoltage],
      [CellTemperature],
      [IsCellBalancing],
      [CellStatus],
      [BmsSerialNumber],
      [CreatedDate]
    FROM [AssetsDB].[dbo].[BmsCellReport]
    WHERE [CustomerID] = @CustomerID
  `;

  if (
    query.bmsSummaryId !== undefined &&
    query.bmsSummaryId !== null &&
    String(query.bmsSummaryId).trim() !== "" &&
    !Number.isNaN(Number(query.bmsSummaryId))
  ) {
    request.input("BmsSummaryId", sql.BigInt, Number(query.bmsSummaryId));
    sqlQuery += " AND [BmsSummaryId] = @BmsSummaryId";
  }

  sqlQuery = applyCommonFilters(request, sqlQuery, query);
  sqlQuery += " ORDER BY [LastContact] DESC, [CellIndex] ASC;";

  const result = await request.query(sqlQuery);
  return result.recordset;
}

module.exports = {
  fetchBmsSummaryReport,
  fetchBmsCellReport,
};