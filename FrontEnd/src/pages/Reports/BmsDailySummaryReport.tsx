import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import {
  useBmsSummaryReport as useBmsDailySummaryReport,
} from "../../hooks/useBmsSummaryReport";

import type {
  BmsSummaryRecord as BmsDailySummaryRecord,
} from "../../hooks/useBmsSummaryReport";
import { useGetAssets } from "../../hooks/useAssets";

type ActiveTimePicker = "from" | "to" | null;

interface BmsReportRow {
  sNo: number;
  assetId: string | number;
  vehicleNo: string;
  dateTime: string;
  openingSOC: string | number;
  closingSOC: string | number;
  minimumSOC: string | number;
  maximumSOC: string | number;
  averageSOC: string | number;
  averageSOH: string | number;
  energyConsumed: string | number;
  energyCharged: string | number;
  chargingMinutes: string | number;
  chargingSessions: string | number;
  minimumTemperature: string | number;
  maximumTemperature: string | number;
  averageTemperature: string | number;
  maximumCellDelta: string | number;
  faultCount: string | number;
  batteryCondition: string;
}


interface AssetOptionData {
  AssetID: number | string;
  RegistrationNo?: string | null;
  AssetCode?: string | null;
  AssetName?: string | null;
}

interface VehicleOption {
  value: string;
  label: string;
}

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

const DEFAULT_DATE = "2026-12-11";

const TIME_SLOTS: string[] = Array.from({ length: 48 }, (_, idx) => {
  const totalMinutes = idx * 30;
  const hh = String(Math.floor(totalMinutes / 60)).padStart(2, "0");
  const mm = String(totalMinutes % 60).padStart(2, "0");
  return `${hh}:${mm}`;
});

function formatDateTimeCombined(
  raw?: string | null,
  fallbackRange?: string,
): string {
  if (!raw) return fallbackRange ? `- (${fallbackRange})` : "-";

  const str = String(raw);
  const d = new Date(str);
  if (Number.isNaN(d.getTime())) {
    return fallbackRange ? `${str} (${fallbackRange})` : str;
  }

  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  const datePart = `${dd}-${mm}-${yyyy}`;

  const hasTimePart = str.includes("T") || /\d{2}:\d{2}(:\d{2})?/.test(str);
  if (hasTimePart) {
    const hh = String(d.getHours()).padStart(2, "0");
    const min = String(d.getMinutes()).padStart(2, "0");
    const ss = String(d.getSeconds()).padStart(2, "0");
    if (hh !== "00" || min !== "00" || ss !== "00") {
      return `${datePart} ${hh}:${min}:${ss}`;
    }
  }

  return fallbackRange ? `${datePart} (${fallbackRange})` : datePart;
}

function strOrDash(val?: string | number | null): string {
  if (val === null || val === undefined || String(val).trim() === "") {
    return "-";
  }
  return String(val);
}

function numOrDash(val?: number | string | null): string | number {
  if (val === null || val === undefined || String(val).trim() === "") {
    return "-";
  }
  const n = Number(val);
  return Number.isNaN(n) ? String(val) : n;
}

function mapApiSummaryToRows(records: BmsDailySummaryRecord[]): BmsReportRow[] {
  return records.map((rec, idx) => ({
    sNo: idx + 1,
    assetId: strOrDash(rec.assetID),
    vehicleNo: strOrDash(rec.assetCode || rec.assetName || rec.assetID),
    dateTime: formatDateTimeCombined(rec.reportDate),
    openingSOC: numOrDash(rec.openingSOCPercent),
    closingSOC: numOrDash(rec.closingSOCPercent),
    minimumSOC: numOrDash(rec.minimumSOCPercent),
    maximumSOC: numOrDash(rec.maximumSOCPercent),
    averageSOC: numOrDash(rec.averageSOCPercent),
    averageSOH: numOrDash(rec.averageSOHPercent),
    energyConsumed: numOrDash(rec.energyConsumedKWh),
    energyCharged: numOrDash(rec.energyChargedKWh),
    chargingMinutes: numOrDash(rec.chargingMinutes),
    chargingSessions: numOrDash(rec.chargingSessions),
    minimumTemperature: numOrDash(rec.minimumBatteryTemperatureC),
    maximumTemperature: numOrDash(rec.maximumBatteryTemperatureC),
    averageTemperature: numOrDash(rec.averageBatteryTemperatureC),
    maximumCellDelta: numOrDash(rec.maximumCellDeltaV),
    faultCount: numOrDash(rec.faultCount),
    batteryCondition: strOrDash(rec.batteryCondition),
  }));
}

const PARAMETER_ACCESSORS: Record<
  ParameterOption,
  (row: BmsReportRow) => string | number
> = {
  "Asset ID": (r) => r.assetId,
  "Opening SOC": (r) => r.openingSOC,
  "Closing SOC": (r) => r.closingSOC,
  "Minimum SOC": (r) => r.minimumSOC,
  "Maximum SOC": (r) => r.maximumSOC,
  "Average SOC": (r) => r.averageSOC,
  "Average SOH": (r) => r.averageSOH,
  "Energy Consumed (kWh)": (r) => r.energyConsumed,
  "Energy Charged (kWh)": (r) => r.energyCharged,
  "Charging Minutes": (r) => r.chargingMinutes,
  "Charging Sessions": (r) => r.chargingSessions,
  "Minimum Temperature (°C)": (r) => r.minimumTemperature,
  "Maximum Temperature (°C)": (r) => r.maximumTemperature,
  "Average Temperature (°C)": (r) => r.averageTemperature,
  "Maximum Cell Delta (V)": (r) => r.maximumCellDelta,
  "Fault Count": (r) => r.faultCount,
  "Battery Condition": (r) => r.batteryCondition,
};

const escapeCsvCell = (val: string | number): string =>
  `"${String(val).replace(/"/g, '""')}"`;


function CalendarIcon() {
  return (
    <svg
      className="h-3.5 w-3.5 shrink-0 text-slate-500 dark:text-slate-400"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
    >
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <line x1="16" y1="2" x2="16" y2="6" />
      <line x1="8" y1="2" x2="8" y2="6" />
      <line x1="3" y1="10" x2="21" y2="10" />
    </svg>
  );
}

function ClockIcon() {
  return (
    <svg
      className="h-4 w-4 shrink-0 text-slate-600 dark:text-slate-300"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
    >
      <circle cx="12" cy="12" r="9" />
      <polyline points="12 7 12 12 15 15" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg
      className="h-4 w-4 shrink-0 text-slate-800 dark:text-slate-100"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

function GenerateIcon() {
  return (
    <svg
      className="h-4 w-4 shrink-0"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polygon points="5 3 19 12 5 21 5 3" />
    </svg>
  );
}

function PdfIcon() {
  return (
    <svg
      className="h-4 w-4 shrink-0"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
      <path d="M12 11v6" />
      <path d="m9.5 14.5 2.5 2.5 2.5-2.5" />
    </svg>
  );
}

function CsvIcon() {
  return (
    <svg
      className="h-4 w-4 shrink-0"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="8" y1="13" x2="16" y2="13" />
      <line x1="8" y1="17" x2="16" y2="17" />
    </svg>
  );
}

function SearchIcon() {
  return (
    <svg
      className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="11" cy="11" r="8" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  );
}

export default function BmsDailySummaryReport() {
  const [hasGenerated, setHasGenerated] = useState(false);
  const [appliedTimeRange, setAppliedTimeRange] = useState("00:00 - 23:30");

  // const [vehicleOptions, setVehicleOptions] = useState<string[]>([]);

  const [selectedVehicle, setSelectedVehicle] = useState("");
  const [startDate, setStartDate] = useState(DEFAULT_DATE);
  const [fromTime, setFromTime] = useState("00:00");
  const [endDate, setEndDate] = useState(DEFAULT_DATE);
  const [toTime, setToTime] = useState("23:30");
  const [appliedFromDate, setAppliedFromDate] = useState(DEFAULT_DATE);
  const [appliedToDate, setAppliedToDate] = useState(DEFAULT_DATE);
  const [appliedAssetId, setAppliedAssetId] = useState("");
 const { data: assetsData, isLoading: assetsLoading } = useGetAssets();

const assetList: AssetOptionData[] = (
  assetsData?.assetData ?? []
) as AssetOptionData[];

const vehicleOptions: VehicleOption[] = assetList.map(
  (asset: AssetOptionData): VehicleOption => ({
    value: String(asset.AssetID),
    label:
      asset.RegistrationNo ||
      asset.AssetCode ||
      asset.AssetName ||
      String(asset.AssetID),
  }),
);
  // vehicleOptions = (assetsData ?? []).map((asset) => ({
  //   value: asset.AssetID,
  //   label: asset.RegistrationNo || asset.AssetCode || asset.AssetName,
  // }));
  console.log("Assets API Response:", assetsData);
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

  const [activeTimePicker, setActiveTimePicker] =
    useState<ActiveTimePicker>(null);
  const [paramDropdownOpen, setParamDropdownOpen] = useState(false);

  const fromTimeRef = useRef<HTMLDivElement | null>(null);
  const toTimeRef = useRef<HTMLDivElement | null>(null);
  const dropdownRef = useRef<HTMLDivElement | null>(null);
  const tableWrapperRef = useRef<HTMLDivElement | null>(null);
  const fromDateRef = useRef<HTMLInputElement | null>(null);
  const toDateRef = useRef<HTMLInputElement | null>(null);

  const [searchQuery, setSearchQuery] = useState("");

  const {
    data,
    isFetching: loading,
    error,
  } = useBmsDailySummaryReport(
    {
      fromDate: appliedFromDate,
      toDate: appliedToDate,
      assetId:
        appliedAssetId && appliedAssetId !== "ALL" ? appliedAssetId : undefined,
      pageNumber: 1,
      pageSize: 200,
      sortBy: "ReportDate",
      sortDirection: "DESC",
    },
    hasGenerated,
  );

  const records = data?.items ?? [];

  // useEffect(() => {
  //   const fromApi = Array.from(
  //     new Set(
  //       records
  //         .map((rec) => rec.assetID)
  //         .filter((assetId): assetId is number => assetId !== null)
  //         .map(String),
  //     ),
  //   );
  //   if (fromApi.length > 0) setVehicleOptions(fromApi);
  // }, [records]);

  const rows = useMemo(() => {
    if (!hasGenerated) return [];
    return mapApiSummaryToRows(records);
  }, [hasGenerated, records, appliedTimeRange]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (dropdownRef.current && !dropdownRef.current.contains(target)) {
        setParamDropdownOpen(false);
      }
      const outsideFrom =
        !fromTimeRef.current || !fromTimeRef.current.contains(target);
      const outsideTo =
        !toTimeRef.current || !toTimeRef.current.contains(target);
      if (outsideFrom && outsideTo) {
        setActiveTimePicker(null);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const openDatePicker = (inputEl: HTMLInputElement | null) => {
    if (!inputEl) return;
    inputEl.focus();
    if (typeof inputEl.showPicker === "function") {
      inputEl.showPicker();
    }
  };

  const toggleTimePicker = (picker: "from" | "to") => {
    setParamDropdownOpen(false);
    setActiveTimePicker((prev) => (prev === picker ? null : picker));
  };

  const handleSelectTime = (picker: "from" | "to", slot: string) => {
    if (picker === "from") {
      setFromTime(slot);
    } else {
      setToTime(slot);
    }
    setActiveTimePicker(null);
  };

  const toggleParameter = (param: ParameterOption) => {
    setSelectedParameters((prev) =>
      prev.includes(param)
        ? prev.filter((item) => item !== param)
        : [...prev, param],
    );
  };

  const isAllParamsSelected =
    selectedParameters.length === PARAMETER_OPTIONS.length;

  const toggleAllParameters = () => {
    setSelectedParameters(isAllParamsSelected ? [] : [...PARAMETER_OPTIONS]);
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setParamDropdownOpen(false);
    setActiveTimePicker(null);

    if (!startDate || !endDate || !fromTime || !toTime) {
      alert("Please fill Start Date, From Time, End Date and To Time");
      return;
    }

    if (selectedParameters.length === 0) {
      alert("Please select at least one Parameter");
      return;
    }

    const fromIso = `${startDate}T${fromTime}:00`;
    const toIso = `${endDate}T${toTime}:59`;
    const start = new Date(fromIso).getTime();
    const end = new Date(toIso).getTime();

    if (Number.isNaN(start) || Number.isNaN(end)) {
      alert("Please enter a valid Date/Time");
      return;
    }

    if (end < start) {
      alert("End Date/Time should be after Start Date/Time");
      return;
    }

    setActiveParameters([...selectedParameters]);
    setAppliedTimeRange(`${fromTime} - ${toTime}`);
    setAppliedFromDate(startDate);
    setAppliedToDate(endDate);
    setAppliedAssetId(selectedVehicle);
    setSearchQuery("");
    setHasGenerated(true);

    setTimeout(() => {
      if (tableWrapperRef.current) {
        tableWrapperRef.current.scrollLeft = 0;
        tableWrapperRef.current.scrollTop = 0;
      }
    }, 0);
  };

  const tableHeaders = useMemo(
    () => ["S. No.", "Vehicle", "Date & Time", ...activeParameters],
    [activeParameters],
  );

  const getRowValues = useCallback(
    (r: BmsReportRow): (string | number)[] => [
      r.sNo,
      r.vehicleNo,
      r.dateTime,
      ...activeParameters.map((param) => PARAMETER_ACCESSORS[param](r)),
    ],
    [activeParameters],
  );

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) =>
      getRowValues(r).some((val) => String(val).toLowerCase().includes(q)),
    );
  }, [rows, searchQuery, getRowValues]);

  const handleExportCsv = () => {
    const csvLines = [
      tableHeaders.map(escapeCsvCell).join(","),
      ...filteredRows.map((r) => getRowValues(r).map(escapeCsvCell).join(",")),
    ];

    const blob = new Blob([csvLines.join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `bms-daily-summary-report-${
      selectedVehicle && selectedVehicle !== "ALL" ? selectedVehicle : "all"
    }.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleExportPdf = () => {
    if (!filteredRows || filteredRows.length === 0) {
      alert("No data available to export.");
      return;
    }

    const vehicleLabel =
      selectedVehicle && selectedVehicle !== "ALL"
        ? selectedVehicle
        : "All Vehicles";

    const doc = new jsPDF({
      orientation: "landscape",
      unit: "mm",
      format: "a4",
    });

    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();

    // Report title
    doc.setFont("helvetica", "bold");
    doc.setFontSize(18);
    doc.setTextColor(30, 41, 59);

    doc.text("BMS DAILY SUMMARY REPORT", pageWidth / 2, 15, {
      align: "center",
    });

    // Report details
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(80, 80, 80);

    doc.text(`Vehicle: ${vehicleLabel}`, 14, 24);

    doc.text(
      `From: ${startDate} ${fromTime}    To: ${endDate} ${toTime}`,
      14,
      30,
    );

    doc.text(`Total Records: ${filteredRows.length}`, pageWidth - 14, 24, {
      align: "right",
    });

    doc.text(
      `Generated On: ${new Date().toLocaleString("en-IN")}`,
      pageWidth - 14,
      30,
      { align: "right" },
    );

    // Dynamic table headers
    const headers = [tableHeaders];

    // Dynamic table rows
    const body = filteredRows.map((row) =>
      getRowValues(row).map((value) =>
        value === null || value === undefined || value === ""
          ? "-"
          : String(value),
      ),
    );

    // PDF table

    autoTable(doc, {
      head: headers,
      body,
      startY: 36,
      theme: "grid",

      margin: {
        top: 36,
        left: 5,
        right: 5,
        bottom: 18,
      },

      tableWidth: "auto",

      styles: {
        font: "helvetica",
        fontSize: 5,
        cellPadding: 1,
        overflow: "ellipsize",
        valign: "middle",
        halign: "center",
        textColor: [51, 65, 85],
        lineColor: [203, 213, 225],
        lineWidth: 0.1,
        minCellHeight: 7,
      },

      headStyles: {
        fillColor: [255, 107, 107],
        textColor: [255, 255, 255],
        fontStyle: "bold",
        fontSize: 5,
        halign: "center",
        valign: "middle",
        cellPadding: 1,
        overflow: "ellipsize",
      },

      bodyStyles: {
        minCellHeight: 7,
        overflow: "ellipsize",
      },

      alternateRowStyles: {
        fillColor: [248, 250, 252],
      },

      showHead: "everyPage",

      didDrawPage: (data) => {
        doc.setFontSize(8);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(100, 100, 100);

        doc.text("BMS Daily Summary Report", 10, pageHeight - 8);

        doc.text(`Page ${data.pageNumber}`, pageWidth - 10, pageHeight - 8, {
          align: "right",
        });
      },
    });

    // Download PDF
    const safeVehicleName = vehicleLabel.replace(/[^a-zA-Z0-9-_]/g, "_");

    doc.save(`BMS-Daily-Summary-Report-${safeVehicleName}.pdf`);
  };

  return (
    <div className="flex min-h-full min-w-0 max-w-full flex-1 flex-col gap-3 overflow-x-hidden bg-slate-50 p-3 sm:p-4 text-slate-800 dark:bg-gray-950 dark:text-slate-100">
      <h1 className="shrink-0 text-base sm:text-lg font-semibold text-slate-900 dark:text-white">
        Bms Summary Report
      </h1>

      <form
        onSubmit={handleGenerate}
        className="w-full min-w-0 max-w-full shrink-0 rounded-2xl border border-slate-200 bg-white p-3 sm:p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900"
      >
        <div className="flex w-full min-w-0 max-w-full flex-wrap items-end gap-2.5 sm:gap-3">
          <div className="w-full sm:w-40 md:w-44 min-w-0 max-w-full">
            <label className="block truncate text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">
              Select Vehicle
            </label>

            <select
              value={selectedVehicle}
              onChange={(e) => setSelectedVehicle(e.target.value)}
              disabled={assetsLoading}
              className="h-9 w-full min-w-0 max-w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs sm:text-sm text-slate-800 outline-none focus:border-rose-400 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
            >
              <option value="" disabled>
                {assetsLoading ? "Loading vehicles..." : "Select Vehicle"}
              </option>

              <option value="ALL">All Vehicles</option>

              {vehicleOptions.map((v) => (
                <option key={v.value} value={v.value}>
                  {v.label}
                </option>
              ))}
            </select>
          </div>

          <div className="w-full sm:w-36 md:w-40 min-w-0 max-w-full">
            <label className="block truncate text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">
              Start Date<span className="text-red-500">*</span>
            </label>
            <div className="flex h-9 w-full min-w-0 max-w-full items-center justify-between gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 focus-within:border-rose-400 dark:border-gray-700 dark:bg-gray-800">
              <input
                ref={fromDateRef}
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full min-w-0 bg-transparent text-xs sm:text-sm text-slate-800 outline-none dark:text-white"
                required
              />
              <button
                type="button"
                onClick={() => openDatePicker(fromDateRef.current)}
                aria-label="Open From Calendar"
                className="shrink-0 p-0.5 hover:opacity-80"
              >
                <CalendarIcon />
              </button>
            </div>
          </div>

          <div
            ref={fromTimeRef}
            className="relative w-full sm:w-36 min-w-0 max-w-full"
          >
            <label className="block truncate text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">
              From Time (HH:mm)<span className="text-red-500">*</span>
            </label>
            <div
              onClick={() => toggleTimePicker("from")}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  toggleTimePicker("from");
                }
              }}
              aria-expanded={activeTimePicker === "from"}
              className="flex h-9 w-full min-w-0 max-w-full cursor-pointer items-center justify-between gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 text-left text-xs sm:text-sm text-slate-800 outline-none focus:border-rose-400 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
            >
              <span className="truncate">{fromTime}</span>
              <ClockIcon />
            </div>

            {activeTimePicker === "from" && (
              <div className="absolute left-0 z-40 mt-1 max-h-60 w-44 overflow-y-auto rounded-md border border-slate-200 bg-white py-1 shadow-lg dark:border-gray-700 dark:bg-gray-800">
                {TIME_SLOTS.map((slot) => {
                  const isSelected = fromTime === slot;
                  return (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => handleSelectTime("from", slot)}
                      className={`flex w-full items-center justify-between px-3.5 py-2.5 text-left text-xs sm:text-sm transition ${
                        isSelected
                          ? "bg-[#dfe5f7] font-medium text-slate-900 dark:bg-slate-700 dark:text-white"
                          : "text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-gray-700/60"
                      }`}
                    >
                      <span>{slot}</span>
                      {isSelected && <CheckIcon />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="w-full sm:w-36 md:w-40 min-w-0 max-w-full">
            <label className="block truncate text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">
              End Date<span className="text-red-500">*</span>
            </label>
            <div className="flex h-9 w-full min-w-0 max-w-full items-center justify-between gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 focus-within:border-rose-400 dark:border-gray-700 dark:bg-gray-800">
              <input
                ref={toDateRef}
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full min-w-0 bg-transparent text-xs sm:text-sm text-slate-800 outline-none dark:text-white"
                required
              />
              <button
                type="button"
                onClick={() => openDatePicker(toDateRef.current)}
                aria-label="Open To Calendar"
                className="shrink-0 p-0.5 hover:opacity-80"
              >
                <CalendarIcon />
              </button>
            </div>
          </div>

          <div
            ref={toTimeRef}
            className="relative w-full sm:w-36 min-w-0 max-w-full"
          >
            <label className="block truncate text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">
              To Time (HH:mm)<span className="text-red-500">*</span>
            </label>
            <div
              onClick={() => toggleTimePicker("to")}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  toggleTimePicker("to");
                }
              }}
              aria-expanded={activeTimePicker === "to"}
              className="flex h-9 w-full min-w-0 max-w-full cursor-pointer items-center justify-between gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 text-left text-xs sm:text-sm text-slate-800 outline-none focus:border-rose-400 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
            >
              <span className="truncate">{toTime}</span>
              <ClockIcon />
            </div>

            {activeTimePicker === "to" && (
              <div className="absolute left-0 z-40 mt-1 max-h-60 w-44 overflow-y-auto rounded-md border border-slate-200 bg-white py-1 shadow-lg dark:border-gray-700 dark:bg-gray-800">
                {TIME_SLOTS.map((slot) => {
                  const isSelected = toTime === slot;
                  return (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => handleSelectTime("to", slot)}
                      className={`flex w-full items-center justify-between px-3.5 py-2.5 text-left text-xs sm:text-sm transition ${
                        isSelected
                          ? "bg-[#dfe5f7] font-medium text-slate-900 dark:bg-slate-700 dark:text-white"
                          : "text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-gray-700/60"
                      }`}
                    >
                      <span>{slot}</span>
                      {isSelected && <CheckIcon />}
                    </button>
                  );
                })}
              </div>
            )}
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
                setActiveTimePicker(null);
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

          <div className="w-full sm:w-auto min-w-0 max-w-full">
            <button
              type="submit"
              disabled={loading}
              className="inline-flex h-9 w-full sm:w-auto shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-[#ff6b6b] px-5 text-xs sm:text-sm font-semibold text-white shadow-sm transition hover:bg-[#f25c5c] active:scale-[0.99] disabled:opacity-60"
            >
              <GenerateIcon />
              <span>{loading && hasGenerated ? "Loading..." : "Generate"}</span>
            </button>
          </div>
        </div>
      </form>

      <div className="flex min-h-[320px] w-full min-w-0 max-w-full flex-1 flex-col gap-2.5 rounded-2xl border border-slate-200 bg-white p-3 sm:p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900">
        <div className="flex w-full min-w-0 max-w-full flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleExportPdf}
              disabled={filteredRows.length === 0}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#ff6b6b] px-3.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#f25c5c] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <PdfIcon />
              <span>Export PDF</span>
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={filteredRows.length === 0}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#ff6b6b] px-3.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#f25c5c] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <CsvIcon />
              <span>Export CSV</span>
            </button>
          </div>

          <div className="relative w-full sm:w-64 min-w-0">
            <SearchIcon />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Report"
              className="h-9 w-full min-w-0 rounded-lg border border-slate-300 bg-white pl-8 pr-3 text-xs sm:text-sm text-slate-800 outline-none focus:border-rose-400 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
            />
          </div>
        </div>

        {error && hasGenerated && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300">
            {error instanceof Error
              ? error.message
              : "Failed to load daily summary report."}
          </div>
        )}

        <div
          ref={tableWrapperRef}
          className="w-full min-w-0 max-w-full flex-1 overflow-auto rounded-xl border border-slate-200 dark:border-gray-800"
        >
          <table className="min-w-full border-collapse text-left text-xs sm:text-sm">
            <thead className="sticky top-0 z-10 bg-slate-100 text-xs font-semibold text-slate-700 dark:bg-gray-800 dark:text-slate-200">
              <tr>
                {tableHeaders.map((header) => (
                  <th
                    key={header}
                    className="whitespace-nowrap border-b border-slate-200 px-3 py-2.5 dark:border-gray-700"
                  >
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-gray-800">
              {loading && hasGenerated ? (
                <tr>
                  <td
                    colSpan={tableHeaders.length}
                    className="px-4 py-8 text-center text-xs sm:text-sm text-slate-500 dark:text-slate-400"
                  >
                    Loading BMS daily summary data.
                  </td>
                </tr>
              ) : !hasGenerated || filteredRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={tableHeaders.length}
                    className="px-4 py-8 text-center text-xs sm:text-sm text-slate-500 dark:text-slate-400"
                  >
                    {!hasGenerated
                      ? "Select filters and click Generate to view BMS daily summary data."
                      : "No records found for the selected filters."}
                  </td>
                </tr>
              ) : (
                filteredRows.map((row) => {
                  const vals = getRowValues(row);
                  return (
                    <tr
                      key={`${row.sNo}-${row.vehicleNo}-${row.dateTime}`}
                      className="hover:bg-slate-50 dark:hover:bg-gray-800/50"
                    >
                      {vals.map((val, colIdx) => (
                        <td
                          key={`${row.sNo}-${colIdx}`}
                          className="whitespace-nowrap px-3 py-2 text-slate-700 dark:text-slate-200"
                        >
                          {val}
                        </td>
                      ))}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
