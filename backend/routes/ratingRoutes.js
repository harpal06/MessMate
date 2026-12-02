const express = require("express");
const ratingController = require("../controllers/ratingController");
const { authenticate, requireRole } = require("../middleware/auth");

const router = express.Router();

router.get("/recent", authenticate, ratingController.getRecentRatings);
router.post("/", authenticate, requireRole("student"), ratingController.submitRating);

module.exports = router;
