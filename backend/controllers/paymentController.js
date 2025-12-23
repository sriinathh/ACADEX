const Razorpay = require('razorpay');
const crypto = require('crypto');
const Payment = require('../models/Payment');
const Exam = require('../models/Exam');
const User = require('../models/User');
const HallTicket = require('../models/HallTicket');
const SeatingAllocation = require('../models/SeatingAllocation');
const emailService = require('../services/emailService');

// Initialize Razorpay instance
const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET
});

/**
 * Check student eligibility for exam payment
 * POST /api/payment/check-eligibility
 * Body: { examId, studentId }
 */
exports.checkEligibility = async (req, res) => {
  try {
    const { examId, studentId } = req.body;
    
    if (!examId || !studentId) {
      return res.status(400).json({ 
        success: false, 
        message: 'examId and studentId required' 
      });
    }
    
    // Fetch student
    const student = await User.findById(studentId);
    if (!student) {
      return res.status(404).json({ 
        success: false, 
        message: 'Student not found' 
      });
    }
    
    // Fetch exam
    const exam = await Exam.findById(examId);
    if (!exam) {
      return res.status(404).json({ 
        success: false, 
        message: 'Exam not found' 
      });
    }
    
    // Eligibility checks
    const eligibilityChecks = {
      isEligible: true,
      reasons: []
    };
    
    // Check 1: Minimum attendance (75%)
    if (student.attendance < 75) {
      eligibilityChecks.isEligible = false;
      eligibilityChecks.reasons.push(`Low attendance: ${student.attendance}% (minimum 75% required)`);
    }
    
    // Check 2: Minimum credits (check if student has required credits)
    // Assuming detained students have credits < 0 or a specific threshold
    if (student.credits < 0) {
      eligibilityChecks.isEligible = false;
      eligibilityChecks.reasons.push('Student is detained (insufficient credits)');
    }
    
    // Check 3: Already paid
    const existingPayment = await Payment.findOne({ 
      studentId, 
      examId, 
      status: 'PAID' 
    });
    
    if (existingPayment) {
      eligibilityChecks.isEligible = false;
      eligibilityChecks.reasons.push('Payment already completed');
    }
    
    // Check 4: Payment deadline
    if (exam.paymentDeadline && new Date() > new Date(exam.paymentDeadline)) {
      eligibilityChecks.isEligible = false;
      eligibilityChecks.reasons.push('Payment deadline has passed');
    }
    
    return res.json({
      success: true,
      eligible: eligibilityChecks.isEligible,
      reasons: eligibilityChecks.reasons,
      student: {
        name: student.name,
        rollNo: student.rollNo,
        attendance: student.attendance,
        credits: student.credits
      },
      exam: {
        title: exam.title,
        examDate: exam.examDate,
        feeAmount: exam.examFeeAmount,
        paymentDeadline: exam.paymentDeadline
      }
    });
    
  } catch (err) {
    console.error('checkEligibility error:', err);
    return res.status(500).json({ 
      success: false, 
      message: 'Failed to check eligibility',
      error: err.message 
    });
  }
};

/**
 * Create Razorpay order for exam fee payment
 * POST /api/payment/create-order
 * Body: { examId, studentId }
 */
exports.createOrder = async (req, res) => {
  try {
    const { examId, studentId } = req.body;
    
    if (!examId || !studentId) {
      return res.status(400).json({ 
        success: false, 
        message: 'examId and studentId required' 
      });
    }
    
    // Fetch exam details
    const exam = await Exam.findById(examId);
    if (!exam) {
      return res.status(404).json({ 
        success: false, 
        message: 'Exam not found' 
      });
    }
    
    // Skip payment required check - default fee is ₹500
    // This allows payment for any exam
    // if (!exam.paymentRequired || exam.examFeeAmount <= 0) {
    //   return res.status(400).json({
    //     success: false,
    //     message: 'This exam does not require payment'
    //   });
    // }
    
    // Check if payment deadline has passed (if set)
    if (exam.paymentDeadline && new Date() > new Date(exam.paymentDeadline)) {
      return res.status(400).json({
        success: false,
        message: 'Payment deadline has passed'
      });
    }
    
    // Fetch student details
    const student = await User.findById(studentId);
    if (!student) {
      return res.status(404).json({ 
        success: false, 
        message: 'Student not found' 
      });
    }
    
    // ===== ELIGIBILITY CHECKS =====
    
    // Check 1: Student eligibility (attendance, detained status)
    if (student.attendance < 75) {
      return res.status(403).json({
        success: false,
        message: `Ineligible: Low attendance ${student.attendance}% (minimum 75% required)`
      });
    }
    
    if (student.credits < 0) {
      return res.status(403).json({
        success: false,
        message: 'Ineligible: Student is detained (insufficient credits)'
      });
    }
    
    // Check 2: Already paid (duplicate prevention)
    const existingPayment = await Payment.findOne({ 
      studentId, 
      examId, 
      status: 'PAID' 
    });
    
    if (existingPayment) {
      return res.status(400).json({
        success: false,
        message: 'Payment already completed for this exam',
        payment: existingPayment
      });
    }
    
    // Create Razorpay order - Default to ₹500 if exam fee not set
    const DEFAULT_EXAM_FEE = 500;
    const feeAmount = exam.examFeeAmount > 0 ? exam.examFeeAmount : DEFAULT_EXAM_FEE;
    const amount = Math.round(feeAmount * 100); // Convert to paise
    const currency = 'INR';
    
    // Generate short receipt ID (max 40 chars for Razorpay)
    const shortExamId = examId.toString().slice(-8);
    const shortStudentId = studentId.toString().slice(-8);
    const timestamp = Date.now().toString().slice(-8);
    const receiptId = `rcpt_${shortExamId}_${shortStudentId}_${timestamp}`;
    
    const razorpayOrder = await razorpay.orders.create({
      amount,
      currency,
      receipt: receiptId,
      notes: {
        examId: examId.toString(),
        studentId: studentId.toString(),
        examTitle: exam.title,
        studentName: student.name,
        studentRollNo: student.rollNo
      }
    });
    
    // Save payment record in database
    const payment = await Payment.create({
      examId,
      studentId,
      amount: feeAmount,
      currency,
      razorpayOrderId: razorpayOrder.id,
      status: 'PENDING',
      paymentEmail: student.email,
      notes: `Exam fee payment for ${exam.title}`
    });
    
    return res.json({
      success: true,
      message: 'Payment order created successfully',
      order: {
        id: razorpayOrder.id,
        amount: razorpayOrder.amount,
        currency: razorpayOrder.currency
      },
      payment: {
        id: payment._id,
        status: payment.status
      },
      razorpayKeyId: process.env.RAZORPAY_KEY_ID,
      student: {
        name: student.name,
        email: student.email,
        rollNo: student.rollNo
      },
      exam: {
        title: exam.title,
        date: exam.examDate,
        amount: exam.examFeeAmount
      }
    });
    
  } catch (err) {
    console.error('createOrder error:', err);
    return res.status(500).json({ 
      success: false, 
      message: 'Failed to create payment order',
      error: err.message 
    });
  }
};

/**
 * Verify Razorpay payment signature and update payment status
 * POST /api/payment/verify
 * Body: { razorpayOrderId, razorpayPaymentId, razorpaySignature }
 */
exports.verifyPayment = async (req, res) => {
  try {
    const { razorpayOrderId, razorpayPaymentId, razorpaySignature } = req.body;
    
    if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
      return res.status(400).json({ 
        success: false, 
        message: 'Missing payment verification parameters' 
      });
    }
    
    // Find payment record
    const payment = await Payment.findOne({ razorpayOrderId })
      .populate('examId', 'title examDate')
      .populate('studentId', 'name email rollNo');
    
    if (!payment) {
      return res.status(404).json({ 
        success: false, 
        message: 'Payment record not found' 
      });
    }
    
    // Verify signature
    const generatedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpayOrderId}|${razorpayPaymentId}`)
      .digest('hex');
    
    if (generatedSignature !== razorpaySignature) {
      // Signature verification failed - possible tampering
      await payment.markAsFailed('Signature verification failed');
      
      return res.status(400).json({
        success: false,
        message: 'Payment verification failed. Invalid signature.',
        verified: false
      });
    }
    
    // Signature verified - mark payment as successful
    await payment.markAsPaid(razorpayPaymentId, razorpaySignature, 'razorpay');
    
    // Send payment confirmation email
    try {
      await emailService.sendPaymentConfirmation(
        payment,
        payment.studentId,
        payment.examId
      );
    } catch (emailErr) {
      console.error('Failed to send payment confirmation email:', emailErr.message);
      // Don't fail the payment verification if email fails
    }
    
    // Trigger hall ticket generation (async - don't wait)
    setImmediate(async () => {
      try {
        await triggerHallTicketGeneration(payment.examId._id, payment.studentId._id);
      } catch (err) {
        console.error('Failed to trigger hall ticket generation:', err.message);
      }
    });
    
    // Emit real-time notification (if socket.io is available)
    try {
      const io = require('../utils/io').getIo();
      if (io) {
        io.to(`student_${payment.studentId._id}`).emit('payment_success', {
          examId: payment.examId._id,
          examTitle: payment.examId.title,
          amount: payment.amount,
          paidAt: payment.paidAt
        });
      }
    } catch (e) {
      console.warn('Could not emit payment_success event', e?.message);
    }
    
    return res.json({
      success: true,
      message: 'Payment verified successfully',
      verified: true,
      payment: {
        id: payment._id,
        status: payment.status,
        amount: payment.amount,
        paidAt: payment.paidAt,
        examTitle: payment.examId.title,
        studentName: payment.studentId.name
      }
    });
    
  } catch (err) {
    console.error('verifyPayment error:', err);
    return res.status(500).json({ 
      success: false, 
      message: 'Payment verification failed',
      error: err.message 
    });
  }
};

/**
 * Handle payment failure
 * POST /api/payment/failure
 * Body: { razorpayOrderId, error }
 */
exports.paymentFailure = async (req, res) => {
  try {
    const { razorpayOrderId, error } = req.body;
    
    if (!razorpayOrderId) {
      return res.status(400).json({ 
        success: false, 
        message: 'razorpayOrderId required' 
      });
    }
    
    // Find payment record
    const payment = await Payment.findOne({ razorpayOrderId });
    
    if (!payment) {
      return res.status(404).json({ 
        success: false, 
        message: 'Payment record not found' 
      });
    }
    
    // Mark payment as failed
    const failureReason = error?.description || error?.reason || 'Payment failed';
    await payment.markAsFailed(failureReason);
    
    return res.json({
      success: true,
      message: 'Payment failure recorded',
      payment: {
        id: payment._id,
        status: payment.status,
        failureReason: payment.failureReason
      }
    });
    
  } catch (err) {
    console.error('paymentFailure error:', err);
    return res.status(500).json({ 
      success: false, 
      error: err.message 
    });
  }
};

/**
 * Get payment status for student and exam
 * GET /api/payment/status/:studentId/:examId
 */
exports.getPaymentStatus = async (req, res) => {
  try {
    const { studentId, examId } = req.params;
    
    const payment = await Payment.getPaymentStatus(studentId, examId);
    
    if (!payment) {
      return res.json({
        success: true,
        hasPaid: false,
        status: 'NOT_INITIATED',
        message: 'No payment record found'
      });
    }
    
    return res.json({
      success: true,
      hasPaid: payment.status === 'PAID',
      status: payment.status,
      payment: {
        id: payment._id,
        amount: payment.amount,
        currency: payment.currency,
        status: payment.status,
        paidAt: payment.paidAt,
        failureReason: payment.failureReason,
        examTitle: payment.examId?.title
      }
    });
    
  } catch (err) {
    console.error('getPaymentStatus error:', err);
    return res.status(500).json({ 
      success: false, 
      error: err.message 
    });
  }
};

/**
 * Get all payments for an exam (Admin only)
 * GET /api/payment/exam/:examId
 */
exports.getExamPayments = async (req, res) => {
  try {
    const { examId } = req.params;
    
    const payments = await Payment.find({ examId })
      .populate('studentId', 'name email rollNo department semester')
      .sort({ createdAt: -1 });
    
    // Calculate statistics
    const stats = {
      total: payments.length,
      paid: payments.filter(p => p.status === 'PAID').length,
      pending: payments.filter(p => p.status === 'PENDING').length,
      failed: payments.filter(p => p.status === 'FAILED').length,
      totalAmount: payments
        .filter(p => p.status === 'PAID')
        .reduce((sum, p) => sum + p.amount, 0)
    };
    
    return res.json({
      success: true,
      stats,
      payments
    });
    
  } catch (err) {
    console.error('getExamPayments error:', err);
    return res.status(500).json({ 
      success: false, 
      error: err.message 
    });
  }
};

/**
 * Get all payments (Admin only)
 * GET /api/payment/all
 */
exports.getAllPayments = async (req, res) => {
  try {
    const payments = await Payment.find()
      .populate('studentId', 'name email rollNo department semester')
      .populate('examId', 'title examDate examFeeAmount')
      .sort({ createdAt: -1 })
      .limit(500);
    
    return res.json({
      success: true,
      payments
    });
    
  } catch (err) {
    console.error('getAllPayments error:', err);
    return res.status(500).json({ 
      success: false, 
      error: err.message 
    });
  }
};

/**
 * Get all payments for a student
 * GET /api/payment/student/:studentId
 */
exports.getStudentPayments = async (req, res) => {
  try {
    const { studentId } = req.params;
    
    const payments = await Payment.find({ studentId })
      .populate('examId', 'title examDate examFeeAmount')
      .sort({ createdAt: -1 });
    
    return res.json({
      success: true,
      payments
    });
    
  } catch (err) {
    console.error('getStudentPayments error:', err);
    return res.status(500).json({ 
      success: false, 
      error: err.message 
    });
  }
};

/**
 * Get payments for the authenticated user
 * GET /api/payment/my-payments
 */
exports.getMyPayments = async (req, res) => {
  try {
    const studentId = req.user?.id || req.user?._id;
    
    if (!studentId) {
      return res.status(401).json({ 
        success: false, 
        message: 'User not authenticated' 
      });
    }
    
    const payments = await Payment.find({ studentId })
      .populate('examId', 'title examDate examFeeAmount')
      .sort({ createdAt: -1 });
    
    return res.json({
      success: true,
      payments
    });
    
  } catch (err) {
    console.error('getMyPayments error:', err);
    return res.status(500).json({ 
      success: false, 
      error: err.message 
    });
  }
};

/**
 * Check if students have paid for an exam (bulk check)
 * POST /api/payment/check-bulk
 * Body: { examId, studentIds: [] }
 */
exports.checkBulkPaymentStatus = async (req, res) => {
  try {
    const { examId, studentIds } = req.body;
    
    if (!examId || !studentIds || !Array.isArray(studentIds)) {
      return res.status(400).json({ 
        success: false, 
        message: 'examId and studentIds array required' 
      });
    }
    
    const payments = await Payment.find({
      examId,
      studentId: { $in: studentIds },
      status: 'PAID'
    }).select('studentId status paidAt');
    
    const paidStudentIds = new Set(
      payments.map(p => p.studentId.toString())
    );
    
    const results = studentIds.map(studentId => ({
      studentId,
      hasPaid: paidStudentIds.has(studentId.toString()),
      status: paidStudentIds.has(studentId.toString()) ? 'PAID' : 'PENDING'
    }));
    
    return res.json({
      success: true,
      total: studentIds.length,
      paid: payments.length,
      pending: studentIds.length - payments.length,
      results
    });
    
  } catch (err) {
    console.error('checkBulkPaymentStatus error:', err);
    return res.status(500).json({ 
      success: false, 
      error: err.message 
    });
  }
};

/**
 * Helper function to trigger hall ticket generation after payment
 * @param {string} examId 
 * @param {string} studentId 
 */
async function triggerHallTicketGeneration(examId, studentId) {
  try {
    // Check if seating allocation exists for this student
    const allocation = await SeatingAllocation.findOne({ examId, studentId });
    
    if (!allocation) {
      console.warn(`No seating allocation found for student ${studentId} in exam ${examId}`);
      return;
    }
    
    // Check if hall ticket already exists
    const existingTicket = await HallTicket.findOne({ examId, studentId });
    
    if (existingTicket) {
      console.log(`Hall ticket already exists for student ${studentId}`);
      return;
    }
    
    // Import hall ticket controller to generate ticket
    const hallTicketController = require('./hallTicketController');
    if (hallTicketController.generateSingleHallTicket) {
      await hallTicketController.generateSingleHallTicket(examId, studentId, allocation);
      console.log(`✅ Hall ticket generated for student ${studentId}`);
    }
    
  } catch (err) {
    console.error('triggerHallTicketGeneration error:', err);
    throw err;
  }
}

/**
 * Get payment reports for an exam (CSV export)
 * GET /api/payment/reports/:examId
 */
exports.getPaymentReports = async (req, res) => {
  try {
    const { examId } = req.params;
    const { format = 'json' } = req.query;
    
    // Fetch exam
    const exam = await Exam.findById(examId);
    if (!exam) {
      return res.status(404).json({ 
        success: false, 
        message: 'Exam not found' 
      });
    }
    
    // Fetch all payments for this exam
    const payments = await Payment.find({ examId })
      .populate('studentId', 'name email rollNo department semester')
      .sort({ createdAt: -1 });
    
    // Fetch all students registered for exam (from seating allocation or enrollment)
    const allocations = await SeatingAllocation.find({ examId })
      .populate('studentId', 'name email rollNo department semester');
    
    const allStudentIds = allocations.map(a => a.studentId._id.toString());
    const paidStudentIds = new Set(
      payments.filter(p => p.status === 'PAID').map(p => p.studentId._id.toString())
    );
    
    // Generate report data
    const reportData = allocations.map(allocation => {
      const student = allocation.studentId;
      const payment = payments.find(p => 
        p.studentId._id.toString() === student._id.toString()
      );
      
      return {
        rollNo: student.rollNo,
        name: student.name,
        email: student.email,
        department: student.department,
        semester: student.semester,
        paymentStatus: payment?.status || 'NOT_INITIATED',
        amount: payment?.amount || exam.examFeeAmount,
        paidAt: payment?.paidAt ? new Date(payment.paidAt).toLocaleString('en-IN') : '-',
        transactionId: payment?.razorpayPaymentId || '-',
        hallId: allocation.hallId,
        seatNumber: allocation.seatNumber
      };
    });
    
    // Calculate statistics
    const stats = {
      totalStudents: allStudentIds.length,
      totalPaid: paidStudentIds.size,
      totalPending: allStudentIds.length - paidStudentIds.size,
      totalAmount: payments
        .filter(p => p.status === 'PAID')
        .reduce((sum, p) => sum + p.amount, 0),
      collectionRate: allStudentIds.length > 0 
        ? ((paidStudentIds.size / allStudentIds.length) * 100).toFixed(2)
        : 0
    };
    
    // Return CSV format if requested
    if (format === 'csv') {
      const csvRows = [
        ['Roll No', 'Name', 'Email', 'Department', 'Semester', 'Payment Status', 'Amount', 'Paid At', 'Transaction ID', 'Hall', 'Seat'].join(','),
        ...reportData.map(row => [
          row.rollNo,
          `"${row.name}"`,
          row.email,
          row.department,
          row.semester,
          row.paymentStatus,
          row.amount,
          `"${row.paidAt}"`,
          row.transactionId,
          row.hallId,
          row.seatNumber
        ].join(','))
      ];
      
      const csv = csvRows.join('\n');
      
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="Payment_Report_${exam.title.replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}.csv"`);
      return res.send(csv);
    }
    
    // Return JSON format
    return res.json({
      success: true,
      exam: {
        title: exam.title,
        examDate: exam.examDate,
        feeAmount: exam.examFeeAmount
      },
      stats,
      reportData
    });
    
  } catch (err) {
    console.error('getPaymentReports error:', err);
    return res.status(500).json({ 
      success: false, 
      error: err.message 
    });
  }
};

/**
 * Resend payment confirmation email
 * POST /api/payment/resend-confirmation/:paymentId
 */
exports.resendPaymentConfirmation = async (req, res) => {
  try {
    const { paymentId } = req.params;
    
    const payment = await Payment.findById(paymentId)
      .populate('studentId', 'name email rollNo')
      .populate('examId', 'title examDate startTime endTime');
    
    if (!payment) {
      return res.status(404).json({ 
        success: false, 
        message: 'Payment not found' 
      });
    }
    
    if (payment.status !== 'PAID') {
      return res.status(400).json({
        success: false,
        message: 'Payment is not completed. Cannot send confirmation.'
      });
    }
    
    // Resend email
    const result = await emailService.sendPaymentConfirmation(
      payment,
      payment.studentId,
      payment.examId
    );
    
    if (result.success) {
      return res.json({
        success: true,
        message: 'Payment confirmation email resent successfully',
        messageId: result.messageId
      });
    } else {
      return res.status(500).json({
        success: false,
        message: 'Failed to resend email',
        error: result.error
      });
    }
    
  } catch (err) {
    console.error('resendPaymentConfirmation error:', err);
    return res.status(500).json({ 
      success: false, 
      error: err.message 
    });
  }
};

module.exports = exports;
