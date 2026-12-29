
export interface DashboardSummary {
  totalAssets: number;
  runningAssets: number;
  idleAssets: number;
  stoppedAssets: number;
  offlineAssets: number;
  unknownAssets: number;
  totalSites: number;
  activeOperators: number;
}

export interface DashboardBatteryRange {
  from0To25: number;
  from25To50: number;
  from50To75: number;
  from75To100: number;
}

export interface DashboardBatteryStatistics {
  batteryStatus: DashboardBatteryRange;
  batteryHealth: DashboardBatteryRange;
  batteryTemperature: {
    from0To15: number;
    from15To30: number;
    from30To45: number;
    above45: number;
  };
  chargingStatus: {
    charging: number;
    notCharging: number;
    unknown: number;
  };
}

export interface DashboardAssetStatus {
  status: string;
  count: number;
}

export interface DashboardAssetType {
  assetType: string;
  count: number;
}

export interface DashboardWorkingHours {
  summary: {
    engineHours: number;
    workingHours: number;
    idleHours: number;
    stoppedHours: number;
  };
}

export interface DashboardAlert {
  alertId: string;
  assetId: string;
  assetName: string;
  alertType: string;
  alertLevel: "Low" | "Medium" | "High" | "Critical";
  alertMessage: string;
  alertDateTime: string;
}


export interface DashboardSiteSummary {
  siteId: string;
  siteName: string;
  totalAssets: number;
  activeAssets: number;
  idleAssets: number;
  operators: number;
  maintenance: number;
  fuelConsumption: number;
  utilization: number;
}


export interface DashboardData {
  summary: DashboardSummary;
  evSummary: {
    evAssets: number;
    chargingAssets: number;
    averageBatterySOC: number | null;
    averageBatterySOH: number | null;
    averageBatteryTemperature: number | null;
    evWarningAssets: number;
    evCriticalFaultAssets: number;
  };
  batteryStatistics: DashboardBatteryStatistics;
  assetStatus: DashboardAssetStatus[];
  workingHours: DashboardWorkingHours;
  assetTypes: DashboardAssetType[];
  recentAlerts: DashboardAlert[];
  siteSummary: DashboardSiteSummary[];
}

export interface DashboardResponse {
  success: boolean;
  data: DashboardData;
  statusCode: number;
}
