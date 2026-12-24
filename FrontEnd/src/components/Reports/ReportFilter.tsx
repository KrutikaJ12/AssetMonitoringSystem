import { useState } from "react";
import DatePicker from "../form/date-picker";
interface ReportFilterValues {
  assetId: number;
  fromDate: string;
  toDate: string;
  reportType: "day" | "week" | "month";
}
interface ReportFilterProps {
  showSpeedLimit?: boolean;
  showReportType?: boolean;
  reportSection?: boolean;
  onGenerate?: (filters: ReportFilterValues) => void;
}

const ReportFilter = ({
  showSpeedLimit = false,
  showReportType = false,
  onGenerate = () => {},
  reportSection = false
}: ReportFilterProps) => {
  const [assetId, setAssetId] = useState("");
  const [reportType, setReportType] = useState<"day" | "week" | "month">("day");
  const [startDate, setStartDate] = useState<Date | undefined>();
  const [endDate, setEndDate] = useState<Date | undefined>();
  const [speedLimit, setSpeedLimit] = useState("");
  const currentYear = new Date().getFullYear();
  const currentDate = new Date();
  const [selectedYear, setSelectedYear] = useState(
    String(currentDate.getFullYear()),
  );
  const [selectedMonth, setSelectedMonth] = useState(
    String(currentDate.getMonth() + 1),
  );
  const years = Array.from(
    { length: 3 },
    (_, index) => currentYear - 2 + index,
  );
 
  // const getWeekStartDate = () => {
  //   if (!startDate) return undefined;

  //   const date = new Date(startDate);
  //   const weekNumber = Number(selectedWeek);

  //   date.setDate(date.getDate() + (weekNumber - 1) * 7);

  //   return date;
  // };

  // const getWeekEndDate = () => {
  //   const weekStart = getWeekStartDate();

  //   if (!weekStart) return undefined;

  //   const date = new Date(weekStart);
  //   date.setDate(date.getDate() + 6);

  //   return date;
  // };
  const getWeekEndDate = () => {
    if (!startDate) return undefined;

    const date = new Date(startDate);
    date.setDate(date.getDate() + 6);
    setEndDate(date);
    return date;
  };
  const formatDisplayDate = (date?: Date) => {
    if (!date) return "";

    const day = String(date.getDate()).padStart(2, "0");
    const month = String(date.getMonth() + 1).padStart(2, "0");
    // const year = String(date.getFullYear()).slice(-2);
    const year = date.getFullYear();
    return `${year}-${month}-${day}`;
  };
  const handleReportTypeChange = (value: "day" | "week" | "month") => {
    setReportType(value);

    if (value === "month") {
      const currentDate = new Date();

      setSelectedYear(String(currentDate.getFullYear()));
      setSelectedMonth(String(currentDate.getMonth() + 1));
    } else {
      setSelectedYear("");
      setSelectedMonth("");
    }
  };
  const handleGenerate = () => {
    if (!assetId) {
      return;
    }

    let fromDate = "";
    let toDate = "";

    // Day-wise
    if (reportType === "day") {
      if (!startDate || !endDate) {
        return;
      }

      fromDate = formatDisplayDate(startDate);
      toDate = formatDisplayDate(endDate);
    }

    // Weekly
    if (reportType === "week") {
      if (!startDate) {
        return;
      }

      const weekEnd = getWeekEndDate();

      if (!weekEnd) return;

      fromDate = formatDisplayDate(startDate);
      toDate = formatDisplayDate(weekEnd);
    }

    // Monthly
    if (reportType === "month") {
      if (!selectedYear || !selectedMonth) {
        return;
      }

      const year = Number(selectedYear);
      const month = Number(selectedMonth);

      const monthStart = new Date(year, month - 1, 1);
      const monthEnd = new Date(year, month, 0);

      fromDate = formatDisplayDate(monthStart);
      toDate = formatDisplayDate(monthEnd);
    }

    console.log({
      assetId: Number(assetId),
      reportType,
      fromDate,
      toDate,
    });

    onGenerate({
      assetId: Number(assetId),
      fromDate,
      toDate,
      reportType,
    });
  };
 console.log(showReportType,showReportType,reportType,"reportSection")
 console.log((showReportType && reportType !== "month") || reportSection)
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-white/[0.03]">
      <div
        className={` grid grid-cols-1 gap-4 lg:items-start ${
          showSpeedLimit && showReportType
            ? "lg:grid-cols-6"
            : showSpeedLimit || showReportType
              ? "lg:grid-cols-5"
              : "lg:grid-cols-4"
        }`}
      >
        {/* Report Type */}
        {showReportType && (
          <div className="w-full">
            <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
              Report Type
            </label>

            <select
              value={reportType}
              onChange={(e) => {
                handleReportTypeChange(
                  e.target.value as "day" | "week" | "month",
                );
                setAssetId("");
              }}
              className="mb-3 h-11 w-full cursor-pointer rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-800 outline-none focus:border-brand-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
            >
              <option value="day">Day-wise</option>
              <option value="week">Weekly</option>
              <option value="month">Monthly</option>
            </select>
          </div>
        )}
        {showReportType && reportType === "month" && (
          <>
            <div className="w-full">
              <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                Year
              </label>

              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(e.target.value)}
                className="mb-5 h-11 w-full cursor-pointer rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-800 outline-none focus:border-brand-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
              >
                <option value="">Select year</option>

                {years.map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>
            </div>

            <div className="w-full">
              <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                Month
              </label>

              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="mb-3 h-11 w-full cursor-pointer rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-800 outline-none focus:border-brand-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
              >
                <option value="">Select month</option>
                <option value="1">January</option>
                <option value="2">February</option>
                <option value="3">March</option>
                <option value="4">April</option>
                <option value="5">May</option>
                <option value="6">June</option>
                <option value="7">July</option>
                <option value="8">August</option>
                <option value="9">September</option>
                <option value="10">October</option>
                <option value="11">November</option>
                <option value="12">December</option>
              </select>
            </div>
          </>
        )}
        {/* Asset ID */}
        <div className="w-full">
          <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
            Asset ID
          </label>

          <select
            value={assetId}
            onChange={(e) => setAssetId(e.target.value)}
            className="mb-3 h-11 w-full cursor-pointer rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-800 outline-none focus:border-brand-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
          >
            <option value="">Select Asset ID</option>
            <option value="2">FL001</option>
            <option value="3">FL002</option>
            <option value="4">EFL001</option>
            <option value="5">EFL002</option>
            <option value="6">DFL001</option>
            <option value="7">EX001</option>
            <option value="8">BL001</option>
          </select>
        </div>

        {/* Start Date */}
        { ((showReportType && reportType !== "month") || reportSection)  && (
          <div className="w-full">
            <DatePicker
              id="start-date"
              label="From"
              placeholder="Start date"
              mode="single"
              onChange={(dates) => {
                const selectedDate = dates[0];

                setStartDate(selectedDate);

                if (reportType === "week" && selectedDate) {
                  const endDate = new Date(selectedDate);
                  endDate.setDate(endDate.getDate() + 6);

                  setEndDate(endDate);
                }
              }}
            />
          </div>
        )}
        {reportType === "week" && (
          <div className="w-full">
            <DatePicker
              id="end-date"
              label="To Date"
              placeholder="End date"
              mode="single"
              defaultDate={endDate}
              disabled
            />
          </div>
        )}
        {/* End Date */}
        {reportType === "day" && (
          <div className="w-full">
            <DatePicker
              id="end-date"
              label="To"
              placeholder="End date"
              mode="single"
              onChange={(dates) => setEndDate(dates[0])}
            />
          </div>
        )}

        {/* Speed Limit - ONLY SPEED VIOLATION REPORT */}
        {showSpeedLimit && (
          <div className="w-full">
            <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
              Speed Limit
            </label>

            <input
              type="number"
              min="0"
              value={speedLimit}
              onChange={(e) => setSpeedLimit(e.target.value)}
              placeholder="Enter Speed Limit"
              className="mb-5 h-11 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-800 outline-none focus:border-brand-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white dark:placeholder:text-gray-500"
            />
          </div>
        )}

        {/* Generate Button */}
        <div className="w-full">
          <label className="mb-2 block text-sm font-medium text-white dark:text-gray-300">
            Asset ID
          </label>
          <button
            type="button"
            onClick={handleGenerate}
            className="mb-5 h-11 w-full rounded-lg bg-red-400 px-6 text-sm font-medium text-white transition hover:bg-red-300"
          >
            Generate
          </button>
        </div>
      </div>
    </div>
  );
};

export default ReportFilter;
