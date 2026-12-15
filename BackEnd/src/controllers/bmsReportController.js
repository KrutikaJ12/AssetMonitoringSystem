const bmsReportService = require("../services/bmsReportService");
const  {validateDailySummaryQuery}  = require("../utils/reportQueryValidation");
// GET /api/reports/bms-summary
exports.getBmsSummaryReport = async (req, res) => {
  try {
    const data = await bmsReportService.fetchBmsSummaryReport({
      auth: req.auth,
      user: req.user,
      query: req.query,
    });

    res.set("Cache-Control", "no-store, no-cache, must-revalidate, private");

    return res.status(200).json({
      success: true,
      count: data.length,
      data,
    });
  } catch (error) {
    const status = error.statusCode || 500;
    console.error("Error fetching BMS Summary Report:", error);
    return res.status(status).json({
      success: false,
      message: error.message || "Failed to fetch BMS summary report.",
    });
  }
};

// GET /api/reports/bms-cell
exports.getBmsCellReport = async (req, res) => {
  try {
    const { cellReadings, temperatureReadings } =
      await bmsReportService.fetchBmsCellReport({
        auth: req.auth,
        user: req.user,
        query: req.query,
      });

    res.set("Cache-Control", "no-store, no-cache, must-revalidate, private");

    return res.status(200).json({
      success: true,
      cellCount: cellReadings.length,
      temperatureCount: temperatureReadings.length,
      data: {
        cellReadings,
        temperatureReadings,
      },
    });
  } catch (error) {
    const status = error.statusCode || 500;
    console.error("Error fetching BMS Cell Report:", error);
    return res.status(status).json({
      success: false,
      message: error.message || "Failed to fetch BMS cell report.",
    });
  }
};

// GET /api/reports/bms-daily-summary
exports.getDailySummary = async (req, res) => {
  const abortController = new AbortController();
  const abort = () => abortController.abort();

  req.once("aborted", abort);

  try {
    const customerId = req.auth.customerId;
   console.log( "Daily Summary Query:", req.query)
    const query = validateDailySummaryQuery(req.query);

    const data = await bmsReportService.getDailyEvBatterySummary(
      customerId,
      query,
      abortController.signal
    );

    res.set("Cache-Control", "no-store, no-cache, must-revalidate, private");

    return res.status(200).json({
      success: true,
      ...data,
    });
  } catch (error) {
    const status = error.statusCode || 500;

    console.error("Error fetching BMS Daily Summary Report:", error);

    return res.status(status).json({
      success: false,
      message: error.message || "Failed to fetch BMS daily summary report.",
    });
  } finally {
    req.off("aborted", abort);
  }
};
