/**
 * NEW HALL TICKET ROUTES
 * Clean routes - QR contains only URL, data from JWT/DB only
 */

const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const {
  generateHallTicket,
  getMyHallTickets,
  getMyHallTicketById,
  verifyHallTicket,
  getAllHallTickets,
  generateForStudent,
  cancelHallTicket,
  generateBulkHallTickets,
  getHallTicketsByExam
} = require('../controllers/hallTicketNewController');

// ========== PUBLIC ROUTES (No Auth) ==========

// QR Scan Verification - PUBLIC endpoint
router.get('/verify/:ticketId', verifyHallTicket);

// ========== STUDENT ROUTES (Auth Required) ==========

// Generate hall ticket for logged-in student
router.post('/generate', auth, generateHallTicket);

// Get all hall tickets for logged-in student
router.get('/my', auth, getMyHallTickets);

// Get specific hall ticket for logged-in student
router.get('/my/:ticketId', auth, getMyHallTicketById);

// ========== EXAM MANAGER / ADMIN ROUTES ==========

// Get all hall tickets (for exam manager dashboard)
router.get('/all', auth, getAllHallTickets);

// Get hall tickets for specific exam
router.get('/exam/:examId', auth, getHallTicketsByExam);

// Generate hall ticket for specific student (exam manager)
router.post('/generate-for-student', auth, generateForStudent);

// Bulk generate hall tickets with seating allocation
router.post('/generate-bulk', auth, generateBulkHallTickets);

// Cancel hall ticket
router.patch('/:ticketId/cancel', auth, cancelHallTicket);

module.exports = router;
