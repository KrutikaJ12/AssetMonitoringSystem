const express = require("express");
const router = express.Router();
const authenticateToken = require("../middleware/authenticateToken");
const {
  getBmsSummaryReport,
  getBmsCellReport,
} = require("../controllers/bmsReportController");

router.get("/bms-summary", authenticateToken, getBmsSummaryReport);
router.get("/bms-cell", authenticateToken, getBmsCellReport);

module.exports = router;