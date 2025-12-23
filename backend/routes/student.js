const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/authMiddleware");
const roleMiddleware = require("../middleware/roleMiddleware");
const studentController = require("../controllers/studentController");

router.get("/dashboard", authMiddleware, roleMiddleware(["student"]), studentController.getDashboard);

module.exports = router;
