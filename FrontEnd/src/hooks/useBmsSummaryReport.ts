import { useQuery } from "@tanstack/react-query";
import { getBmsSummaryReport, BmsSummaryReportParams } from "../api/reportsApi";

// Daily Summary Record
export interface BmsSummaryRecord {
  reportDate: string | null;
  customerID: number | null;
  assetID: number | null;
  assetCode: string | null;
  assetName: string | null;
  batteryID: number | null;
  batterySerialNo: string | null;

  openingSOCPercent: number | null;
  closingSOCPercent: number | null;
  minimumSOCPercent: number | null;
  maximumSOCPercent: number | null;
  averageSOCPercent: number | null;
  averageSOHPercent: number | null;

  minimumPackVoltageV: number | null;
  maximumPackVoltageV: number | null;
  averagePackVoltageV: number | null;

  energyConsumedKWh: number | null;
  energyChargedKWh: number | null;
  chargingMinutes: number | null;
  chargingSessions: number;

  minimumBatteryTemperatureC: number | null;
  maximumBatteryTemperatureC: number | null;
  averageBatteryTemperatureC: number | null;

  maximumCellDeltaV: number | null;
  minimumCellVoltageV: number | null;
  maximumCellVoltageV: number | null;

  cycleCount: number | null;
  faultCount: number;
  batteryCondition: string;

  firstEventDateTimeUtc: string | null;
  lastEventDateTimeUtc: string | null;
}

// Daily Summary KPIs
export interface BmsSummaryKpis {
  assetDays: number;
  assets: number;
  averageClosingSOCPercent: number | null;
  averageSOHPercent: number | null;
  totalEnergyConsumedKWh: number;
  totalEnergyChargedKWh: number;
  totalChargingHours: number;
  totalChargingSessions: number;
  totalFaults: number;
  attentionRequiredRows: number;
}

// API Response
export interface BmsSummaryResponse {
  success: boolean;
  items: BmsSummaryRecord[];
  kpis: BmsSummaryKpis;
  totalRows: number;
  pageNumber: number;
  pageSize: number;
}

// TanStack Query Hook
export const useBmsSummaryReport = (
  params: BmsSummaryReportParams,
  enabled = true,
) => {
  return useQuery<BmsSummaryResponse>({
    queryKey: ["bms-daily-summary-report", params],
    queryFn: async () => {
      const response = await getBmsSummaryReport(params);

      console.log("Daily Summary Hook Response:", response);

      const result = response?.data ?? response;

      if (result == null) {
        throw new Error("Daily Summary API returned an empty response.");
      }

      return result;
    },
    enabled,
    staleTime: 60 * 1000,
  });
};
