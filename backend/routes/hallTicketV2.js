/**
 * Hall Ticket V2 Routes
 * QR-based hall ticket verification system
 * Public verify endpoint + Protected management endpoints
 */
const express = require('express');
const router = express.Router();
const hallTicketV2Controller = require('../controllers/hallTicketV2Controller');
const protect = require('../middleware/authMiddleware');

// =====================================
// PUBLIC ROUTES (No authentication)
// =====================================

/**
 * @route   GET /api/hallticket-v2/verify/:ticketId
 * @desc    Public verification - QR scan lands here
 * @access  Public (Anyone can verify a ticket)
 */
router.get('/verify/:ticketId', hallTicketV2Controller.verifyHallTicket);

// =====================================
// PROTECTED ROUTES (Authentication required)
// =====================================

/**
 * @route   POST /api/hallticket-v2/generate
 * @desc    Generate hall ticket for a student
 * @access  Private (Student/Admin)
 */
router.post('/generate', protect, hallTicketV2Controller.generateHallTicket);

/**
 * @route   GET /api/hallticket-v2/my-tickets
 * @desc    Get all hall tickets for logged-in student
 * @access  Private (Student)
 */
router.get('/my-tickets', protect, hallTicketV2Controller.getMyHallTickets);

/**
 * @route   GET /api/hallticket-v2/ticket/:ticketId
 * @desc    Get single hall ticket for download
 * @access  Private (Owner/Admin)
 */
router.get('/ticket/:ticketId', protect, hallTicketV2Controller.getHallTicketById);

/**
 * @route   POST /api/hallticket-v2/bulk-generate
 * @desc    Bulk generate hall tickets for exam
 * @access  Private (Admin/Seating Manager)
 */
router.post('/bulk-generate', protect, hallTicketV2Controller.bulkGenerateHallTickets);

/**
 * @route   PUT /api/hallticket-v2/update-payment/:ticketId
 * @desc    Update payment status
 * @access  Private (Admin)
 */
router.put('/update-payment/:ticketId', protect, hallTicketV2Controller.updatePaymentStatus);

/**
 * @route   DELETE /api/hallticket-v2/cancel/:ticketId
 * @desc    Cancel a hall ticket
 * @access  Private (Admin)
 */
router.delete('/cancel/:ticketId', protect, hallTicketV2Controller.cancelHallTicket);

/**
 * @route   GET /api/hallticket-v2/exam/:examId
 * @desc    Get all hall tickets for an exam
 * @access  Private (Admin/Seating Manager)
 */
router.get('/exam/:examId', protect, hallTicketV2Controller.getHallTicketsByExam);

module.exports = router;
