export interface Asset {
  AssetID: string;
  AssetCode: string;
  AssetName: string;

  AssetTypeID: number;
  AssetTypeName: string;
  Category: string | null;

  FuelPercentage: number | null;
  Status: string | null;
  LastReportingTime: string | null;

  EngineHours: number | null;
  SpeedKph: number | null;
  WorkingHours: number | null;
  IdleHours: number | null;

  BatterySOC: number | null;
  BatterySOH: number | null;
  BatteryVoltage: number | null;
  BatteryCurrent: number | null;
  BatteryPowerKW: number | null;
  BatteryTemperatureC: number | null;
  BatteryLastReportingTime: string | null;

  RegistrationNo: string | null;
  Make: string | null;
  Model: string | null;
  SerialNo: string | null;
  DeviceID: string | null;
  SIMNo: string | null;
  TankCapacityLitres: number | null;

  OpeningEngineHours: number | null;
  OpeningOdometer: number | null;
  ProtocolType: string | null;

  SiteID: number | null;
  SiteName: string | null;
  OperatorID: string | null;
  OperatorName: string | null;

  // Optional location fields, if supplied by another API.
  Latitude?: number | null;
  Longitude?: number | null;
}