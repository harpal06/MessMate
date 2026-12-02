const express = require("express");
const pollController = require("../controllers/pollController");
const { authenticate, requireRole } = require("../middleware/auth");

const router = express.Router();

router.get("/", authenticate, pollController.listPolls);
router.post("/:id/vote", authenticate, requireRole("student"), pollController.voteInPoll);
router.post("/", authenticate, requireRole("admin"), pollController.createPoll);
router.patch("/:id/status", authenticate, requireRole("admin"), pollController.togglePollStatus);
router.delete("/:id", authenticate, requireRole("admin"), pollController.deletePoll);

module.exports = router;
