import { useQuery, type UseQueryOptions } from "@tanstack/react-query";
import { getBmsCellReport } from "../api/reportsApi";

export interface BmsCellReportFilters {
  vehicleNo?: string;
  deviceImei?: string;
  assetId?: number | string;
  batteryId?: number | string;
  batteryTelemetryId?: number | string;
  fromDate?: string;
  toDate?: string;
  customerId?: number | string;
}

export interface ApiCellReading {
  CellReadingID?: number;
  BatteryTelemetryID?: number | string | null;
  CustomerID?: number;
  AssetID?: number | string | null;
  BatteryID?: number | string | null;
  VehicleNo?: string | null;
  DeviceIMEI?: string | null;
  BmsSerialNumber?: string | null;
  CellNo?: number | string | null;
  CellVoltageV?: number | string | null;
  CellTemperatureC?: number | string | null;
  BalancingActive?: boolean | number | null;
  EventDateTimeUtc?: string | null;
  LastContact?: string | null;
}

export interface ApiTemperatureReading {
  BatteryTemperatureReadingID?: number;
  BatteryTelemetryID?: number | string | null;
  CustomerID?: number;
  AssetID?: number | string | null;
  BatteryID?: number | string | null;
  VehicleNo?: string | null;
  DeviceIMEI?: string | null;
  BmsSerialNumber?: string | null;
  TemperatureSensorNo?: number | string | null;
  TemperatureC?: number | string | null;
  EventDateTimeUtc?: string | null;
  CreatedDateTimeUtc?: string | null;
}

export interface BmsCellReportData {
  cellReadings: ApiCellReading[];
  temperatureReadings: ApiTemperatureReading[];
}

export const useGetBmsCellReport = (
  filters: BmsCellReportFilters = {},
  options: Omit<
    UseQueryOptions<BmsCellReportData, Error, BmsCellReportData, unknown[]>,
    "queryKey" | "queryFn"
  > = {}
) => {
  const normalizedFilters: BmsCellReportFilters = {
    vehicleNo: filters.vehicleNo || "",
    deviceImei: filters.deviceImei || "",
    assetId: filters.assetId || "",
    batteryId: filters.batteryId || "",
    batteryTelemetryId: filters.batteryTelemetryId || "",
    fromDate: filters.fromDate || "",
    toDate: filters.toDate || "",
    customerId: filters.customerId || "",
  };

  return useQuery({
    queryKey: ["/bms/cell-report", normalizedFilters],
    queryFn: async (): Promise<BmsCellReportData> => {
      const res = await getBmsCellReport(normalizedFilters);
      const raw = res?.data ?? res;

      if (Array.isArray(raw)) {
        return {
          cellReadings: raw,
          temperatureReadings: [],
        };
      }

      return {
        cellReadings: Array.isArray(raw?.cellReadings) ? raw.cellReadings : [],
        temperatureReadings: Array.isArray(raw?.temperatureReadings)
          ? raw.temperatureReadings
          : [],
      };
    },
    staleTime: 5 * 60 * 1000,
    gcTime: 15 * 60 * 1000,
    refetchOnWindowFocus: false,
    placeholderData: (previousData) => previousData,
    ...options,
  });
};