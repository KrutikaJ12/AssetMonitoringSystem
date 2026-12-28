import { useState } from "react";
import ReportFilter from "../../components/Reports/ReportFilter";

import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

import { useStartStopReports } from "../../hooks/useReports";

// =======================================================
// STOP REPORT DATA TYPE
// =======================================================

interface ReportFilterValues {
  assetId: number;
  fromDate: string;
  toDate: string;
  reportType: "day" | "week" | "month";
}

interface StartStopApiItem {
  Id?: number;
  AssetId?: string;
  StartDate?: string | Date;
  StartTime?: string;
  StartLocation?: string;
  Event?: string;
  EndDate?: string | Date;
  EndTime?: string;
  EndLocation?: string;
  Duration?: string;
  MaxSpeedLocation?: string;
  DriverName?: string;
}

interface StopReportData {
  id?: number;
  assetId: string;
  startDate: string;
  startTime: string;
  startLocation: string;
  event: string;
  endDate: string;
  endTime: string;
  endLocation: string;
  duration: string;
  maxSpeedLocation: string;
  driverName: string;
}

// =======================================================
// COMPONENT
// =======================================================

const StartStopReport = () => {
  const [assetId, setAssetId] = useState("");
  const [startDate, setStartDate] = useState<Date | undefined>();
  const [endDate, setEndDate] = useState<Date | undefined>();

  // =====================================================
  // API DATA
  // =====================================================

  const {
    data: response,
    isLoading,
    isError,
    error,
  } = useStartStopReports();

  // =====================================================
  // API RESPONSE MAPPING
  // =====================================================

  const rawRows: StartStopApiItem[] = Array.isArray(response?.data)
    ? response.data
    : [];

  const reportsData: StopReportData[] = rawRows.map((item) => ({
    id: item.Id,
    assetId: item.AssetId ?? "",

    startDate: item.StartDate
      ? new Date(item.StartDate).toLocaleDateString("en-GB")
      : "",

    startTime: item.StartTime ?? "",

    startLocation: item.StartLocation ?? "",

    event: item.Event ?? "",

    endDate: item.EndDate
      ? new Date(item.EndDate).toLocaleDateString("en-GB")
      : "",

    endTime: item.EndTime ?? "",

    endLocation: item.EndLocation ?? "",

    duration: item.Duration ?? "",

    maxSpeedLocation: item.MaxSpeedLocation ?? "",

    driverName: item.DriverName ?? "",
  }));

  console.log("Start-STOP REPORT DATA:", reportsData);

  // =====================================================
  // GENERATE REPORT
  // =====================================================

  const handleGenerate = (filters: ReportFilterValues) => {
    setAssetId(String(filters.assetId));
    setStartDate(filters.fromDate ? new Date(filters.fromDate) : undefined);
    setEndDate(filters.toDate ? new Date(filters.toDate) : undefined);

    console.log({
      assetId,
      startDate,
      endDate,
      filters,
    });
  };

  // =====================================================
  // CSV EXPORT
  // =====================================================

  const handleExport = () => {
    if (!reportsData.length) {
      return;
    }

    const headers = [
      "Sr No",
      "Asset ID",
      "Start Date",
      "Start Time",
      "Start Location",
      "Event",
      "End Date",
      "End Time",
      "End Location",
      "Duration",
      "Max Speed Location",
      "Driver Name",
    ];

    const csvRows = reportsData.map((item, index) =>
      [
        index + 1,
        item.assetId,
        item.startDate,
        item.startTime,
        item.startLocation,
        item.event,
        item.endDate,
        item.endTime,
        item.endLocation,
        item.duration,
        item.maxSpeedLocation,
        item.driverName,
      ]
        .map((value) => `"${String(value ?? "").replace(/"/g, '""')}"`)
        .join(","),
    );

    const csvContent = [
      headers.map((header) => `"${header}"`).join(","),
      ...csvRows,
    ].join("\n");

    const blob = new Blob([csvContent], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;
    link.download = "Stop_Report.csv";

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);
  };

  // =====================================================
  // PDF EXPORT
  // =====================================================

  const handlePdfExport = () => {
    if (!reportsData.length) {
      return;
    }

    const doc = new jsPDF("landscape");

    doc.setFontSize(16);
    doc.text("Stop Report", 14, 15);

    autoTable(doc, {
      startY: 25,

      head: [
        [
          "Sr No",
          "Asset ID",
          "Start Date",
          "Start Time",
          "Start Location",
          "Event",
          "End Date",
          "End Time",
          "End Location",
          "Duration",
          "Max Speed Location",
          "Driver Name",
        ],
      ],

      body: reportsData.map((item, index) => [
        index + 1,
        item.assetId,
        item.startDate,
        item.startTime,
        item.startLocation,
        item.event,
        item.endDate,
        item.endTime,
        item.endLocation,
        item.duration,
        item.maxSpeedLocation,
        item.driverName,
      ]),

      theme: "grid",

      styles: {
        fontSize: 7,
        cellPadding: 2.5,
        overflow: "linebreak",
      },

      headStyles: {
        fontSize: 7,
        fontStyle: "bold",
        halign: "center",
      },
    });

    doc.save("Stop_Report.pdf");
  };

  // =====================================================
  // TABLE CLASSES
  // =====================================================

  const headerClass =
    "whitespace-nowrap px-1 py-3 text-center text-[9px] font-medium uppercase text-gray-500 dark:text-gray-400";

  const cellClass =
    "px-2 py-3 text-center text-xs leading-tight break-words text-gray-600 dark:text-gray-400";

  // =====================================================
  // LOADING
  // =====================================================

  if (isLoading) {
    return (
      <div className="w-full min-w-0 overflow-hidden p-4 md:p-6">

        <div className="mb-6">
          <h1 className="text-2xl font-semibold text-gray-800 dark:text-white">
            Stop Report
          </h1>

          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Generate stop report
          </p>
        </div>

        <ReportFilter reportSection onGenerate={handleGenerate} />

        <div className="mt-6 rounded-2xl border border-gray-200 bg-white p-8 text-center dark:border-gray-800 dark:bg-white/[0.03]">
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Loading stop reports...
          </p>
        </div>

      </div>
    );
  }

  // =====================================================
  // ERROR
  // =====================================================

  if (isError) {
    return (
      <div className="w-full min-w-0 overflow-hidden p-4 md:p-6">

        <div className="mb-6">
          <h1 className="text-2xl font-semibold text-gray-800 dark:text-white">
            Stop Report
          </h1>

          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Generate stop report
          </p>
        </div>

        <ReportFilter reportSection onGenerate={handleGenerate} />

        <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-6 text-center dark:border-red-900/50 dark:bg-red-500/10">

          <p className="text-sm font-medium text-red-600 dark:text-red-400">
            Failed to load stop reports.
          </p>

          <p className="mt-1 text-xs text-red-500 dark:text-red-400">
            {error instanceof Error
              ? error.message
              : "Something went wrong while fetching the data."}
          </p>

        </div>

      </div>
    );
  }

  // =====================================================
  // UI
  // =====================================================

  return (
    <div className="w-full min-w-0 overflow-hidden p-4 md:p-6">

      {/* PAGE HEADER */}

      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-gray-800 dark:text-white">
          Start Stop Report
        </h1>

        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          Generate stop report
        </p>
      </div>

      {/* FILTER */}

      <ReportFilter reportSection onGenerate={handleGenerate} />

      {/* TABLE CARD */}

      <div className="mt-6 w-full min-w-0 overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03]">

        {/* TABLE HEADER */}

        <div className="flex w-full min-w-0 items-center justify-between gap-4 border-b border-gray-200 px-4 py-4 dark:border-gray-800 md:px-5">

          <h2 className="min-w-0 text-lg font-semibold text-gray-800 dark:text-white">
            Start Stop Report Records
          </h2>

          <div className="flex shrink-0 items-center gap-2 md:gap-3">

            {/* PDF */}

            <button
              type="button"
              onClick={handlePdfExport}
              disabled={!reportsData.length}
              className="inline-flex h-10 items-center justify-center rounded-lg bg-red-400 px-3 text-xs font-medium text-white transition hover:bg-red-300 disabled:cursor-not-allowed disabled:opacity-50 md:px-4 md:text-sm"
            >
              Export PDF
            </button>

            {/* CSV */}

            <button
              type="button"
              onClick={handleExport}
              disabled={!reportsData.length}
              className="inline-flex h-10 items-center justify-center rounded-lg border border-gray-300 bg-white px-3 text-xs font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300 dark:hover:bg-gray-800 md:px-4 md:text-sm"
            >
              Export CSV
            </button>

          </div>

        </div>

        {/* TABLE */}

        <div className="w-full min-w-0 overflow-hidden">

          <table className="w-full table-auto border-collapse">

            {/* TABLE HEADER */}

            <thead>

              <tr className="border-b border-gray-200 dark:border-gray-800">

                <th className={headerClass}>Sr No</th>
                <th className={headerClass}>Asset ID</th>
                <th className={headerClass}>Start Date</th>
                <th className={headerClass}>Start Time</th>
                <th className={headerClass}>Start Location</th>
                <th className={headerClass}>Event</th>
                <th className={headerClass}>End Date</th>
                <th className={headerClass}>End Time</th>
                <th className={headerClass}>End Location</th>
                <th className={headerClass}>Duration</th>
                <th className={headerClass}>Max Speed Location</th>
                <th className={headerClass}>Driver Name</th>

              </tr>

            </thead>

            {/* TABLE BODY */}

            <tbody>

              {reportsData.length > 0 ? (

                reportsData.map((item, index) => (

                  <tr
                    key={item.id ?? `${item.assetId}-${index}`}
                    className="border-b border-gray-100 dark:border-gray-800"
                  >

                    {/* SR NO */}

                    <td className={cellClass}>
                      {index + 1}
                    </td>

                    {/* ASSET ID */}

                    <td
                      className={`${cellClass} font-medium text-gray-800 dark:text-white`}
                    >
                      {item.assetId}
                    </td>

                    {/* START DATE */}

                    <td className={cellClass}>
                      {item.startDate}
                    </td>

                    {/* START TIME */}

                    <td className={cellClass}>
                      {item.startTime}
                    </td>

                    {/* START LOCATION */}

                    <td className={cellClass}>
                      {item.startLocation}
                    </td>

                    {/* EVENT */}

                    <td className="px-2 py-3 text-center">

                      <span className="inline-flex max-w-full rounded-full bg-blue-50 px-2 py-1 text-[10px] font-medium leading-tight text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
                        {item.event}
                      </span>

                    </td>

                    {/* END DATE */}

                    <td className={cellClass}>
                      {item.endDate}
                    </td>

                    {/* END TIME */}

                    <td className={cellClass}>
                      {item.endTime}
                    </td>

                    {/* END LOCATION */}

                    <td className={cellClass}>
                      {item.endLocation}
                    </td>

                    {/* DURATION */}

                    <td
                      className={`${cellClass} font-medium text-gray-800 dark:text-white`}
                    >
                      {item.duration}
                    </td>

                    {/* MAX SPEED LOCATION */}

                    <td className={cellClass}>
                      {item.maxSpeedLocation}
                    </td>

                    {/* DRIVER NAME */}

                    <td
                      className={`${cellClass} font-medium text-gray-800 dark:text-white`}
                    >
                      {item.driverName}
                    </td>

                  </tr>

                ))

              ) : (

                <tr>

                  <td
                    colSpan={12}
                    className="px-4 py-10 text-center text-sm text-gray-500 dark:text-gray-400"
                  >
                    No stop report records found.
                  </td>

                </tr>

              )}

            </tbody>

          </table>

        </div>

      </div>

    </div>
  );
};

export default StartStopReport;