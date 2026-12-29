export interface AssetSummaryReport {
  SiteName: string;
  AssetID: number;
  AssetCode: string;
  StartDate: string;
  EndDate: string;
  WorkingHours: number;
  FuelConsumedLitres: number | null;
}

export interface AssetReportFilters {
  assetId: number;
  fromDate: string;
  toDate: string;
  reportType: "day" | "week" | "month";
}