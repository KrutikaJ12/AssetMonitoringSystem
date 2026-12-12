import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  useGetBmsCellReport,
  type ApiCellReading,
  type ApiTemperatureReading,
} from "../../hooks/useBmsCellReport";

type ReportTypeOption = "Cell Temperature" | "Cell Voltage";
type ActiveTimePicker = "from" | "to" | null;

interface BmsCellRow {
  sNo: number;
  vehicle: string;
  assetId: string;
  imei: string;
  dateTime: string;
  temps: number[];
  voltages: number[];
}

const VEHICLE_OPTIONS = ["395"];

const REPORT_TYPE_OPTIONS: ReportTypeOption[] = [
  "Cell Temperature",
  "Cell Voltage",
];

const TIME_SLOTS: string[] = Array.from({ length: 48 }, (_, idx) => {
  const totalMinutes = idx * 30;
  const hh = String(Math.floor(totalMinutes / 60)).padStart(2, "0");
  const mm = String(totalMinutes % 60).padStart(2, "0");
  return `${hh}:${mm}`;
});

function formatDateTime(raw?: string | null): string {
  if (!raw) return "";
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return String(raw).replace("T", " ").slice(0, 19);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  const hh = String(d.getHours()).padStart(2, "0");
  const min = String(d.getMinutes()).padStart(2, "0");
  const ss = String(d.getSeconds()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd} ${hh}:${min}:${ss}`;
}

function toDateTimeValue(dateTime: string): number {
  const value = new Date(dateTime.replace(" ", "T")).getTime();
  return Number.isNaN(value) ? 0 : value;
}

function mapTelemetryToRows(
  cellReadings: ApiCellReading[],
  temperatureReadings: ApiTemperatureReading[]
): BmsCellRow[] {
  const grouped = new Map<string, BmsCellRow>();

  const ensureRow = (
    vehicle: string,
    assetId: string,
    imei: string,
    dateTime: string,
    telemetryId: number | string | null | undefined,
    batteryId: number | string | null | undefined
  ): BmsCellRow => {
    const key = `${vehicle}__${assetId}__${imei}__${dateTime}__${
      telemetryId ?? ""
    }__${batteryId ?? ""}`;
    if (!grouped.has(key)) {
      grouped.set(key, {
        sNo: 0,
        vehicle,
        assetId,
        imei,
        dateTime,
        temps: Array(6).fill(0),
        voltages: Array(32).fill(0),
      });
    }
    return grouped.get(key)!;
  };

  for (const rec of cellReadings) {
    const assetId = rec.AssetID != null ? String(rec.AssetID).trim() : "";
    const imei = rec.DeviceIMEI != null ? String(rec.DeviceIMEI).trim() : "";
    const vehicle = String(
      rec.VehicleNo || rec.DeviceIMEI || rec.AssetID || ""
    ).trim();
    const dateTime = formatDateTime(rec.EventDateTimeUtc || rec.LastContact);
    const row = ensureRow(
      vehicle,
      assetId,
      imei,
      dateTime,
      rec.BatteryTelemetryID,
      rec.BatteryID
    );

    const rawIdx = Number(rec.CellNo ?? 0);
    const idx = rawIdx >= 1 ? rawIdx - 1 : rawIdx;

    if (
      rec.CellTemperatureC !== null &&
      rec.CellTemperatureC !== undefined &&
      rec.CellTemperatureC !== ""
    ) {
      const tempNum = Number(rec.CellTemperatureC);
      if (!Number.isNaN(tempNum) && idx >= 0 && idx < 6) {
        row.temps[idx] = tempNum;
      }
    }

    if (
      rec.CellVoltageV !== null &&
      rec.CellVoltageV !== undefined &&
      rec.CellVoltageV !== ""
    ) {
      const voltNum = Number(rec.CellVoltageV);
      if (!Number.isNaN(voltNum) && idx >= 0 && idx < 32) {
        row.voltages[idx] = voltNum;
      }
    }
  }

  for (const rec of temperatureReadings) {
    const assetId = rec.AssetID != null ? String(rec.AssetID).trim() : "";
    const imei = rec.DeviceIMEI != null ? String(rec.DeviceIMEI).trim() : "";
    const vehicle = String(
      rec.VehicleNo || rec.DeviceIMEI || rec.AssetID || ""
    ).trim();
    const dateTime = formatDateTime(
      rec.EventDateTimeUtc || rec.CreatedDateTimeUtc
    );
    const row = ensureRow(
      vehicle,
      assetId,
      imei,
      dateTime,
      rec.BatteryTelemetryID,
      rec.BatteryID
    );

    const rawSensorIdx = Number(rec.TemperatureSensorNo ?? 0);
    const sensorIdx = rawSensorIdx >= 1 ? rawSensorIdx - 1 : rawSensorIdx;

    if (
      rec.TemperatureC !== null &&
      rec.TemperatureC !== undefined &&
      rec.TemperatureC !== ""
    ) {
      const tempNum = Number(rec.TemperatureC);
      if (!Number.isNaN(tempNum) && sensorIdx >= 0 && sensorIdx < 6) {
        row.temps[sensorIdx] = tempNum;
      }
    }
  }

  return Array.from(grouped.values())
    .sort((a, b) => toDateTimeValue(b.dateTime) - toDateTimeValue(a.dateTime))
    .map((row, i) => ({ ...row, sNo: i + 1 }));
}

const escapeCsv = (value: string | number): string =>
  `"${String(value).replace(/"/g, '""')}"`;

const escapePdfText = (val: string | number): string =>
  String(val)
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");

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

export default function BmsCellReport() {
  const [selectedVehicle, setSelectedVehicle] = useState("");
  const [appliedVehicle, setAppliedVehicle] = useState("");
  const [startDate, setStartDate] = useState("");
  const [fromTime, setFromTime] = useState("00:00");
  const [endDate, setEndDate] = useState("");
  const [toTime, setToTime] = useState("23:59");
  const [hasGenerated, setHasGenerated] = useState(false);

  const [selectedReportTypes, setSelectedReportTypes] = useState<
    ReportTypeOption[]
  >(["Cell Temperature", "Cell Voltage"]);
  const [activeReportTypes, setActiveReportTypes] = useState<
    ReportTypeOption[]
  >(["Cell Temperature", "Cell Voltage"]);

  const [queryFilters, setQueryFilters] = useState({
    vehicleNo: "",
    fromDate: "",
    toDate: "",
  });

  const { data, isError, error } = useGetBmsCellReport(queryFilters, {
    enabled: hasGenerated,
  });

  const errorMsg = isError
    ? error instanceof Error
      ? error.message
      : "Failed to load BMS cell report."
    : null;

  const rows = useMemo(() => {
    if (!hasGenerated) return [];
    const mapped = mapTelemetryToRows(
      data?.cellReadings || [],
      data?.temperatureReadings || []
    );

    const targetVehicle = appliedVehicle.trim().toLowerCase();

    return mapped
      .filter((row) => {
        if (!targetVehicle) return true;
        const vMatch = row.vehicle.toLowerCase().includes(targetVehicle);
        const aMatch = row.assetId.toLowerCase() === targetVehicle;
        const iMatch = row.imei.toLowerCase().includes(targetVehicle);
        return vMatch || aMatch || iMatch;
      })
      .map((row, idx) => ({ ...row, sNo: idx + 1 }));
  }, [hasGenerated, appliedVehicle, data]);

  const [activeTimePicker, setActiveTimePicker] =
    useState<ActiveTimePicker>(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const fromTimeRef = useRef<HTMLDivElement | null>(null);
  const toTimeRef = useRef<HTMLDivElement | null>(null);
  const dropdownRef = useRef<HTMLDivElement | null>(null);
  const tableWrapperRef = useRef<HTMLDivElement | null>(null);
  const startDateRef = useRef<HTMLInputElement | null>(null);
  const endDateRef = useRef<HTMLInputElement | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [itemsPerPage] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (dropdownRef.current && !dropdownRef.current.contains(target)) {
        setDropdownOpen(false);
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
    setDropdownOpen(false);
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

  const toggleReportType = (option: ReportTypeOption) => {
    setSelectedReportTypes((prev) =>
      prev.includes(option)
        ? prev.filter((item) => item !== option)
        : [...prev, option]
    );
  };

  const handleGenerate = () => {
    setDropdownOpen(false);
    setActiveTimePicker(null);

    if (!startDate || !endDate || !fromTime || !toTime) {
      alert("Please select Start Date and End Date");
      return;
    }

    if (selectedReportTypes.length === 0) {
      alert("Please select at least one Report Type");
      return;
    }

    const fromIso = `${startDate}T${fromTime}:00.000`;
    const toIso =
      toTime === "23:59" || toTime === "23:30"
        ? `${endDate}T23:59:59.999`
        : `${endDate}T${toTime}:59.999`;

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

    setAppliedVehicle(selectedVehicle);
    setActiveReportTypes([...selectedReportTypes]);
    setHasGenerated(true);
    setCurrentPage(1);
    setSearchQuery("");

    setQueryFilters({
      vehicleNo: selectedVehicle || "",
      fromDate: fromIso,
      toDate: toIso,
    });

    if (tableWrapperRef.current) {
      tableWrapperRef.current.scrollLeft = 0;
      tableWrapperRef.current.scrollTop = 0;
    }
  };

  const dynamicColumns = useMemo(() => {
    const cols: {
      key: string;
      label: string;
      getValue: (row: BmsCellRow) => string | number;
    }[] = [];

    if (activeReportTypes.includes("Cell Temperature")) {
      ["T1 (°C)", "T2 (°C)", "T3 (°C)", "T4 (°C)", "T5 (°C)", "T6 (°C)"].forEach(
        (label, tempIdx) => {
          cols.push({
            key: `temp-${tempIdx}`,
            label,
            getValue: (row) => {
              const val = row.temps[tempIdx];
              return typeof val === "number" && !Number.isNaN(val) ? val : "-";
            },
          });
        }
      );
    }

    if (activeReportTypes.includes("Cell Voltage")) {
      for (let i = 0; i < 32; i++) {
        cols.push({
          key: `cell-${i + 1}`,
          label: `Cell ${i + 1} (V)`,
          getValue: (row) => {
            const val = row.voltages[i];
            return typeof val === "number" && !Number.isNaN(val)
              ? val.toFixed(3)
              : "-";
          },
        });
      }
    }

    return cols;
  }, [activeReportTypes]);

  const tableHeaders = useMemo(
    () => [
      "S. No.",
      "Vehicle",
      "Date & Time",
      ...dynamicColumns.map((c) => c.label),
    ],
    [dynamicColumns]
  );

  const getDynamicRowValues = useCallback(
    (row: BmsCellRow): (string | number)[] =>
      dynamicColumns.map((col) => col.getValue(row)),
    [dynamicColumns]
  );

  const filteredRows = useMemo(() => {
    if (!hasGenerated) return [];
    const q = searchQuery.trim().toLowerCase();

    return rows
      .filter((row) => {
        if (!q) return true;

        const baseMatch =
          String(row.sNo).toLowerCase().includes(q) ||
          row.vehicle.toLowerCase().includes(q) ||
          row.assetId.toLowerCase().includes(q) ||
          row.imei.toLowerCase().includes(q) ||
          row.dateTime.toLowerCase().includes(q);
        const dynamicMatch = getDynamicRowValues(row).some((val) =>
          String(val).toLowerCase().includes(q)
        );
        return baseMatch || dynamicMatch;
      })
      .map((row, idx) => ({ ...row, sNo: idx + 1 }));
  }, [hasGenerated, rows, searchQuery, getDynamicRowValues]);

  const totalItems = filteredRows.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / itemsPerPage));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * itemsPerPage;
  const paginatedRows = filteredRows.slice(
    startIndex,
    startIndex + itemsPerPage
  );

  const handleExportCsv = () => {
    const csvLines = [
      tableHeaders.map(escapeCsv).join(","),
      ...filteredRows.map((r) =>
        [r.sNo, r.vehicle, r.dateTime, ...getDynamicRowValues(r)]
          .map(escapeCsv)
          .join(",")
      ),
    ];

    const blob = new Blob([csvLines.join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `bms-cell-report-${appliedVehicle || "all"}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleExportPdf = () => {
    const lines: string[] = [
      `BMS Cell Report - Vehicle: ${
        appliedVehicle || "All"
      } (${activeReportTypes.join(", ") || "None"})`,
      "--------------------------------------------------------------------------------",
    ];

    filteredRows.forEach((r) => {
      const vals = getDynamicRowValues(r);
      lines.push(`#${r.sNo} | ${r.vehicle} | ${r.dateTime}`);
      const detailLine = dynamicColumns
        .map((col, i) => `${col.label}: ${vals[i]}`)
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
    a.download = `bms-cell-report-${appliedVehicle || "all"}.pdf`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex min-h-full min-w-0 max-w-full flex-1 flex-col gap-3 overflow-x-hidden bg-slate-50 p-3 sm:p-4 text-slate-800 dark:bg-gray-950 dark:text-slate-100">
      <h1 className="shrink-0 text-base sm:text-lg font-semibold text-slate-900 dark:text-white">
        BMS Cell Report
      </h1>

      <div className="w-full min-w-0 max-w-full shrink-0 rounded-2xl border border-slate-200 bg-white p-3 sm:p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900">
        <div className="flex w-full min-w-0 max-w-full flex-wrap items-end gap-2.5 sm:gap-3">
          {/* Select Vehicle */}
          <div className="w-full sm:w-40 md:w-44 min-w-0 max-w-full">
            <label className="block truncate text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">
              Select Vehicle<span className="text-red-500">*</span>
            </label>
            <select
              value={selectedVehicle}
              onChange={(e) => setSelectedVehicle(e.target.value)}
              className="h-9 w-full min-w-0 max-w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs sm:text-sm font-medium text-slate-800 outline-none focus:border-teal-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
            >
              <option value="">All Vehicles</option>
              {VEHICLE_OPTIONS.map((vehicle) => (
                <option key={vehicle} value={vehicle}>
                  {vehicle}
                </option>
              ))}
            </select>
          </div>

          {/* Start Date */}
          <div className="w-full sm:w-36 md:w-40 min-w-0 max-w-full">
            <label className="block truncate text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">
              Start Date<span className="text-red-500">*</span>
            </label>
            <div className="flex h-9 w-full min-w-0 max-w-full items-center justify-between gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 focus-within:border-teal-500 dark:border-gray-700 dark:bg-gray-800">
              <input
                ref={startDateRef}
                type="date"
                value={startDate}
                max={endDate || undefined}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full min-w-0 bg-transparent text-xs sm:text-sm text-slate-800 outline-none dark:text-white"
              />
              <button
                type="button"
                onClick={() => openDatePicker(startDateRef.current)}
                aria-label="Open Start Date Calendar"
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
              className="flex h-9 w-full min-w-0 max-w-full cursor-pointer items-center justify-between gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 text-left text-xs sm:text-sm text-slate-800 outline-none focus:border-teal-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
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
            <div className="flex h-9 w-full min-w-0 max-w-full items-center justify-between gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 focus-within:border-teal-500 dark:border-gray-700 dark:bg-gray-800">
              <input
                ref={endDateRef}
                type="date"
                value={endDate}
                min={startDate || undefined}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full min-w-0 bg-transparent text-xs sm:text-sm text-slate-800 outline-none dark:text-white"
              />
              <button
                type="button"
                onClick={() => openDatePicker(endDateRef.current)}
                aria-label="Open End Date Calendar"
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
              className="flex h-9 w-full min-w-0 max-w-full cursor-pointer items-center justify-between gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 text-left text-xs sm:text-sm text-slate-800 outline-none focus:border-teal-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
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

          {/* Select Report Type */}
          <div
            ref={dropdownRef}
            className="relative w-full sm:w-44 md:w-48 min-w-0 max-w-full"
          >
            <label className="block truncate text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">
              Select Report Type<span className="text-red-500">*</span>
            </label>
            <button
              type="button"
              onClick={() => setDropdownOpen((prev) => !prev)}
              className="flex h-9 w-full min-w-0 items-center justify-between rounded-lg border border-slate-300 bg-white px-2.5 text-left text-xs sm:text-sm text-slate-800 outline-none focus:border-teal-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
            >
              <span className="truncate pr-1.5">
                {selectedReportTypes.length > 0
                  ? selectedReportTypes.join(", ")
                  : "Select Report Type"}
              </span>
              <span className="shrink-0 text-xs text-slate-500">▾</span>
            </button>

            {dropdownOpen && (
              <div className="absolute left-0 z-30 mt-1.5 w-60 rounded-xl border border-slate-200 bg-white py-1.5 shadow-lg dark:border-gray-700 dark:bg-gray-800">
                {REPORT_TYPE_OPTIONS.map((option) => {
                  const checked = selectedReportTypes.includes(option);
                  return (
                    <label
                      key={option}
                      className={`flex cursor-pointer items-center gap-2.5 px-3.5 py-2 text-xs transition ${
                        checked
                          ? "bg-slate-100 text-slate-900 dark:bg-gray-700 dark:text-white"
                          : "text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-gray-700/60"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleReportType(option)}
                        className="h-3.5 w-3.5 rounded border-slate-400 accent-teal-600"
                      />
                      <span>{option}</span>
                    </label>
                  );
                })}
              </div>
            )}
          </div>

          {/* Generate Button */}
          <div className="w-full sm:w-auto min-w-0 max-w-full">
            <button
              type="button"
              onClick={handleGenerate}
              className="inline-flex h-9 w-full sm:w-auto shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-[#ff6b6b] px-5 text-xs sm:text-sm font-semibold text-white shadow-sm transition hover:bg-[#f25c5c] active:scale-[0.99]"
            >
              <GenerateIcon />
              <span>Generate</span>
            </button>
          </div>
        </div>
      </div>

      <div className="flex min-h-[320px] w-full min-w-0 max-w-full flex-1 flex-col gap-2.5 rounded-2xl border border-slate-200 bg-white p-3 sm:p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900">
        <div className="flex w-full min-w-0 max-w-full flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportPdf}
              className="inline-flex h-9 w-full sm:w-auto shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-[#ff6b6b] px-4 text-xs sm:text-sm font-semibold text-white shadow-sm transition hover:bg-[#f25c5c] active:scale-[0.99]"
            >
              <PdfIcon />
              <span>Export PDF</span>
            </button>

            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex h-9 w-full sm:w-auto shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-[#ff6b6b] px-4 text-xs sm:text-sm font-semibold text-white shadow-sm transition hover:bg-[#f25c5c] active:scale-[0.99]"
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
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search Report"
              className="h-9 w-full rounded-lg border border-slate-300 bg-white pl-8 pr-3 text-xs text-slate-800 outline-none focus:border-sky-600 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
            />
          </div>
        </div>

        {errorMsg && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
            {errorMsg}
          </div>
        )}

        <div
          ref={tableWrapperRef}
          className="w-full min-w-0 max-w-full overflow-x-auto rounded-xl border border-slate-200 dark:border-gray-800"
        >
          <table className="w-full min-w-[760px] border-collapse text-left text-xs">
            <thead className="bg-slate-100 text-slate-700 dark:bg-gray-800 dark:text-slate-200">
              <tr>
                {tableHeaders.map((header) => (
                  <th
                    key={header}
                    className="whitespace-nowrap border-b border-slate-200 px-3 py-2.5 font-semibold dark:border-gray-700"
                  >
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-gray-800">
              {paginatedRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={tableHeaders.length}
                    className="px-4 py-8 text-center text-slate-500 dark:text-slate-400"
                  >
                    {hasGenerated
                      ? "No records found for the selected filters."
                      : "Select Start Date and End Date, then click Generate."}
                  </td>
                </tr>
              ) : (
                paginatedRows.map((row) => {
                  const dynamicVals = getDynamicRowValues(row);
                  return (
                    <tr
                      key={`${row.vehicle}-${row.dateTime}-${row.sNo}`}
                      className="hover:bg-slate-50/80 dark:hover:bg-gray-800/40"
                    >
                      <td className="whitespace-nowrap px-3 py-2 text-slate-700 dark:text-slate-300">
                        {row.sNo}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2 font-medium text-slate-900 dark:text-white">
                        {row.vehicle || "-"}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2 text-slate-700 dark:text-slate-300">
                        {row.dateTime || "-"}
                      </td>
                      {dynamicVals.map((val, idx) => (
                        <td
                          key={`${row.sNo}-${dynamicColumns[idx].key}`}
                          className="whitespace-nowrap px-3 py-2 text-slate-700 dark:text-slate-300"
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

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-slate-600 dark:text-slate-400">
          <span>
            Showing {totalItems === 0 ? 0 : startIndex + 1} to{" "}
            {Math.min(startIndex + itemsPerPage, totalItems)} of {totalItems}{" "}
            entries
          </span>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-slate-200"
            >
              Previous
            </button>
            <span className="px-2 font-medium text-slate-800 dark:text-slate-200">
              Page {safePage} of {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() =>
                setCurrentPage((p) => Math.min(totalPages, p + 1))
              }
              className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-slate-200"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}