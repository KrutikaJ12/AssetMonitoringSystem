import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";

type ActiveTimePicker = "from" | "to" | null;

interface BmsReportRow {
  sNo: number;
  vehicleNo: string;
  lastContact: string;
  label: string;
  manufacturer: string;
  productionDate: string;
  batteryType: string;
  capacity: string;
  rating: string;
  batteryTemperature: string | number;
  bmsCurrent: string | number;
  cellTemperatureArray: string;
  cellVoltageArray: string;
  packVoltage: string | number;
  stateOfCharge: string | number;
  batteryChargingStatus: string | number;
  batteryFaultClass: string | number;
  batterySerialNumber: string;
  batteryStringLossStatus: string | number;
  batteryStringReady: string | number;
  bmsSerialNumber: string;
  maxCellTemperature: string | number;
  maxCellVoltage: string | number;
  minCellTemperature: string | number;
  minCellVoltage: string | number;
  protocolVersion: string;
}

interface ApiBmsSummaryRecord {
  BmsSummaryId?: number;
  CustomerID?: number;
  AssetID?: number | string | null;
  VehicleNo?: string | null;
  DeviceIMEI?: string | null;
  LastContact?: string | null;
  Label?: string | null;
  Manufacturer?: string | null;
  ProductionDate?: string | null;
  BatteryType?: string | null;
  Capacity?: string | number | null;
  Rating?: string | number | null;
  BatteryTemperature?: number | string | null;
  BmsCurrent?: number | string | null;
  CellTemperatureArray?: string | null;
  CellVoltageArray?: string | null;
  PackVoltage?: number | string | null;
  StateOfCharge?: number | string | null;
  BatteryChargingStatus?: number | string | null;
  BatteryFaultClass?: number | string | null;
  BatterySerialNumber?: string | null;
  BatteryStringLossStatus?: number | string | null;
  BatteryStringReady?: number | string | null;
  BmsSerialNumber?: string | null;
  MaxCellTemperature?: number | string | null;
  MaxCellVoltage?: number | string | null;
  MinCellTemperature?: number | string | null;
  MinCellVoltage?: number | string | null;
  ProtocolVersion?: string | null;
}

type ParameterOption =
  | "Label"
  | "Manufacturer"
  | "Production Date"
  | "Battery Type"
  | "Capacity"
  | "Rating"
  | "Battery Temperature"
  | "Bms Current"
  | "Cell Temperature Array"
  | "Cell Voltage Array"
  | "Pack Voltage"
  | "State Of Charge"
  | "Battery Charging Status"
  | "Battery Fault Class"
  | "Battery Serial Number"
  | "Battery String Loss Status"
  | "Battery String Ready"
  | "Bms Serial Number"
  | "Max Cell Temperature"
  | "Max Cell Voltage"
  | "Min Cell Temperature"
  | "Min Cell Voltage"
  | "Protocol Version";

const PARAMETER_OPTIONS: ParameterOption[] = [
  "Label",
  "Manufacturer",
  "Production Date",
  "Battery Type",
  "Capacity",
  "Rating",
  "Battery Temperature",
  "Bms Current",
  "Cell Temperature Array",
  "Cell Voltage Array",
  "Pack Voltage",
  "State Of Charge",
  "Battery Charging Status",
  "Battery Fault Class",
  "Battery Serial Number",
  "Battery String Loss Status",
  "Battery String Ready",
  "Bms Serial Number",
  "Max Cell Temperature",
  "Max Cell Voltage",
  "Min Cell Temperature",
  "Min Cell Voltage",
  "Protocol Version",
];

const FALLBACK_VEHICLES = ["MH04AB1234", "MH12CD5678"];
const DEFAULT_DATE = "2026-11-29";

const TIME_SLOTS: string[] = Array.from({ length: 48 }, (_, idx) => {
  const totalMinutes = idx * 30;
  const hh = String(Math.floor(totalMinutes / 60)).padStart(2, "0");
  const mm = String(totalMinutes % 60).padStart(2, "0");
  return `${hh}:${mm}`;
});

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

function buildAuthHeaders(): HeadersInit {
  const token = getAuthToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

function formatDisplayDateTime(raw?: string | null): string {
  if (!raw) return "-";
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return String(raw);
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  const hh = String(d.getHours()).padStart(2, "0");
  const min = String(d.getMinutes()).padStart(2, "0");
  const ss = String(d.getSeconds()).padStart(2, "0");
  return `${dd}-${mm}-${yyyy} ${hh}:${min}:${ss}`;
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

function mapApiSummaryToRows(records: ApiBmsSummaryRecord[]): BmsReportRow[] {
  return records.map((rec, idx) => ({
    sNo: idx + 1,
    vehicleNo: strOrDash(rec.VehicleNo || rec.DeviceIMEI),
    lastContact: formatDisplayDateTime(rec.LastContact),
    label: strOrDash(rec.Label),
    manufacturer: strOrDash(rec.Manufacturer),
    productionDate: strOrDash(rec.ProductionDate),
    batteryType: strOrDash(rec.BatteryType),
    capacity: strOrDash(rec.Capacity),
    rating: strOrDash(rec.Rating),
    batteryTemperature: numOrDash(rec.BatteryTemperature),
    bmsCurrent: numOrDash(rec.BmsCurrent),
    cellTemperatureArray: strOrDash(rec.CellTemperatureArray),
    cellVoltageArray: strOrDash(rec.CellVoltageArray),
    packVoltage: numOrDash(rec.PackVoltage),
    stateOfCharge: numOrDash(rec.StateOfCharge),
    batteryChargingStatus: numOrDash(rec.BatteryChargingStatus),
    batteryFaultClass: numOrDash(rec.BatteryFaultClass),
    batterySerialNumber: strOrDash(rec.BatterySerialNumber),
    batteryStringLossStatus: numOrDash(rec.BatteryStringLossStatus),
    batteryStringReady: numOrDash(rec.BatteryStringReady),
    bmsSerialNumber: strOrDash(rec.BmsSerialNumber),
    maxCellTemperature: numOrDash(rec.MaxCellTemperature),
    maxCellVoltage: numOrDash(rec.MaxCellVoltage),
    minCellTemperature: numOrDash(rec.MinCellTemperature),
    minCellVoltage: numOrDash(rec.MinCellVoltage),
    protocolVersion: strOrDash(rec.ProtocolVersion),
  }));
}

const PARAMETER_ACCESSORS: Record<
  ParameterOption,
  (row: BmsReportRow) => string | number
> = {
  Label: (r) => r.label,
  Manufacturer: (r) => r.manufacturer,
  "Production Date": (r) => r.productionDate,
  "Battery Type": (r) => r.batteryType,
  Capacity: (r) => r.capacity,
  Rating: (r) => r.rating,
  "Battery Temperature": (r) => r.batteryTemperature,
  "Bms Current": (r) => r.bmsCurrent,
  "Cell Temperature Array": (r) => r.cellTemperatureArray,
  "Cell Voltage Array": (r) => r.cellVoltageArray,
  "Pack Voltage": (r) => r.packVoltage,
  "State Of Charge": (r) => r.stateOfCharge,
  "Battery Charging Status": (r) => r.batteryChargingStatus,
  "Battery Fault Class": (r) => r.batteryFaultClass,
  "Battery Serial Number": (r) => r.batterySerialNumber,
  "Battery String Loss Status": (r) => r.batteryStringLossStatus,
  "Battery String Ready": (r) => r.batteryStringReady,
  "Bms Serial Number": (r) => r.bmsSerialNumber,
  "Max Cell Temperature": (r) => r.maxCellTemperature,
  "Max Cell Voltage": (r) => r.maxCellVoltage,
  "Min Cell Temperature": (r) => r.minCellTemperature,
  "Min Cell Voltage": (r) => r.minCellVoltage,
  "Protocol Version": (r) => r.protocolVersion,
};

const escapeCsvCell = (val: string | number): string =>
  `"${String(val).replace(/"/g, '""')}"`;

const escapePdfText = (val: string | number): string =>
  String(val).replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");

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

export default function BmsSummaryReport() {
  const [vehicleOptions, setVehicleOptions] =
    useState<string[]>(FALLBACK_VEHICLES);
  const [selectedVehicle, setSelectedVehicle] = useState("");
  const [startDate, setStartDate] = useState(DEFAULT_DATE);
  const [fromTime, setFromTime] = useState("00:00");
  const [endDate, setEndDate] = useState(DEFAULT_DATE);
  const [toTime, setToTime] = useState("23:30");

  const initialParams: ParameterOption[] = [
    "Label",
    "Manufacturer",
    "Production Date",
    "Battery Type",
    "Capacity",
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

  const [showTable, setShowTable] = useState(true);
  const [rows, setRows] = useState<BmsReportRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  const fetchSummaryReportData = useCallback(
    async (params: {
      vehicle?: string;
      fromDate?: string;
      toDate?: string;
    }) => {
      setLoading(true);
      setErrorMsg(null);
      try {
        const qs = new URLSearchParams();
        if (params.vehicle) qs.set("vehicleNo", params.vehicle);
        if (params.fromDate) qs.set("fromDate", params.fromDate);
        if (params.toDate) qs.set("toDate", params.toDate);

        const url = `${API_BASE_URL}/api/reports/bms-summary${
          qs.toString() ? `?${qs.toString()}` : ""
        }`;

        const res = await fetch(url, {
          cache: "no-store",
          headers: {
            "Content-Type": "application/json",
            ...buildAuthHeaders(),
          },
          credentials: "same-origin",
        });

        const json = await res.json();
        if (!res.ok || json.success === false) {
          throw new Error(json.message || "Failed to fetch BMS summary report.");
        }

        const list: ApiBmsSummaryRecord[] = Array.isArray(json.data)
          ? json.data
          : [];
        const mapped = mapApiSummaryToRows(list);
        setRows(mapped);

        if (mapped.length > 0) {
          const fromApi = Array.from(
            new Set(
              mapped
                .map((r) => r.vehicleNo)
                .filter((v) => v && v !== "-")
            )
          );
          if (fromApi.length > 0) {
            setVehicleOptions((prev) =>
              Array.from(new Set([...fromApi, ...prev]))
            );
          }
        }
      } catch (err) {
        setRows([]);
        setErrorMsg(
          err instanceof Error
            ? err.message
            : "Failed to load BMS summary report."
        );
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    fetchSummaryReportData({
      fromDate: `${DEFAULT_DATE}T00:00:00`,
      toDate: `${DEFAULT_DATE}T23:59:59`,
    });
  }, [fetchSummaryReportData]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (dropdownRef.current && !dropdownRef.current.contains(target)) {
        setParamDropdownOpen(false);
      }
      const outsideFrom =
        !fromTimeRef.current || !fromTimeRef.current.contains(target);
      const outsideTo = !toTimeRef.current || !toTimeRef.current.contains(target);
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
        : [...prev, param]
    );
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
    setSearchQuery("");
    setShowTable(true);

    await fetchSummaryReportData({
      vehicle: selectedVehicle || undefined,
      fromDate: fromIso,
      toDate: toIso,
    });

    setTimeout(() => {
      if (tableWrapperRef.current) {
        tableWrapperRef.current.scrollLeft = 0;
        tableWrapperRef.current.scrollTop = 0;
      }
    }, 0);
  };

  const tableHeaders = useMemo(
    () => ["S. No.", "Vehicle", "Last Contact", ...activeParameters],
    [activeParameters]
  );

  const getRowValues = useCallback(
    (r: BmsReportRow): (string | number)[] => [
      r.sNo,
      r.vehicleNo,
      r.lastContact,
      ...activeParameters.map((param) => PARAMETER_ACCESSORS[param](r)),
    ],
    [activeParameters]
  );

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) =>
      getRowValues(r).some((val) => String(val).toLowerCase().includes(q))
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
    a.download = `bms-summary-report-${selectedVehicle || "all"}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleExportPdf = () => {
    const lines: string[] = [
      `BMS Summary Report - Vehicle: ${selectedVehicle || "All"}`,
      "--------------------------------------------------------------------------------",
    ];

    filteredRows.forEach((r) => {
      const vals = getRowValues(r);
      lines.push(`#${r.sNo} | ${r.vehicleNo} | ${r.lastContact}`);
      const detailLine = tableHeaders
        .slice(3)
        .map((h, i) => `${h}: ${vals[i + 3]}`)
        .join(" | ");
      lines.push(detailLine.slice(0, 140));
    });

    const contentOps = [
      "BT",
      "/F1 9 Tf",
      "36 750 Td",
      "13 TL",
      ...lines
        .slice(0, 48)
        .map((line, idx) =>
          idx === 0
            ? `(${escapePdfText(line)}) Tj`
            : `T* (${escapePdfText(line)}) Tj`
        ),
      "ET",
    ].join("\n");

    const objects = [
      "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
      "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
      "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n",
      `4 0 obj\n<< /Length ${contentOps.length} >>\nstream\n${contentOps}\nendstream\nendobj\n`,
      "5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
    ];

    let pdf = "%PDF-1.4\n";
    const offsets: number[] = [0];
    for (const obj of objects) {
      offsets.push(pdf.length);
      pdf += obj;
    }

    const xrefStart = pdf.length;
    pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
    for (let i = 1; i < offsets.length; i++) {
      pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
    }
    pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;

    const blob = new Blob([pdf], { type: "application/pdf" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `bms-summary-report-${selectedVehicle || "all"}.pdf`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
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
          {/* Select Vehicle */}
          <div className="w-full sm:w-40 md:w-44 min-w-0 max-w-full">
            <label className="block truncate text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">
              Select Vehicle
            </label>
            <select
              value={selectedVehicle}
              onChange={(e) => setSelectedVehicle(e.target.value)}
              className="h-9 w-full min-w-0 max-w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs sm:text-sm text-slate-800 outline-none focus:border-rose-400 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
            >
              <option value="">All Vehicles</option>
              {vehicleOptions.map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          </div>

          {/* Start Date */}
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

          {/* From Time */}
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

          {/* End Date */}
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

          {/* To Time */}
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

          {/* Select Parameter */}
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

          {/* Generate Button */}
          <div className="w-full sm:w-auto min-w-0 max-w-full">
            <button
              type="submit"
              disabled={loading}
              className="inline-flex h-9 w-full sm:w-auto shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-[#ff6b6b] px-5 text-xs sm:text-sm font-semibold text-white shadow-sm transition hover:bg-[#f25c5c] active:scale-[0.99] disabled:opacity-60"
            >
              <GenerateIcon />
              <span>{loading ? "Loading..." : "Generate"}</span>
            </button>
          </div>
        </div>
      </form>

      {showTable && (
        <div className="flex min-h-[320px] w-full min-w-0 max-w-full flex-1 flex-col gap-2.5 rounded-2xl border border-slate-200 bg-white p-3 sm:p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900">
          <div className="flex w-full min-w-0 max-w-full flex-wrap items-center justify-between gap-2 shrink-0">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleExportPdf}
                className="inline-flex h-9 w-full sm:w-auto shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-[#ff6b6b] px-5 text-xs sm:text-sm font-semibold text-white shadow-sm transition hover:bg-[#f25c5c] active:scale-[0.99]"
              >
                <PdfIcon />
                <span>Export PDF</span>
              </button>

              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex h-9 w-full sm:w-auto shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-[#ff6b6b] px-5 text-xs sm:text-sm font-semibold text-white shadow-sm transition hover:bg-[#f25c5c] active:scale-[0.99]"
              >
                <CsvIcon />
                <span>Export CSV</span>
              </button>
            </div>

            <div className="relative w-44 sm:w-56 max-w-full">
              <SearchIcon />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search Report"
                className="h-9 w-full rounded-lg border border-slate-300 bg-white pl-8 pr-3 text-xs outline-none focus:border-rose-400 dark:border-gray-700 dark:bg-gray-800"
              />
            </div>
          </div>

          <div
            ref={tableWrapperRef}
            className="min-w-0 max-w-full flex-1 w-full overflow-x-auto border-t border-slate-200 dark:border-gray-800"
          >
            <table className="w-max min-w-full border-collapse text-left text-[11px]">
              <thead className="sticky top-0 z-10 bg-white dark:bg-gray-900">
                <tr className="border-b border-slate-200 text-slate-600 dark:border-gray-800 dark:text-slate-300">
                  {tableHeaders.map((header) => (
                    <th
                      key={header}
                      className="whitespace-nowrap px-2.5 py-2 font-medium"
                    >
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-gray-800">
                {loading ? (
                  <tr>
                    <td
                      colSpan={tableHeaders.length}
                      className="px-4 py-6 text-center text-[11px] text-slate-500"
                    >
                      Loading BMS summary report...
                    </td>
                  </tr>
                ) : errorMsg ? (
                  <tr>
                    <td
                      colSpan={tableHeaders.length}
                      className="px-4 py-6 text-center text-[11px] text-red-500"
                    >
                      {errorMsg}
                    </td>
                  </tr>
                ) : filteredRows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={tableHeaders.length}
                      className="px-4 py-6 text-center text-[11px] text-slate-400"
                    >
                      No records found
                    </td>
                  </tr>
                ) : (
                  filteredRows.map((row) => (
                    <tr
                      key={`${row.sNo}-${row.vehicleNo}-${row.lastContact}`}
                      className="hover:bg-slate-50 dark:hover:bg-gray-800/50"
                    >
                      <td className="whitespace-nowrap px-2.5 py-2">{row.sNo}</td>
                      <td className="whitespace-nowrap px-2.5 py-2">
                        {row.vehicleNo}
                      </td>
                      <td className="whitespace-nowrap px-2.5 py-2">
                        {row.lastContact}
                      </td>
                      {activeParameters.map((param) => (
                        <td
                          key={`${row.sNo}-${param}`}
                          className="whitespace-nowrap px-2.5 py-2"
                        >
                          {PARAMETER_ACCESSORS[param](row)}
                        </td>
                      ))}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}