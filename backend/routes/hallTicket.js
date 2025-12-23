const express = require('express');
const router = express.Router();

const hallTicketController = require('../controllers/hallTicketController');
const auth = require('../middleware/auth');

// ========== PUBLIC ROUTES (No Auth) ==========
// Verify hall ticket by ticketId - PUBLIC for QR scan
router.get('/verify/:ticketId', hallTicketController.verifyTicketById);

// ========== AUTHENTICATED ROUTES ==========

// Get my hall tickets (for logged-in student)
router.get('/my-tickets', auth, hallTicketController.getMyHallTickets);

// Generate hall ticket for logged-in student
router.post('/generate-my-ticket', auth, hallTicketController.generateMyHallTicket);

// All routes below require authentication
router.use(auth);

// Generate hall tickets (Seating Manager/Admin only)
router.post('/generate', hallTicketController.generateHallTickets);
// Generate hall tickets in bulk for an exam (from allocations)
router.post('/generate-bulk', hallTicketController.generateBulkHallTickets);
// Generate and email selected students' hall tickets
router.post('/generate-and-email', hallTicketController.generateAndEmail);

// Get hall ticket for a specific student and exam
router.get('/student/:studentId/:examId', hallTicketController.getStudentHallTicket);

// Get all hall tickets for a student
router.get('/student/:studentId', hallTicketController.getStudentHallTickets);

// Get all hall tickets for an exam
router.get('/exam/:examId', hallTicketController.getExamHallTickets);

// Mark hall ticket as downloaded
router.post('/download/:id', hallTicketController.markDownloaded);

// Verify QR code (Invigilator use)
router.post('/verify-qr', hallTicketController.verifyQR);

// Get seating chart for a specific hall
router.get('/seating-chart/:examId/:hallId', hallTicketController.getSeatingChart);

// Get all seating charts for an exam
router.get('/seating-chart/:examId', hallTicketController.getAllSeatingCharts);

// Export seating chart as PDF (Invigilator copy)
router.get('/seating-chart/:examId/export/pdf', hallTicketController.exportSeatingChartPDF);

// Export seating chart as CSV/Excel
router.get('/seating-chart/:examId/export/csv', hallTicketController.exportSeatingChartCSV);

// Get seating chart data (JSON preview)
router.get('/seating-chart/:examId/data', hallTicketController.getSeatingChartData);

// Download hall ticket PDF
router.get('/download/:ticketId', hallTicketController.downloadHallTicket);

// Regenerate hall ticket (Admin only)
router.post('/regenerate/:ticketId', hallTicketController.regenerateHallTicket);

// Bulk email hall tickets
router.post('/bulk-email', hallTicketController.bulkEmailHallTickets);

// Send email for a single hall ticket
router.post('/send-email', hallTicketController.sendSingleEmail);

// Get hall ticket status
router.get('/status/:studentId/:examId', hallTicketController.getHallTicketStatus);

module.exports = router;
