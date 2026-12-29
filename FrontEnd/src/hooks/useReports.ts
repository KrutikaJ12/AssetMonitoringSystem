import { useMutation, useQuery } from "@tanstack/react-query";
import type {
  AssetSummaryReportParams,
  AssetSummaryReportsResponse,
} from "../api/reportsApi";
import {
    getSpeedViolationReports,
    getStartStopReports,
    getMovementReports,
    getStopReports,
    getAssetSummaryReports,
     getAssetReportDetail,
} from "../api/reportsApi";

// Asset Summary Report
export const useAssetSummaryReports = () => {
  return useMutation<
    AssetSummaryReportsResponse,
    Error,
    AssetSummaryReportParams
  >({
    mutationFn: getAssetSummaryReports,
  });
};
// Speed Violation Report
export const useSpeedViolationReports = () => {
    return useQuery({
        queryKey: ["speed-violation-reports"],
        queryFn: getSpeedViolationReports,
    });
};


// Start Stop Report
export const useStartStopReports = () => {
    return useQuery({
        queryKey: ["start-stop-reports"],
        queryFn: getStartStopReports,
    });
};


// Movement Report
export const useMovementReports = () => {
    return useQuery({
        queryKey: ["movement-reports"],
        queryFn: getMovementReports,
    });
};


// Stop Report
export const useStopReports = () => {
    return useQuery({
        queryKey: ["stop-reports"],
        queryFn: getStopReports,
    });
};

export const useAssetReportDetails  = (params: {
    assetId: number;
    fromDate: string;
    toDate: string;
    reportType: "day" | "week" | "month";
}) => {
    return useQuery({
        queryKey: ["asset-report-detail", params],
        queryFn: () => getAssetReportDetail(params),
        enabled:
            !!params.assetId &&
            !!params.fromDate &&
            !!params.toDate &&
            !!params.reportType,
    });
};