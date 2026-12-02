const express = require("express");
const userController = require("../controllers/userController");
const { authenticate, requireRole } = require("../middleware/auth");

const router = express.Router();

router.get("/students", authenticate, requireRole("admin"), userController.listStudents);
router.post("/students", authenticate, requireRole("admin"), userController.createStudent);

module.exports = router;
