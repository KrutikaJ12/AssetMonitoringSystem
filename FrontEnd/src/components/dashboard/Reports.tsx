import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "../ui/table";
import { SectionCard } from "../cards/SectionCard";
import { useState } from "react";
import { Download } from "lucide-react";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { useAuth } from "../../hooks/useAuth";
import { Link, useLocation, useSearchParams } from "react-router";
import ReportFilter from "../Reports/ReportFilter";
import {
  useAssetReportDetails,
  useAssetSummaryReports,
} from "../../hooks/useReports";

interface Reports {
  siteName: string;
  vehicaleNo: string;
  startDate: string;
  endDate: string;
  duration: string;
}


interface ReportFilters {
  assetId: number;
  fromDate: string;
  toDate: string;
  reportType: "day" | "week" | "month";
}

interface ReportFilters {
  assetId: number;
  fromDate: string;
  toDate: string;
  reportType: "day" | "week" | "month";
}

// =======================================================
const formatDisplayDate = (date?: Date | string) => {
  if (!date) return "";

  const parsedDate = date instanceof Date ? date : new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "";
  }

  const day = String(parsedDate.getDate()).padStart(2, "0");
  const month = String(parsedDate.getMonth() + 1).padStart(2, "0");
  const year = parsedDate.getFullYear();

  return `${year}-${month}-${day}`;
};
const Reports = () => {
  const [reportFilters, setReportFilters] = useState<{
    assetId: number;
    fromDate: string;
    toDate: string;
    reportType: "day" | "week" | "month";
  } | null>(null);
  // Displays the heading based on the selected report type.
  const location = useLocation();

  const { hasPermission } = useAuth();
const {
  mutate: generateAssetSummary,
  data: reportsResponse,
} = useAssetSummaryReports();

const reportsData = reportsResponse?.data ?? [];

  const [searchParams] = useSearchParams();

  const params = {
    assetId: Number(searchParams.get("assetId")),
    fromDate: searchParams.get("fromDate") || "",
    toDate: searchParams.get("toDate") || "",
    reportType: searchParams.get("reportType") as "day" | "week" | "month",
  };
  // ================= xL EXPORT FUNCTION =================
  const handleExport = () => {
    const headers = [
      "Site Name",
      "Asset ID",
      "Start Date",
      "End Date",
      "Working Hours",
      "Fuel Consumption",
    ];

    const csvData = reportsData
      .map((item) =>
        [
          item.SiteName,
          item.AssetCode,
          item.StartDate,
          item.EndDate,
          item.WorkingHours,
          item.FuelConsumedLitres ?? "-",
        ].join(","),
      )
      .join("\n");

    const blob = new Blob([[headers.join(","), csvData].join("\n")], {
      type: "text/csv",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "reports_data.csv";
    link.click();

    URL.revokeObjectURL(url);
  };
  // ================= PDF EXPORT FUNCTION =================
  const handlePdfExport = () => {
    const doc = new jsPDF();

    doc.setFontSize(16);
    doc.text("Vehicle Reports", 14, 15);

    autoTable(doc, {
      startY: 25,
      head: [
        [
          "Site Name",
          "Asset ID",
          "Start Date",
          "End Date",
          "Working Hours",
          "Fuel Consumption",
        ],
      ],
      body: reportsData.map((item) => [
        item.SiteName,
        item.AssetCode,
        item.StartDate,
        item.EndDate,
        item.WorkingHours,
        item.FuelConsumedLitres ?? "-",
      ]),
      theme: "grid",
    });

    doc.save("Vehicle_Reports.pdf");
  };
  const { data } = useAssetReportDetails(params);
  const handleGenerate = (filters: ReportFilters) => {
    setReportFilters(filters);
    generateAssetSummary(filters);
  };
  console.log("reports", reportsData, data);
  const reportHeading =
    location.pathname === "/admin/reports/daily-usage"
      ? "Assets Daily Usage Reports"
      : "Assets Summary Reports";

  return (
    <div>
      {/*Displays the selected report heading at the top of the Reports page.*/}
      <h1 className="mb-5 ml-3 text-2xl font-semibold text-gray-800 dark:text-white">
        {reportHeading}
      </h1>
      {/* <div className="flex w-full gap-5">
        <div className="flex flex-col gap-1  ml-3">
          <label>Asset ID:</label>
          <input
            placeholder="Asset ID"
            className="border h-10 rounded-lg pl-2"
          />
        </div>
        <DatePicker
          id="start-date"
          label="From"
          placeholder="Start date"
          mode="single"
          onChange={(dates) => setStartDate(dates[0])}
        />

        <DatePicker
          id="end-date"
          label="To"
          placeholder="End date"
          mode="single"
          onChange={(dates) => setEndDate(dates[0])}
        />
        <Button className="h-11 mt-6 " >
          Generate
        </Button>
      </div> */}
      <ReportFilter showReportType onGenerate={handleGenerate} />
      <div className=" mt-6">
        <SectionCard title="Asset Reports">
          <div className="mb-5 flex justify-start gap-6">
            {hasPermission("REPORT_EXPORT") && (
              <button
                onClick={handleExport}
                className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-white/[0.03] dark:text-gray-400 transition"
              >
                <Download size={16} />
                Export
              </button>
            )}

            {hasPermission("REPORT_EXPORT") && (
              <button
                onClick={handlePdfExport}
                className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-white/[0.03] dark:text-gray-400 transition"
              >
                <Download size={16} />
                Pdf
              </button>
            )}
          </div>

          <div className="max-w-full overflow-x-auto">
            <Table>
              {/* Table Header */}
              <TableHeader className="border-gray-100 dark:border-gray-800 border-y">
                <TableRow>
                  <TableCell
                    isHeader
                    className="py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400"
                  >
                    Site Name
                  </TableCell>
                  <TableCell
                    isHeader
                    className="py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400"
                  >
                    Asset ID
                  </TableCell>
                  <TableCell
                    isHeader
                    className="py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400"
                  >
                    Start Date
                  </TableCell>
                  <TableCell
                    isHeader
                    className="py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400"
                  >
                    End Date
                  </TableCell>
                  <TableCell
                    isHeader
                    className="py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400"
                  >
                    Working Hours
                  </TableCell>
                  <TableCell
                    isHeader
                    className="py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400"
                  >
                    Fuel Consumption
                  </TableCell>
                  {/* <TableCell
                  isHeader
                  className="py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400"
                >
                  Fuel Consumption
                </TableCell>
                <TableCell
                  isHeader
                  className="py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400"
                >
                  Utilization
                </TableCell>
                <TableCell
                  isHeader
                  className="py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400"
                >
                  View
                </TableCell> */}
                </TableRow>
              </TableHeader>

              {/* Table Body */}

              <TableBody className="divide-y divide-gray-100 dark:divide-gray-800">
                {reportsData.map((data) => (
                  <TableRow key={`${data.AssetID}-${data.StartDate}`}>
                    {/* <TableCell className="py-3"> */}
                    {/* <div className="flex items-center gap-3">
                      {/* <div className="h-[50px] w-[50px] overflow-hidden rounded-md">
                      <img
                        src={site.image}
                        className="h-[50px] w-[50px]"
                        alt={site.name}
                      />
                    </div> */}
                    {/* </div>  */}
                    {/* </TableCell> */}
                    <TableCell className="py-3 text-gray-500 text-theme-sm dark:text-gray-400">
                      {data.SiteName}
                    </TableCell>
                    <TableCell className="py-3 text-theme-sm">
                      <Link
                        to={`/admin/reports/asset-details?assetId=${data.AssetID}&fromDate=${reportFilters?.fromDate}&toDate=${reportFilters?.toDate}&reportType=${reportFilters?.reportType}`}
                        className="font-medium text-blue-600 hover:text-blue-800 hover:underline"
                      >
                        {data.AssetCode}
                      </Link>
                    </TableCell>
                    <TableCell className="py-3 text-gray-500 text-theme-sm dark:text-gray-400">
                      {formatDisplayDate(data.StartDate)}
                    </TableCell>
                    <TableCell className="py-3 text-gray-500 text-theme-sm dark:text-gray-400">
                      {formatDisplayDate(data.EndDate)}
                    </TableCell>
                    <TableCell className="py-3 text-gray-500 text-theme-sm dark:text-gray-400">
                      {data.WorkingHours}
                    </TableCell>
                    <TableCell className="py-3 text-gray-500 text-theme-sm dark:text-gray-400">
                      {data.FuelConsumedLitres || "-"}
                    </TableCell>
                    {/* <TableCell className="py-3 text-gray-500 text-theme-sm dark:text-gray-400">
                    <Badge
                      size="sm"
                      color={
                        site.status === "Active"
                          ? "success"
                          : site.status === "Maintenance"
                            ? "warning"
                            : "error"
                      }
                    >
                      {site.status}
                    </Badge>
                  </TableCell> */}
                    {/* <TableCell className="py-3 text-gray-500 text-theme-sm dark:text-gray-400">
                    <Eye />
                  </TableCell> */}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </SectionCard>
      </div>
    </div>
  );
};

export default Reports;
