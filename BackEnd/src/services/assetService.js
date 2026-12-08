const { sql, getPool } = require("../config/db");
const {createAuditLog} = require("../services/auditLogService");
async function getAssets(customerId, siteId) {
  const pool = await getPool();

  const request = pool.request().input("CustomerID", sql.Int, customerId);

  let siteCondition = "";

  if (siteId) {
    request.input("SiteID", sql.BigInt, Number(siteId));

    siteCondition = `
      AND ais.SiteID = @SiteID
    `;
  }

  const result = await request.query(`
    SELECT 
      am.AssetID, 
      am.AssetCode, 
      am.AssetName, 
      am.AssetTypeID, 
      atm.AssetTypeName, 
      atm.Category, 

      -- LIVE DATA
      als.FuelPercentage,
      als.CurrentStatus AS Status,
      als.LastReceivedDateTimeUtc AS LastReportingTime,
      als.EngineHours,
      als.SpeedKph,

      -- TODAY'S USAGE
      ROUND(ISNULL(als.TodayWorkingMinutes, 0) / 60.0, 2) AS WorkingHours,
      ROUND(ISNULL(als.TodayIdleMinutes, 0) / 60.0, 2) AS IdleHours,

      -- BATTERY LIVE DATA
      bt.StateOfChargePercent AS BatterySOC,
      bt.StateOfHealthPercent AS BatterySOH,
      bt.PackVoltageV AS BatteryVoltage,
      bt.PackCurrentA AS BatteryCurrent,
      bt.PackPowerKW AS BatteryPowerKW,
      bt.BatteryTemperatureC,
      bt.EventDateTimeUtc AS BatteryLastReportingTime,

      -- MASTER DATA
      am.RegistrationNo, 
      am.Make, 
      am.Model, 
      am.SerialNo, 
      am.DeviceID, 
      am.SIMNo, 
      am.TankCapacityLitres, 
      am.OpeningEngineHours, 
      am.OpeningOdometer, 
      am.ProtocolType, 
      ais.SiteID, 
      sm.SiteName,  
      om.OperatorID,
      om.OperatorName

    FROM AssetMaster am 

    LEFT JOIN AssetTypeMaster atm 
      ON am.AssetTypeID = atm.AssetTypeID 

    LEFT JOIN AssetInSite ais 
      ON am.AssetID = ais.AssetID 

    LEFT JOIN SiteMaster sm 
      ON ais.SiteID = sm.SiteID 
    
    LEFT JOIN OperatorMaster om
      ON am.AssetID = om.AssetID

    LEFT JOIN AssetLiveStatus als
      ON am.AssetID = als.AssetID
      AND am.CustomerID = als.CustomerID

    OUTER APPLY (
      SELECT TOP (1)
        abt.StateOfChargePercent,
        abt.StateOfHealthPercent,
        abt.PackVoltageV,
        abt.PackCurrentA,
        abt.PackPowerKW,
        abt.BatteryTemperatureC,
        abt.EventDateTimeUtc
      FROM AssetBatteryTelemetry abt
      WHERE abt.AssetID = am.AssetID
        AND abt.CustomerID = am.CustomerID
      ORDER BY
        abt.ReceivedDateTimeUtc DESC,
        abt.BatteryTelemetryID DESC
    ) bt

    WHERE am.CustomerID = @CustomerID
      ${siteCondition}

    ORDER BY am.AssetID DESC;
  `);

  return result.recordset;
}
async function createAsset(assetData, customerId, userId, ipAddress) {
  const pool = await getPool();

  const { assetCode, assetName, assetTypeId, regNo, siteId, status } =
    assetData;

  // Validation
  if (!assetCode || !assetCode.trim()) {
    throw new Error("Asset code is required.");
  }

  if (!assetName || !assetName.trim()) {
    throw new Error("Asset name is required.");
  }

  if (!assetTypeId) {
    throw new Error("Asset type is required.");
  }

  if (!regNo || !regNo.trim()) {
    throw new Error("Registration number is required.");
  }

  if (!siteId) {
    throw new Error("Site is required.");
  }

  if (!status) {
    throw new Error("Status is required.");
  }

  const transaction = new sql.Transaction(pool);
  let transactionStarted = false;
  try {
    await transaction.begin();
    transactionStarted = true;
    const request = new sql.Request(transaction);

    // 1. Insert into AssetMaster
    const assetResponse = await request
      .input("CustomerID", sql.Int, customerId)
      .input("AssetTypeID", sql.Int, assetTypeId)
      .input("AssetCode", sql.NVarChar(100), assetCode.trim())
      .input("AssetName", sql.NVarChar(100), assetName.trim())
      .input("RegistrationNo", sql.NVarChar(100), regNo.trim())
      .input("Status", sql.NVarChar(50), status).query(`
        INSERT INTO AssetMaster
        (
          CustomerID,
          AssetTypeID,
          AssetCode,
          AssetName,
          RegistrationNo,
          Status
        )
        OUTPUT INSERTED.AssetID
        VALUES
        (
          @CustomerID,
          @AssetTypeID,
          @AssetCode,
          @AssetName,
          @RegistrationNo,
          @Status
        );
      `);

    const assetId = assetResponse.recordset[0].AssetID;

    // 2. Insert into AssetInSite
    await new sql.Request(transaction)
      .input("AssetID", sql.Int, assetId)
      .input("SiteID", sql.Int, siteId).query(`
        INSERT INTO AssetInSite
        (
          AssetID,
          SiteID
        )
        VALUES
        (
          @AssetID,
          @SiteID
        );
      `);

    await transaction.commit();
    transactionStarted = false;
    await createAuditLog({
      customerId,
      userId,
      action: "CREATE",
      module: "ASSET",
      recordId: assetId,
      description: `Asset ${assetCode.trim()} was created`,
      oldValues: null,
      newValues: {
        AssetID: assetId,
        AssetCode: assetCode.trim(),
        AssetName: assetName.trim(),
        AssetTypeID: assetTypeId,
        RegistrationNo: regNo.trim(),
        SiteID: siteId,
        Status: status,
      },
      ipAddress,
    });
    return {
      AssetID: assetId,
      AssetCode: assetCode,
      AssetName: assetName,
      AssetTypeID: assetTypeId,
      RegistrationNo: regNo,
      SiteID: siteId,
      Status: status,
    };
  } catch (error) {
    if (transactionStarted) {
      await transaction.rollback();
    }
    throw error;
  }
}
async function updateAsset(assetId, customerId, assetData, userId, ipAddress) {
  const pool = await getPool();
  const { assetCode, assetName, assetTypeId, regNo, siteId, status } =
    assetData;

  if (!assetCode || !assetCode.trim()) {
    throw new Error("Asset code is required.");
  }

  if (!assetName || !assetName.trim()) {
    throw new Error("Asset name is required.");
  }

  if (!assetTypeId) {
    throw new Error("Asset type is required.");
  }

  if (!regNo || !regNo.trim()) {
    throw new Error("Registration number is required.");
  }

  if (!siteId) {
    throw new Error("Site is required.");
  }

  if (!status) {
    throw new Error("Status is required.");
  }

  const transaction = new sql.Transaction(pool);
  let transactionStarted = false;
  try {
    await transaction.begin();
    transactionStarted = true;
    const request = new sql.Request(transaction);
    const oldAssetResponse = await new sql.Request(transaction)
      .input("AssetID", sql.Int, assetId)
      .input("CustomerID", sql.Int, customerId).query(`
    SELECT
      am.AssetID,
      am.CustomerID,
      am.AssetTypeID,
      am.AssetCode,
      am.AssetName,
      am.RegistrationNo,
      am.Status,
      ais.SiteID
    FROM AssetMaster am
    LEFT JOIN AssetInSite ais
      ON am.AssetID = ais.AssetID
    WHERE am.AssetID = @AssetID
      AND am.CustomerID = @CustomerID;
  `);

    if (oldAssetResponse.recordset.length === 0) {
      throw new Error("Asset not found.");
    }

    const oldValues = oldAssetResponse.recordset[0];
    const assetResponse = await request
      .input("AssetID", sql.Int, assetId)
      .input("CustomerID", sql.Int, customerId)
      .input("AssetTypeID", sql.Int, assetTypeId)
      .input("AssetCode", sql.NVarChar(100), assetCode.trim())
      .input("AssetName", sql.NVarChar(100), assetName.trim())
      .input("RegistrationNo", sql.NVarChar(100), regNo.trim())
      .input("SiteID", sql.Int, siteId)
      .input("Status", sql.NVarChar(50), status).query(`
    UPDATE AssetMaster
    SET
        AssetCode = @AssetCode,
        AssetName = @AssetName,
        AssetTypeID = @AssetTypeID,
        RegistrationNo = @RegistrationNo,
        Status = @Status
    WHERE AssetID = @AssetID
      AND CustomerID = @CustomerID;

    UPDATE AssetInSite
    SET
        SiteID = @SiteID
    WHERE AssetID = @AssetID;

       SELECT 
       am.AssetID,
       am.CustomerID,
       am.AssetTypeID,
       am.AssetCode,
       am.AssetName,
       am.RegistrationNo,
       am.Status,
       ais.SiteID
    FROM AssetMaster am
    LEFT JOIN AssetInSite ais
    ON am.AssetID = ais.AssetID
WHERE am.AssetID = @AssetID
  AND am.CustomerID = @CustomerID;
`);
    const newValues = assetResponse.recordset[0];

    const onlyStatusChanged =
      oldValues.AssetCode === newValues.AssetCode &&
      oldValues.AssetName === newValues.AssetName &&
      oldValues.AssetTypeID === newValues.AssetTypeID &&
      oldValues.RegistrationNo === newValues.RegistrationNo &&
      oldValues.SiteID === newValues.SiteID &&
      oldValues.Status !== newValues.Status;

    const action = onlyStatusChanged ? "STATUS_CHANGE" : "UPDATE";

    await transaction.commit();
    transactionStarted = false;
    await createAuditLog({
      customerId,
      userId,
      action,
      module: "ASSET",
      recordId: assetId,
      description:
        action === "STATUS_CHANGE"
          ? `Asset ${newValues.AssetCode} status changed`
          : `Asset ${newValues.AssetCode} was updated`,
      oldValues,
      newValues,
      ipAddress,
    });
    return newValues;
  } catch (error) {
    if (transactionStarted) {
      await transaction.rollback();
    }
    throw error;
  }
}
module.exports = { getAssets, createAsset, updateAsset };
