const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/authMiddleware");
const roleMiddleware = require("../middleware/roleMiddleware");
const seatingController = require("../controllers/seatingController");

// Development convenience: allow admin role to access seating endpoints when not in production
const seatingAllowedRoles = process.env.NODE_ENV === 'production' ? ['seating'] : ['seating', 'admin'];

router.get("/dashboard", authMiddleware, roleMiddleware(seatingAllowedRoles), seatingController.getDashboard);

// Get summary statistics
router.get('/summary', authMiddleware, roleMiddleware(seatingAllowedRoles), seatingController.getSummary);

// Save seating dataset (overwrites previous)
router.post('/save', authMiddleware, roleMiddleware(seatingAllowedRoles), seatingController.saveSeating);

// Load seating dataset
router.get('/load', authMiddleware, roleMiddleware(seatingAllowedRoles), seatingController.loadSeating);

// Send hall-ticket email for a student
router.post('/send', authMiddleware, roleMiddleware(seatingAllowedRoles), seatingController.sendHallTicketEmail);

// Export seating data
router.get('/export/pdf/:examId', authMiddleware, roleMiddleware(seatingAllowedRoles), seatingController.exportPDF);
router.get('/export/csv/:examId', authMiddleware, roleMiddleware(seatingAllowedRoles), seatingController.exportCSV);

// SEATING ALLOCATION ENDPOINTS
// Allocate seating for an exam (ONLY PAID STUDENTS)
router.post('/allocate', authMiddleware, roleMiddleware(seatingAllowedRoles), seatingController.allocateSeating);

// Get seating allocations for an exam
router.get('/exam/:examId', authMiddleware, seatingController.getExamSeating);

// Get seating allocation for a specific student
router.get('/student/:studentId/:examId', authMiddleware, seatingController.getStudentSeating);

// Check student eligibility for seating
router.get('/eligibility/:studentId/:examId', authMiddleware, seatingController.checkEligibility);

// Reallocate student to different seat
router.put('/reallocate', authMiddleware, roleMiddleware(seatingAllowedRoles), seatingController.reallocateStudent);

// Clear seating allocations for an exam
router.delete('/exam/:examId', authMiddleware, roleMiddleware(seatingAllowedRoles), seatingController.clearExamSeating);

// Get hall-wise seating chart (for invigilators)
router.get('/chart/:examId/:hallId?', authMiddleware, seatingController.getSeatingChart);

module.exports = router;
