import React, { useMemo, useRef, useState } from "react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { useBmsSummaryReport } from "../../hooks/useBmsSummaryReport";
import { useGetAssets } from "../../hooks/useAssets";
import { CalendarIcon } from "lucide-react";

type DailySummaryRow = {
  reportDate?: string | null;
  customerID?: number | null;
  assetID?: number | string | null;
  assetCode?: string | null;
  assetName?: string | null;
  batteryID?: number | null;
  batterySerialNo?: string | null;
  openingSOCPercent?: number | null;
  closingSOCPercent?: number | null;
  minimumSOCPercent?: number | null;
  maximumSOCPercent?: number | null;
  averageSOCPercent?: number | null;
  averageSOHPercent?: number | null;
  minimumPackVoltageV?: number | null;
  maximumPackVoltageV?: number | null;
  averagePackVoltageV?: number | null;
  energyConsumedKWh?: number | null;
  energyChargedKWh?: number | null;
  chargingMinutes?: number | null;
  chargingSessions?: number | null;
  minimumBatteryTemperatureC?: number | null;
  maximumBatteryTemperatureC?: number | null;
  averageBatteryTemperatureC?: number | null;
  maximumCellDeltaV?: number | null;
  minimumCellVoltageV?: number | null;
  maximumCellVoltageV?: number | null;
  cycleCount?: number | null;
  faultCount?: number | null;
  batteryCondition?: string | null;
  firstEventDateTimeUtc?: string | null;
  lastEventDateTimeUtc?: string | null;
};

type DailySummaryKpis = {
  assetDays?: number | null;
  assets?: number | null;
  averageClosingSOCPercent?: number | null;
  averageSOHPercent?: number | null;
  totalEnergyConsumedKWh?: number | null;
  totalEnergyChargedKWh?: number | null;
  totalChargingHours?: number | null;
  totalChargingSessions?: number | null;
  totalFaults?: number | null;
  attentionRequiredRows?: number | null;
};

type DailySummaryResponse = {
  items: DailySummaryRow[];
  kpis: DailySummaryKpis;
  totalRows: number;
  pageNumber?: number;
  pageSize?: number;
};

type AssetOption = {
  AssetID: number | string;
  AssetCode?: string | null;
  AssetName?: string | null;
  RegistrationNo?: string | null;
};

type FilterState = {
  fromDate: string;
  toDate: string;
  assetId: string;
  search: string;
};
type ParameterOption =
  | "Asset ID"
  | "Opening SOC"
  | "Closing SOC"
  | "Minimum SOC"
  | "Maximum SOC"
  | "Average SOC"
  | "Average SOH"
  | "Energy Consumed (kWh)"
  | "Energy Charged (kWh)"
  | "Charging Minutes"
  | "Charging Sessions"
  | "Minimum Temperature (°C)"
  | "Maximum Temperature (°C)"
  | "Average Temperature (°C)"
  | "Maximum Cell Delta (V)"
  | "Fault Count"
  | "Battery Condition";

const PARAMETER_OPTIONS: ParameterOption[] = [
  "Asset ID",
  "Opening SOC",
  "Closing SOC",
  "Minimum SOC",
  "Maximum SOC",
  "Average SOC",
  "Average SOH",
  "Energy Consumed (kWh)",
  "Energy Charged (kWh)",
  "Charging Minutes",
  "Charging Sessions",
  "Minimum Temperature (°C)",
  "Maximum Temperature (°C)",
  "Average Temperature (°C)",
  "Maximum Cell Delta (V)",
  "Fault Count",
  "Battery Condition",
];
const getLocalDate = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const getDateOffset = (days: number) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return getLocalDate(date);
};

const initialFilters: FilterState = {
  fromDate: getDateOffset(-6),
  toDate: getDateOffset(0),
  assetId: "ALL",
  search: "",
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Accepts the supported API envelope variants:
 * - { items, kpis, totalRows }
 * - { success, data: { items, kpis, totalRows } }
 * - a direct array of daily-summary rows
 * The hook itself must still return a defined value (see the hook note below).
 */
function normalizeDailySummaryResponse(
  rawValue: unknown,
): DailySummaryResponse {
  let value: unknown = rawValue;

  for (let depth = 0; depth < 4; depth += 1) {
    if (Array.isArray(value)) {
      return {
        items: value as DailySummaryRow[],
        kpis: {},
        totalRows: value.length,
      };
    }

    if (!isRecord(value)) break;

    if (Array.isArray(value.items)) {
      return {
        items: value.items as DailySummaryRow[],
        kpis: isRecord(value.kpis) ? (value.kpis as DailySummaryKpis) : {},
        totalRows: Number.isFinite(Number(value.totalRows))
          ? Number(value.totalRows)
          : value.items.length,
        pageNumber: Number(value.pageNumber) || 1,
        pageSize: Number(value.pageSize) || value.items.length,
      };
    }

    if (value.data !== undefined && value.data !== null) {
      value = value.data;
      continue;
    }

    break;
  }

  return { items: [], kpis: {}, totalRows: 0 };
}

function normalizeAssetList(rawValue: unknown): AssetOption[] {
  let value: unknown = rawValue;

  if (isRecord(value) && value.assetData !== undefined) {
    value = value.assetData;
  } else if (isRecord(value) && value.data !== undefined) {
    value = value.data;
  }

  if (isRecord(value) && Array.isArray(value.assetData)) {
    value = value.assetData;
  }

  return Array.isArray(value) ? (value as AssetOption[]) : [];
}

function formatNumber(value: number | string | null | undefined, digits = 1) {
  if (value === null || value === undefined || value === "") return "—";
  const numericValue = Number(value);
  if (!Number.isFinite(numericValue)) return "—";
  return numericValue.toLocaleString("en-IN", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

function formatDate(value?: string | null) {
  if (!value) return "—";
  const datePart = String(value).slice(0, 10);
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(datePart);
  if (!match) return String(value);
  return `${match[3]}-${match[2]}-${match[1]}`;
}

function formatUnit(
  value: number | null | undefined,
  unit: string,
  digits = 1,
) {
  return value === null || value === undefined
    ? "—"
    : `${formatNumber(value, digits)} ${unit}`;
}

function getConditionClass(condition?: string | null) {
  const normalized = (condition || "UNKNOWN").toLowerCase().replace(/_/g, "-");
  if (normalized === "healthy")
    return "bg-[#ecfdf3] text-[#067647] ring-[#d1fadf] dark:bg-emerald-950/40 dark:text-emerald-300 dark:ring-emerald-900";
  if (normalized === "low-soc")
    return "bg-[#fff6ed] text-[#b54708] ring-[#fedf89] dark:bg-orange-950/40 dark:text-orange-300 dark:ring-orange-900";
  if (normalized === "monitor" || normalized === "imbalance")
    return "bg-[#fffaeb] text-[#b54708] ring-[#fedf89] dark:bg-amber-950/40 dark:text-amber-300 dark:ring-amber-900";
  if (normalized === "fault")
    return "bg-[#fef3f2] text-[#b42318] ring-[#fecdca] dark:bg-red-950/40 dark:text-red-300 dark:ring-red-900";
  return "bg-[#f2f4f7] text-[#475467] ring-[#eaecf0] dark:bg-gray-800 dark:text-slate-300 dark:ring-gray-700";
}

function conditionLabel(condition?: string | null) {
  const labels: Record<string, string> = {
    HEALTHY: "Healthy",
    LOW_SOC: "Low SOC",
    MONITOR: "Monitor",
    IMBALANCE: "Cell imbalance",
    FAULT: "Fault",
  };
  if (!condition) return "Unknown";
  return labels[condition.toUpperCase()] || condition.replace(/_/g, " ");
}

function KpiCard({
  label,
  value,
  suffix,
  hint,
}: {
  label: string;
  value: string | number;
  suffix?: string;
  hint?: string;
}) {
  return (
    <div className="min-w-0 rounded-[14px] border border-[#e6e9ee] bg-white p-4 shadow-none dark:border-gray-800 dark:bg-gray-900">
      <p className="text-xs font-bold text-[#667085] dark:text-slate-400">
        {label}
      </p>
      <div className="mt-[7px] flex items-baseline gap-1 text-2xl font-extrabold tracking-[-0.02em] text-[#182230] dark:text-white">
        <span>{value}</span>
        {suffix && (
          <span className="text-[13px] font-semibold text-[#475467] dark:text-slate-400">
            {suffix}
          </span>
        )}
      </div>
      {hint && (
        <p className="mt-1 text-[11px] text-[#98a2b3] dark:text-slate-500">
          {hint}
        </p>
      )}
    </div>
  );
}

function SortButton({
  field,
  label,
  sortBy,
  sortDirection,
  onSort,
}: {
  field: string;
  label: string;
  sortBy: string;
  sortDirection: "ASC" | "DESC";
  onSort: (field: string) => void;
}) {
  const active = sortBy === field;
  return (
    <button
      type="button"
      onClick={() => onSort(field)}
      className="inline-flex items-center gap-1.5 whitespace-nowrap font-semibold text-[#475467] hover:text-[#182230] dark:text-slate-300 dark:hover:text-white"
    >
      {label}
      <span className="text-[#98a2b3]">
        {active ? (sortDirection === "ASC" ? "↑" : "↓") : "↕"}
      </span>
    </button>
  );
}

function escapeCsvCell(value: unknown) {
  return `"${String(value ?? "—").replace(/"/g, '""')}"`;
}

export default function BmsSummaryReport() {
  const [filters, setFilters] = useState<FilterState>(initialFilters);
  const [appliedFilters, setAppliedFilters] = useState<FilterState | null>(
    null,
  );
  const [pageNumber, setPageNumber] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [sortBy, setSortBy] = useState("ReportDate");
  const [sortDirection, setSortDirection] = useState<"ASC" | "DESC">("DESC");
  const [tableSearch, setTableSearch] = useState("");

  const {
    data: assetsResponse,
    isLoading: assetsLoading,
    error: assetsError,
  } = useGetAssets();
  const assetOptions = useMemo(
    () => normalizeAssetList(assetsResponse),
    [assetsResponse],
  );
  const vehicleOptions = useMemo(
    () =>
      assetOptions.map((asset) => ({
        value: String(asset.AssetID),
        label:
          asset.RegistrationNo ||
          asset.AssetCode ||
          asset.AssetName ||
          String(asset.AssetID),
      })),
    [assetOptions],
  );

  const reportParams = useMemo(
    () => ({
      fromDate: appliedFilters?.fromDate || filters.fromDate,
      toDate: appliedFilters?.toDate || filters.toDate,
      assetId:
        appliedFilters?.assetId && appliedFilters.assetId !== "ALL"
          ? appliedFilters.assetId
          : undefined,
      search: appliedFilters?.search || undefined,
      pageNumber,
      pageSize,
      sortBy,
      sortDirection,
    }),
    [
      appliedFilters,
      filters.fromDate,
      filters.toDate,
      pageNumber,
      pageSize,
      sortBy,
      sortDirection,
    ],
  );
  const initialParams: ParameterOption[] = [
    "Closing SOC",
    "Average SOH",
    "Energy Consumed (kWh)",
    "Energy Charged (kWh)",
    "Fault Count",
  ];

  const [selectedParameters, setSelectedParameters] =
    useState<ParameterOption[]>(initialParams);
  const [activeParameters, setActiveParameters] =
    useState<ParameterOption[]>(initialParams);
  const isAllParamsSelected =
    selectedParameters.length === PARAMETER_OPTIONS.length;
  const hasGenerated = appliedFilters !== null;
  const {
    data,
    isFetching: loading,
    error,
  } = useBmsSummaryReport(
    {
      fromDate: appliedFilters?.fromDate,
      toDate: appliedFilters?.toDate,
      assetId:
        appliedFilters?.assetId && appliedFilters.assetId !== "ALL"
          ? appliedFilters.assetId
          : undefined,
      pageNumber: 1,
      pageSize: 200,
      sortBy: "ReportDate",
      sortDirection: "DESC",
    },
    hasGenerated,
  );

  const normalizedResponse = useMemo(
    () => normalizeDailySummaryResponse(data as unknown),
    [data],
  );

  const rows = normalizedResponse.items;
  const kpis = normalizedResponse.kpis;
  const totalRows = normalizedResponse.totalRows;
  const totalPages = Math.max(1, Math.ceil(totalRows / pageSize));
  const fromDateRef = useRef<HTMLInputElement | null>(null);
  const toDateRef = useRef<HTMLInputElement | null>(null);
  const dropdownRef = useRef<HTMLDivElement | null>(null);
  const [paramDropdownOpen, setParamDropdownOpen] = useState(false);
  console.log(paramDropdownOpen,"param")
  const toggleParameter = (param: ParameterOption) => {
    setSelectedParameters((prev) =>
      prev.includes(param)
        ? prev.filter((item) => item !== param)
        : [...prev, param],
    );
  };
  const toggleAllParameters = () => {
    setSelectedParameters(isAllParamsSelected ? [] : [...PARAMETER_OPTIONS]);
  };
  const openDatePicker = (inputEl: HTMLInputElement | null) => {
    if (!inputEl) return;
    inputEl.focus();
    if (typeof inputEl.showPicker === "function") {
      inputEl.showPicker();
    }
  };
  const applyFilters = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!filters.fromDate || !filters.toDate) return;
    if (filters.fromDate > filters.toDate) {
      window.alert("Start date cannot be later than end date.");
      return;
    }
    setPageNumber(1);
    setAppliedFilters({ ...filters, search: filters.search.trim() });
  };

  const handleSort = (field: string) => {
    setPageNumber(1);
    if (sortBy === field) {
      setSortDirection((current) => (current === "ASC" ? "DESC" : "ASC"));
    } else {
      setSortBy(field);
      setSortDirection("DESC");
    }
  };

  const visibleRows = useMemo(() => {
    const search = tableSearch.trim().toLowerCase();
    if (!search) return rows;

    return rows.filter((row) =>
      [
        row.reportDate,
        row.assetCode,
        row.assetName,
        row.assetID,
        row.batterySerialNo,
        row.batteryID,
        row.batteryCondition,
      ].some((value) =>
        String(value ?? "")
          .toLowerCase()
          .includes(search),
      ),
    );
  }, [rows, tableSearch]);

  const exportRows = useMemo(
    () =>
      visibleRows.map((row) => [
        formatDate(row.reportDate),
        row.assetCode || row.assetName || row.assetID || "—",
        row.batterySerialNo || row.batteryID || "—",
        formatUnit(row.openingSOCPercent, "%"),
        formatUnit(row.closingSOCPercent, "%"),
        formatUnit(row.averageSOHPercent, "%"),
        formatUnit(row.energyConsumedKWh, "kWh", 2),
        formatUnit(row.energyChargedKWh, "kWh", 2),
        row.chargingMinutes == null
          ? "—"
          : `${formatNumber(row.chargingMinutes, 0)} min`,
        row.chargingSessions ?? "—",
        formatUnit(row.maximumBatteryTemperatureC, "°C"),
        formatUnit(row.maximumCellDeltaV, "V", 3),
        row.faultCount ?? "—",
        conditionLabel(row.batteryCondition),
      ]),
    [visibleRows],
  );

  const exportHeaders = [
    "Report Date",
    "Asset",
    "Battery Serial No.",
    "Opening SOC",
    "Closing SOC",
    "Average SOH",
    "Energy Consumed",
    "Energy Charged",
    "Charging Time",
    "Charging Sessions",
    "Max Temperature",
    "Maximum Cell Delta",
    "Fault Count",
    "Battery Condition",
  ];

  const handleExportCsv = () => {
    if (visibleRows.length === 0) return;
    const csv = [
      exportHeaders.map(escapeCsvCell).join(","),
      ...exportRows.map((row) => row.map(escapeCsvCell).join(",")),
    ].join("\r\n");
    const blob = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `bms-daily-summary-${appliedFilters?.assetId || "all-vehicles"}.csv`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  };

  const handleExportPdf = () => {
    if (visibleRows.length === 0) return;
    const doc = new jsPDF({
      orientation: "landscape",
      unit: "mm",
      format: "a4",
    });
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);
    doc.text("DAILY EV BATTERY SUMMARY", pageWidth / 2, 14, {
      align: "center",
    });
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.text(
      `From: ${appliedFilters?.fromDate || "—"}    To: ${appliedFilters?.toDate || "—"}`,
      10,
      22,
    );
    doc.text(
      `Asset: ${appliedFilters?.assetId && appliedFilters.assetId !== "ALL" ? appliedFilters.assetId : "All vehicles"}`,
      10,
      28,
    );

    autoTable(doc, {
      head: [exportHeaders],
      body: exportRows.map((row) => row.map((value) => String(value))),
      startY: 34,
      theme: "grid",
      styles: {
        font: "helvetica",
        fontSize: 6,
        cellPadding: 1.7,
        overflow: "linebreak",
      },
      headStyles: {
        fillColor: [24, 34, 48],
        textColor: 255,
        fontStyle: "bold",
      },
      alternateRowStyles: { fillColor: [247, 248, 250] },
      margin: { left: 7, right: 7, bottom: 14 },
      didDrawPage: (data) => {
        doc.setFontSize(8);
        doc.setTextColor(100);
        doc.text("BMS Daily Summary Report", 8, pageHeight - 6);
        doc.text(`Page ${data.pageNumber}`, pageWidth - 8, pageHeight - 6, {
          align: "right",
        });
      },
    });

    doc.save(
      `BMS-Daily-Summary-${appliedFilters?.assetId || "All-Vehicles"}.pdf`,
    );
  };

  const kpiAverageSoc =
    kpis.averageClosingSOCPercent == null
      ? "—"
      : formatNumber(kpis.averageClosingSOCPercent);
  const kpiAverageSoh =
    kpis.averageSOHPercent == null ? "—" : formatNumber(kpis.averageSOHPercent);

  return (
    <section className="flex min-h-full w-full min-w-0 flex-1 flex-col gap-4 bg-[#f5f6f8] p-3 font-sans text-[#182230] dark:bg-gray-950 dark:text-slate-100 sm:p-4 lg:p-6">
      {/* Page heading */}
      <header className="shrink-0">
        <h1 className="text-lg font-bold tracking-tight text-[#182230] dark:text-white sm:text-xl">
          BMS Daily Summary Report
        </h1>
      </header>

      {/* Compact filter bar – follows the BMS Cell Report layout */}
      <form
        onSubmit={applyFilters}
        className="grid w-full min-w-0 grid-cols-1 items-end gap-3 rounded-2xl border border-[#e6e9ee] bg-white p-3 shadow-[0_2px_10px_rgba(16,24,40,0.04)] dark:border-gray-800 dark:bg-gray-900 sm:grid-cols-2 xl:grid-cols-[minmax(190px,1.25fr)_minmax(155px,1fr)_minmax(155px,1fr)_auto]"
      >
        <label className="grid min-w-0 gap-1.5 text-xs font-bold text-[#344054] dark:text-slate-300">
          <span>Select Vehicle</span>
          <select
            value={filters.assetId}
            onChange={(event) =>
              setFilters((current) => ({
                ...current,
                assetId: event.target.value,
              }))
            }
            disabled={assetsLoading}
            className="h-10 w-full min-w-0 rounded-lg border border-[#d0d5dd] bg-white px-3 text-sm font-normal text-[#182230] outline-none transition focus:border-[#ff6b6b] focus:ring-2 focus:ring-rose-100 disabled:cursor-wait disabled:opacity-60 dark:border-gray-700 dark:bg-gray-800 dark:text-white dark:focus:ring-rose-950"
          >
            <option value="ALL">All Vehicles</option>
            {vehicleOptions.map((vehicle) => (
              <option key={vehicle.value} value={vehicle.value}>
                {vehicle.label}
              </option>
            ))}
          </select>
          {assetsError && (
            <span className="text-[11px] font-normal text-red-600">
              Unable to load vehicles.
            </span>
          )}
        </label>

        <div className="min-w-0">
          <label className="mb-1 block truncate text-xs font-semibold text-slate-800 dark:text-slate-200">
            Start Date<span className="text-red-500">*</span>
          </label>

          <div className="flex h-10 w-full min-w-0 items-center justify-between gap-1.5 rounded-lg border border-[#d0d5dd] bg-white px-2.5 focus-within:border-[#ff6b6b] dark:border-gray-700 dark:bg-gray-800">
            <input
              ref={fromDateRef}
              type="date"
              value={filters.fromDate}
              max={filters.toDate}
              onChange={(event) =>
                setFilters((current) => ({
                  ...current,
                  fromDate: event.target.value,
                }))
              }
              className="w-full min-w-0 bg-transparent text-sm text-[#182230] outline-none dark:text-white"
              required
            />

            <button
              type="button"
              onClick={() => openDatePicker(fromDateRef.current)}
              aria-label="Open Start Date Calendar"
              className="shrink-0 p-1 text-slate-500 hover:text-[#ff6b6b] dark:text-slate-400"
            >
              <CalendarIcon />
            </button>
          </div>
        </div>

        <div className="min-w-0">
          <label className="mb-1 block truncate text-xs font-semibold text-slate-800 dark:text-slate-200">
            To Date<span className="text-red-500">*</span>
          </label>

          <div className="flex h-10 w-full min-w-0 items-center justify-between gap-1.5 rounded-lg border border-[#d0d5dd] bg-white px-2.5 focus-within:border-[#ff6b6b] dark:border-gray-700 dark:bg-gray-800">
            <input
              ref={toDateRef}
              type="date"
              value={filters.toDate}
              min={filters.fromDate}
              onChange={(event) =>
                setFilters((current) => ({
                  ...current,
                  toDate: event.target.value,
                }))
              }
              className="w-full min-w-0 bg-transparent text-sm text-[#182230] outline-none dark:text-white"
              required
            />

            <button
              type="button"
              onClick={() => openDatePicker(toDateRef.current)}
              aria-label="Open To Date Calendar"
              className="shrink-0 p-1 text-slate-500 hover:text-[#ff6b6b] dark:text-slate-400"
            >
              <CalendarIcon />
            </button>
          </div>
        </div>

        <div
          ref={dropdownRef}
          className="relative w-full sm:w-44 md:w-52 min-w-0 max-w-full"
        >
          <label className="block truncate text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">
            Select Parameter<span className="text-red-500">*</span>
          </label>
          <button
            type="button"
            onClick={() => {
             
              setParamDropdownOpen((prev) => !prev);
            }}
            className="flex h-9 w-full min-w-0 items-center justify-between rounded-lg border border-slate-300 bg-white px-2.5 text-left text-xs sm:text-sm text-slate-800 outline-none focus:border-rose-400 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
          >
            <span className="truncate pr-1.5">
              {selectedParameters.length > 0
                ? selectedParameters.join(", ")
                : "Select Parameter"}
            </span>
            <span className="shrink-0 text-slate-500">▾</span>
          </button>

          {paramDropdownOpen && (
            <div className="absolute left-0 z-30 mt-1.5 max-h-60 w-64 overflow-y-auto rounded-xl border border-slate-200 bg-white p-2 shadow-lg dark:border-gray-700 dark:bg-gray-800">
              <label className="mb-1 flex cursor-pointer items-center gap-2 border-b border-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-gray-700 dark:text-slate-200 dark:hover:bg-gray-700">
                <input
                  type="checkbox"
                  checked={isAllParamsSelected}
                  onChange={toggleAllParameters}
                  className="rounded border-slate-300"
                />
                <span>Select All</span>
              </label>

              {PARAMETER_OPTIONS.map((param) => {
                const checked = selectedParameters.includes(param);
                return (
                  <label
                    key={param}
                    className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs hover:bg-slate-100 dark:hover:bg-gray-700"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleParameter(param)}
                      className="rounded border-slate-300"
                    />
                    <span className="truncate">{param}</span>
                  </label>
                );
              })}
            </div>
          )}
        </div>
        <button
          type="submit"
          disabled={loading}
          className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#ff6b6b] px-6 text-sm font-bold text-white shadow-sm transition hover:bg-[#f25c5c] active:scale-[0.99] disabled:cursor-wait disabled:opacity-60 sm:col-span-2 xl:col-span-1 xl:w-auto"
        >
          <svg
            className="h-4 w-4"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <polygon points="5 3 19 12 5 21 5 3" />
          </svg>
          {loading && hasGenerated ? "Loading…" : "Generate"}
        </button>
      </form>

      {/* KPI cards – one horizontal row on desktop, responsive on smaller screens */}
      {/* <div className="grid min-w-0 grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-7">
        <KpiCard
          label="Assets"
          value={kpis.assets ?? 0}
          hint={`${kpis.assetDays ?? 0} asset-days`}
        />
        <KpiCard label="Avg closing SOC" value={kpiAverageSoc} suffix="%" />
        <KpiCard label="Avg SOH" value={kpiAverageSoh} suffix="%" />
        <KpiCard
          label="Energy consumed"
          value={formatNumber(kpis.totalEnergyConsumedKWh, 2)}
          suffix="kWh"
        />
        <KpiCard
          label="Energy charged"
          value={formatNumber(kpis.totalEnergyChargedKWh, 2)}
          suffix="kWh"
        />
        <KpiCard
          label="Charging time"
          value={formatNumber(kpis.totalChargingHours, 1)}
          suffix="h"
          hint={`${kpis.totalChargingSessions ?? 0} sessions`}
        />
        <KpiCard
          label="BMS faults"
          value={kpis.totalFaults ?? 0}
          hint={`${kpis.attentionRequiredRows ?? 0} rows need attention`}
        />
      </div> */}

      {/* Report card */}
      <div className="flex min-h-[360px] w-full min-w-0 flex-1 flex-col overflow-hidden rounded-2xl border border-[#e6e9ee] bg-white shadow-[0_2px_10px_rgba(16,24,40,0.04)] dark:border-gray-800 dark:bg-gray-900">
        {/* Toolbar */}
        <div className="flex shrink-0 flex-col gap-3 border-b border-[#e6e9ee] p-3 dark:border-gray-800 sm:flex-row sm:items-center sm:justify-between sm:p-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportPdf}
              disabled={visibleRows.length === 0}
              className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#ff6b6b] px-3.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#f25c5c] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <svg
                className="h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
                <path d="M12 11v6m-2.5-2.5L12 17l2.5-2.5" />
              </svg>
              Export PDF
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={visibleRows.length === 0}
              className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#ff6b6b] px-3.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#f25c5c] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <svg
                className="h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
                <path d="M8 13h8M8 17h8" />
              </svg>
              Export CSV
            </button>
            <span className="ml-1 text-xs text-[#667085] dark:text-slate-400">
              <strong className="font-bold text-[#182230] dark:text-white">
                {totalRows}
              </strong>{" "}
              daily records
            </span>
          </div>

          <div className="relative w-full sm:w-64 sm:shrink-0">
            <svg
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#98a2b3]"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.35-4.35" />
            </svg>
            <input
              type="search"
              value={tableSearch}
              onChange={(event) => setTableSearch(event.target.value)}
              placeholder="Search Report"
              className="h-9 w-full rounded-lg border border-[#d0d5dd] bg-white pl-9 pr-3 text-sm text-[#182230] outline-none transition placeholder:text-[#98a2b3] focus:border-[#ff6b6b] focus:ring-2 focus:ring-rose-100 dark:border-gray-700 dark:bg-gray-800 dark:text-white dark:focus:ring-rose-950"
            />
          </div>
        </div>

        {error && hasGenerated && (
          <div className="mx-4 mt-3 rounded-lg border border-[#fecdca] bg-[#fef3f2] px-3 py-2.5 text-sm text-[#b42318] dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
            {error instanceof Error
              ? error.message
              : "Failed to load the daily battery summary."}
          </div>
        )}

        {/* Wide scrollable report table */}
        <div className="min-h-[220px] flex-1 overflow-auto">
          <table className="w-full min-w-[1500px] border-collapse text-left text-[13px]">
            <thead className="sticky top-0 z-10 bg-[#f0f3f8] text-xs font-bold text-[#344054] dark:bg-gray-800 dark:text-slate-200">
              <tr>
                {[
                  "S. No.",
                  "Report Date",
                  "Vehicle",
                  "Battery",
                  "Opening SOC",
                  "Closing SOC",
                  "Average SOH",
                  "Energy Consumed (kWh)",
                  "Energy Charged (kWh)",
                  "Charging",
                  "Max Temperature",
                  "Cell Δ (V)",
                  "Fault Count",
                  "Condition",
                ].map((heading) => (
                  <th
                    key={heading}
                    className="whitespace-nowrap border-b border-[#e6e9ee] px-3 py-3 text-left dark:border-gray-700"
                  >
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eef1f4] dark:divide-gray-800">
              {loading && hasGenerated ? (
                Array.from({ length: 6 }).map((_, index) => (
                  <tr key={index}>
                    <td colSpan={14} className="px-4 py-3">
                      <div className="h-7 animate-pulse rounded-md bg-slate-100 dark:bg-gray-800" />
                    </td>
                  </tr>
                ))
              ) : !hasGenerated ? (
                <tr>
                  <td
                    colSpan={14}
                    className="px-4 py-14 text-center text-sm text-[#667085] dark:text-slate-400"
                  >
                    Select a vehicle and date range, then click Generate to view
                    daily battery data.
                  </td>
                </tr>
              ) : visibleRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={14}
                    className="px-4 py-14 text-center text-sm text-[#667085] dark:text-slate-400"
                  >
                    {tableSearch
                      ? "No matching records found."
                      : "No EV battery data found for the selected filters."}
                  </td>
                </tr>
              ) : (
                visibleRows.map((row, index) => (
                  <tr
                    key={`${row.assetID ?? "asset"}-${row.reportDate ?? index}`}
                    className="transition-colors hover:bg-[#fafbfc] dark:hover:bg-gray-800/50"
                  >
                    <td className="whitespace-nowrap px-3 py-3 text-[#667085]">
                      {(pageNumber - 1) * pageSize + index + 1}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 font-medium text-[#182230] dark:text-slate-200">
                      {formatDate(row.reportDate)}
                    </td>
                    <td className="px-3 py-3">
                      <div className="grid gap-0.5">
                        <strong className="whitespace-nowrap text-[#182230] dark:text-white">
                          {row.assetCode || `#${row.assetID ?? "—"}`}
                        </strong>
                        <span className="whitespace-nowrap text-[11px] text-[#667085]">
                          {row.assetName || ""}
                        </span>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-[#475467] dark:text-slate-300">
                      {row.batterySerialNo ||
                        (row.batteryID ? `#${row.batteryID}` : "—")}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3">
                      {formatUnit(row.openingSOCPercent, "%")}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3">
                      <span className="inline-flex min-w-[54px] justify-center rounded-full bg-[#ecfdf3] px-2 py-1 font-extrabold text-[#067647] dark:bg-emerald-950/40 dark:text-emerald-300">
                        {formatUnit(row.closingSOCPercent, "%")}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3">
                      {formatUnit(row.averageSOHPercent, "%")}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3">
                      {formatUnit(row.energyConsumedKWh, "kWh", 2)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3">
                      {formatUnit(row.energyChargedKWh, "kWh", 2)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3">
                      <div>
                        {row.chargingMinutes == null
                          ? "—"
                          : `${formatNumber(row.chargingMinutes, 0)} min`}
                      </div>
                      <small className="text-[#667085]">
                        {row.chargingSessions ?? 0} sessions
                      </small>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3">
                      {formatUnit(row.maximumBatteryTemperatureC, "°C")}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3">
                      {formatUnit(row.maximumCellDeltaV, "V", 3)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3">
                      <span
                        className={
                          row.faultCount
                            ? "font-extrabold text-[#b42318]"
                            : "text-[#475467] dark:text-slate-300"
                        }
                      >
                        {row.faultCount ?? 0}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3">
                      <span
                        className={`inline-flex rounded-full px-2 py-1 text-[11px] font-extrabold ring-1 ring-inset ${getConditionClass(row.batteryCondition)}`}
                      >
                        {conditionLabel(row.batteryCondition)}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Footer / pagination */}
        <footer className="flex shrink-0 flex-col gap-3 border-t border-[#e6e9ee] px-4 py-3 dark:border-gray-800 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-[#667085] dark:text-slate-400">
            Showing {visibleRows.length ? (pageNumber - 1) * pageSize + 1 : 0}–
            {Math.min(pageNumber * pageSize, totalRows)} of {totalRows} entries
          </p>
          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              disabled={!hasGenerated || pageNumber <= 1 || loading}
              onClick={() =>
                setPageNumber((current) => Math.max(1, current - 1))
              }
              className="min-h-[34px] rounded-lg border border-[#d0d5dd] bg-white px-3 text-xs font-semibold text-[#344054] transition hover:bg-[#f7f8fa] disabled:cursor-not-allowed disabled:opacity-40 dark:border-gray-700 dark:bg-gray-800 dark:text-slate-200 dark:hover:bg-gray-700"
            >
              Previous
            </button>
            <span className="whitespace-nowrap text-xs text-[#667085] dark:text-slate-400">
              Page{" "}
              <strong className="text-[#182230] dark:text-white">
                {pageNumber}
              </strong>{" "}
              of{" "}
              <strong className="text-[#182230] dark:text-white">
                {totalPages}
              </strong>
            </span>
            <button
              type="button"
              disabled={!hasGenerated || pageNumber >= totalPages || loading}
              onClick={() =>
                setPageNumber((current) => Math.min(totalPages, current + 1))
              }
              className="min-h-[34px] rounded-lg border border-[#d0d5dd] bg-white px-3 text-xs font-semibold text-[#344054] transition hover:bg-[#f7f8fa] disabled:cursor-not-allowed disabled:opacity-40 dark:border-gray-700 dark:bg-gray-800 dark:text-slate-200 dark:hover:bg-gray-700"
            >
              Next
            </button>
          </div>
        </footer>
      </div>

      {!hasGenerated && (
        <p className="text-center text-xs text-[#98a2b3] dark:text-slate-500">
          Report data is loaded after you click Generate.
        </p>
      )}
    </section>
  );
}
