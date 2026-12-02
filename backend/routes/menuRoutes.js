const express = require("express");
const menuController = require("../controllers/menuController");
const { authenticate, requireRole } = require("../middleware/auth");

const router = express.Router();

router.get("/weekly", authenticate, menuController.getWeeklyMenu);
router.get("/today", authenticate, menuController.getTodayMenu);
router.put("/:day/:mealType", authenticate, requireRole("admin"), menuController.updateMenuSlot);

module.exports = router;
