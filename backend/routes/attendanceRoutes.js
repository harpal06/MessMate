const express = require("express");
const attendanceController = require("../controllers/attendanceController");
const { authenticate, requireRole } = require("../middleware/auth");

const router = express.Router();

router.get("/my", authenticate, requireRole("student"), attendanceController.getMyAttendance);
router.post("/toggle", authenticate, requireRole("student"), attendanceController.toggleAttendance);
router.get("/summary", authenticate, requireRole("admin"), attendanceController.getAttendanceSummary);

module.exports = router;
