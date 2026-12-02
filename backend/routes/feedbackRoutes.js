const express = require("express");
const feedbackController = require("../controllers/feedbackController");
const { authenticate, requireRole } = require("../middleware/auth");

const router = express.Router();

router.get("/", authenticate, feedbackController.listFeedback);
router.post("/", authenticate, requireRole("student"), feedbackController.createFeedback);
router.patch("/:id/status", authenticate, requireRole("admin"), feedbackController.updateFeedbackStatus);
router.get("/export", authenticate, requireRole("admin"), feedbackController.exportFeedbackCsv);

module.exports = router;
