import { httpRequest, HttpMethods } from "../services";
export interface AssetSummaryReport {
  SiteName: string;
  AssetID: number;
  AssetCode: string;
  StartDate: string;
  EndDate: string;
  WorkingHours: number;
  FuelConsumedLitres: number | null;
}
export interface AssetSummaryReportsResponse {
  success: boolean;
  data: AssetSummaryReport[];
  statusCode: number;
}
export interface AssetSummaryReportParams {
  assetId: number;
  fromDate: string;
  toDate: string;
  reportType: "day" | "week" | "month";
}
// Asset Summary Report
export const getAssetSummaryReports = (
  data: AssetSummaryReportParams,
) => {
  return httpRequest<AssetSummaryReportsResponse, AssetSummaryReportParams>({
    url: "/reports/assets-summary",
    method: HttpMethods.POST,
    payload: data,
  });
};
// Speed Violation Report
export const getSpeedViolationReports = () => {
    return httpRequest({
        url: "/reports/speed-violation",
        method: HttpMethods.GET,
    });
};

// Start Stop Report
export const getStartStopReports = () => {
    return httpRequest({
        url: "/reports/start-stop",
        method: HttpMethods.GET,
    });
};

// Movement Report
export const getMovementReports = () => {
    return httpRequest({
        url: "/reports/movement",
        method: HttpMethods.GET,
    });
};

// Stop Report
export const getStopReports = () => {
    return httpRequest({
        url: "/reports/stop",
        method: HttpMethods.GET,
    });
};

// =====================================================
// Asset Report Details
// =====================================================
export const getAssetReportDetail = (params: {
    assetId: number;
    fromDate: string;
    toDate: string;
    reportType: "day" | "week" | "month";
}) => {
    return httpRequest({
        url: "/reports/asset-details",
        method: HttpMethods.GET,
        params,
    });
};

// =====================================================
// BmsCellReport
// =====================================================
export const getBmsCellReport = (params: {
    vehicleNo?: string;
    deviceImei?: string;
    assetId?: number | string;
    batteryId?: number | string;
    batteryTelemetryId?: number | string;
    fromDate?: string;
    toDate?: string;
    customerId?: number | string;
} = {}) => {
    const cleanParams: Record<string, string | number> = {};

    Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && String(value).trim() !== "") {
            cleanParams[key] = value;
        }
    });

    return httpRequest({
        url: "/reports/bms-cell",
        method: HttpMethods.GET,
        params: cleanParams,
    });
};


// =====================================================
// BmsSummaryReport
// =====================================================
export interface BmsDailySummaryReportParams {
    vehicleNo?: string;
    deviceImei?: string;
    assetId?: number | string;
    fromDate?: string;
    toDate?: string;
    search?: string;
    pageNumber?: number;
    pageSize?: number;
    sortBy?: string;
    sortDirection?: "ASC" | "DESC" | "asc" | "desc";
    customerId?: number | string;
}

export const getBmsDailySummaryReport = (params: BmsDailySummaryReportParams = {}) => {
    const cleanParams: Record<string, string | number> = {};

    Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && String(value).trim() !== "") {
            cleanParams[key] = value;
        }
    });

    return httpRequest({
        url: "/reports/bms-summary",
        method: HttpMethods.GET,
        params: cleanParams,
    });
};


// =====================================================
// BMS Daily Summary Report
// =====================================================

export interface BmsSummaryReportParams {
    fromDate: string;
    toDate: string;
    assetId?: number | string;
    search?: string;
    pageNumber?: number;
    pageSize?: number;
    sortBy?: string;
    sortDirection?: "ASC" | "DESC";
}

export const getBmsSummaryReport = (
    params: BmsSummaryReportParams
) => {
    const cleanParams: Record<string, string | number> = {};

    Object.entries(params).forEach(([key, value]) => {
        if (
            value !== undefined &&
            value !== null &&
            String(value).trim() !== ""
        ) {
            cleanParams[key] = value;
        }
    });

    return httpRequest({
        url: "/reports/bms-dailyReportSummary",
        method: HttpMethods.GET,
        params: cleanParams,
    });
};
