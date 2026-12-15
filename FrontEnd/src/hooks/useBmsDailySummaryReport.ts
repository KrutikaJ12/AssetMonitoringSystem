import { useCallback, useState } from "react";

export interface BmsSummaryReportParams {
  vehicleNo?: string;
  assetId?: number | string;
  fromDate?: string;
  toDate?: string;
  search?: string;
  pageNumber?: number;
  pageSize?: number;
  sortBy?: "ReportDate" | "AssetID" | "AlarmCount" | "MaxCellTempC";
  sortDirection?: "ASC" | "DESC";
}

export interface BmsSummaryRecord {
  CustomerID?: number | null;
  AssetID?: number | string | null;
  BatteryID?: number | string | null;
  VehicleNo?: string | null;
  LastContact?: string | null;
  ReportDate?: string | null;
  TelemetryCount?: number | null;
  MinCellVoltage?: number | null;
  MinCellVoltageV?: number | null;
  MaxCellVoltage?: number | null;
  MaxCellVoltageV?: number | null;
  AvgCellVoltage?: number | null;
  AvgCellVoltageV?: number | null;
  CellVoltageDeltaV?: number | null;
  MinCellTemperature?: number | null;
  MinCellTempC?: number | null;
  MaxCellTemperature?: number | null;
  MaxCellTempC?: number | null;
  AvgCellTemperature?: number | null;
  AvgCellTempC?: number | null;
  AlarmCount?: number | null;
  HighSeverityAlarmCount?: number | null;
  AlarmCodes?: string | null;
  TotalRows?: number | null;
  [key: string]: unknown;
}

const rawApiBase =
  (import.meta as unknown as { env?: Record<string, string> }).env
    ?.VITE_API_BASE_URL ||
  (import.meta as unknown as { env?: Record<string, string> }).env
    ?.VITE_API_URL ||
  "http://localhost:5000";

const API_BASE_URL = rawApiBase.replace(/\/+$/, "").replace(/\/api$/, "");

function getAuthToken(): string {
  return (
    localStorage.getItem("accessToken") ||
    localStorage.getItem("token") ||
    localStorage.getItem("authToken") ||
    ""
  );
}

export function useBmsDailySummaryReport() {
  const [records, setRecords] = useState<BmsSummaryRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const fetchBmsSummary = useCallback(
    async (params: BmsSummaryReportParams = {}): Promise<BmsSummaryRecord[]> => {
      setLoading(true);
      setError(null);
      try {
        const qs = new URLSearchParams();
        if (params.vehicleNo) qs.set("vehicleNo", params.vehicleNo);
        if (params.assetId != null && String(params.assetId).trim() !== "") {
          qs.set("assetId", String(params.assetId));
        }
        if (params.fromDate) qs.set("fromDate", params.fromDate);
        if (params.toDate) qs.set("toDate", params.toDate);
        if (params.search) qs.set("search", params.search);
        if (params.pageNumber) qs.set("pageNumber", String(params.pageNumber));
        if (params.pageSize) qs.set("pageSize", String(params.pageSize));
        if (params.sortBy) qs.set("sortBy", params.sortBy);
        if (params.sortDirection) qs.set("sortDirection", params.sortDirection);

        const url = `${API_BASE_URL}/api/reports/bms-summary${
          qs.toString() ? `?${qs.toString()}` : ""
        }`;

        const token = getAuthToken();
        const res = await fetch(url, {
          cache: "no-store",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          credentials: "same-origin",
        });

        const json = await res.json();
        if (!res.ok || json.success === false) {
          throw new Error(json.message || "Failed to fetch BMS summary report.");
        }

        const list: BmsSummaryRecord[] = Array.isArray(json.data)
          ? json.data
          : [];
        setRecords(list);
        return list;
      } catch (err: unknown) {
        const message =
          err instanceof Error
            ? err.message
            : "Failed to fetch BMS summary report.";
        setRecords([]);
        setError(message);
        return [];
      } finally {
        setLoading(false);
      }
    },
    []
  );

  return {
    records,
    loading,
    error,
    fetchBmsSummary,
  };
}