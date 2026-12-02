const express = require("express");
const analyticsController = require("../controllers/analyticsController");
const { authenticate, requireRole } = require("../middleware/auth");

const router = express.Router();

router.get("/", authenticate, requireRole("admin"), analyticsController.getAdminAnalytics);

module.exports = router;
