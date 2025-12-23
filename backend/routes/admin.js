const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/authMiddleware");
const roleMiddleware = require("../middleware/roleMiddleware");
const adminController = require("../controllers/adminController");

router.get("/dashboard", authMiddleware, roleMiddleware(["admin"]), adminController.getDashboard);
router.post('/grant-role', authMiddleware, roleMiddleware(['admin']), adminController.grantRole);

module.exports = router;
