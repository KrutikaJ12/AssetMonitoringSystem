const express = require("express");
const router = express.Router();
const authenticateToken = require("../middleware/authenticateToken");
const {
  getBmsSummaryReport,
  getBmsCellReport,
  getDailySummary
} = require("../controllers/bmsReportController");

router.get("/bms-summary", authenticateToken, getBmsSummaryReport);
router.get("/bms-cell", authenticateToken, getBmsCellReport);
router.get("/bms-dailyReportSummary", authenticateToken,getDailySummary);

module.exports = router;