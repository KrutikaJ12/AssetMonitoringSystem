import { useQuery } from "@tanstack/react-query";
import {
  getBmsSummaryReport,
  BmsSummaryReportParams,
} from "../api/reportsApi";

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

export interface BmsSummaryResponse {
  success: boolean;
  items: BmsSummaryRecord[];
  kpis: BmsSummaryKpis;
  totalRows: number;
  pageNumber: number;
  pageSize: number;
}

export const useBmsSummaryReport = (
  params: BmsSummaryReportParams,
  enabled: boolean = true,
) => {
  return useQuery<BmsSummaryResponse>({
    queryKey: ["bms-daily-summary-report", params],

    queryFn: async (): Promise<BmsSummaryResponse> => {
      const response = await getBmsSummaryReport(params);

      const result = response?.data ?? response;

      if (!result) {
        throw new Error("Daily Summary API returned an empty response.");
      }

      return result as BmsSummaryResponse;
    },

    enabled,
    staleTime: 60 * 1000,
  });
};