const express = require('express');
const router = express.Router();
const paymentController = require('../controllers/paymentController');
const protect = require('../middleware/authMiddleware');

// Check student eligibility for exam payment
// POST /api/payment/check-eligibility
router.post('/check-eligibility', paymentController.checkEligibility);

// Create Razorpay order for exam fee payment
// POST /api/payment/create-order
router.post('/create-order', paymentController.createOrder);

// Verify Razorpay payment signature
// POST /api/payment/verify
router.post('/verify', paymentController.verifyPayment);

// Handle payment failure
// POST /api/payment/failure
router.post('/failure', paymentController.paymentFailure);

// Get payments for authenticated user
// GET /api/payment/my-payments
router.get('/my-payments', protect, paymentController.getMyPayments);

// Get all payments (Admin)
// GET /api/payment/all
router.get('/all', paymentController.getAllPayments);

// Get payment status for student and exam
// GET /api/payment/status/:studentId/:examId
router.get('/status/:studentId/:examId', paymentController.getPaymentStatus);

// Get all payments for an exam (Admin)
// GET /api/payment/exam/:examId
router.get('/exam/:examId', paymentController.getExamPayments);

// Get all payments for a student
// GET /api/payment/student/:studentId
router.get('/student/:studentId', paymentController.getStudentPayments);

// Check bulk payment status
// POST /api/payment/check-bulk
router.post('/check-bulk', paymentController.checkBulkPaymentStatus);

// Get payment reports (Admin)
// GET /api/payment/reports/:examId
router.get('/reports/:examId', paymentController.getPaymentReports);

// Resend payment confirmation email
// POST /api/payment/resend-confirmation/:paymentId
router.post('/resend-confirmation/:paymentId', paymentController.resendPaymentConfirmation);

module.exports = router;
