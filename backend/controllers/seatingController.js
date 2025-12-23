// controllers/seatingController.js

const fs = require('fs');
const path = require('path');
const mail = require('../utils/mail');
const seatingAllocationService = require('../services/seatingAllocationService');
const SeatingAllocation = require('../models/SeatingAllocation');
const Payment = require('../models/Payment');

const DATA_DIR = path.join(__dirname, '..', 'data');
const SEATING_FILE = path.join(DATA_DIR, 'seatings.json');

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

exports.getDashboard = async (req, res) => {
  try {
    res.json({
      message: "Welcome to Seating Manager Dashboard",
      user: req.user,
      data: {
        seatings: [],
        allocations: [],
        reports: []
      }
    });
  } catch (err) {
    res.status(500).json({ message: "Error fetching dashboard", error: err.message });
  }
};

// Save seating data (overwrites)
exports.saveSeating = async (req, res) => {
  try {
    const seating = req.body.seating;
    if (!seating) return res.status(400).json({ message: 'seating required' });
    fs.writeFileSync(SEATING_FILE, JSON.stringify(seating, null, 2), 'utf8');
    // Return the file path and size as a small diagnostic to aid debugging in dev
    let size = null;
    try { size = fs.statSync(SEATING_FILE).size; } catch (e) { size = null; }
    return res.json({ success: true, path: SEATING_FILE, size });
  } catch (err) {
    console.error('saveSeating error', err);
    return res.status(500).json({ success: false, error: err.message });
  }
};

// Load seating data
exports.loadSeating = async (req, res) => {
  try {
    if (!fs.existsSync(SEATING_FILE)) return res.json({ seating: null });
    const data = fs.readFileSync(SEATING_FILE, 'utf8');
    const seating = JSON.parse(data);
    return res.json({ seating });
  } catch (err) {
    console.error('loadSeating error', err);
    return res.status(500).json({ seating: null, error: err.message });
  }
};

// Send hall ticket email to a student
exports.sendHallTicketEmail = async (req, res) => {
  try {
    const { email, name, exam, date, room, seat } = req.body;
    if (!email || !name || !exam) return res.status(400).json({ message: 'email,name,exam required' });
    // sendHallTicketEmail may throw; capture and return result helpful for dev
    try {
      const result = await mail.sendHallTicketEmail(email, name, exam, date || new Date(), { room, seat });
      return res.json({ success: true, result });
    } catch (mailErr) {
      console.warn('mail send failed (dev):', mailErr?.message || mailErr);
      // Return success:false and the error message but do not crash
      return res.status(502).json({ success: false, error: mailErr?.message || String(mailErr) });
    }
  } catch (err) {
    console.error('sendHallTicketEmail error', err);
    return res.status(500).json({ success: false, error: err.message });
  }
};

// Get summary statistics for dashboard
exports.getSummary = async (req, res) => {
  try {
    const Exam = require('../models/Exam');
    const Room = require('../models/Room');
    const HallTicket = require('../models/HallTicket');
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    // Get total exams managed
    const totalExams = await Exam.countDocuments();
    
    // Get total rooms
    let totalRooms = 0;
    try {
      totalRooms = await Room.countDocuments();
    } catch (e) {
      // Room model might not exist, use default
      totalRooms = 0;
    }
    
    // Get allocated students count
    const allocatedStudents = await HallTicket.countDocuments();
    
    // Get next exam date
    const nextExam = await Exam.findOne({ examDate: { $gte: today } })
      .sort({ examDate: 1 })
      .select('date examDate');
    
    const nextExamDate = nextExam 
      ? (nextExam.date || nextExam.examDate?.toLocaleDateString())
      : 'N/A';
    
    return res.json({
      success: true,
      totalExams,
      totalRooms,
      allocatedStudents,
      nextExamDate
    });
  } catch (err) {
    console.error('getSummary error:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
};

// Export seating as PDF
exports.exportPDF = async (req, res) => {
  try {
    const { examId } = req.params;
    const HallTicket = require('../models/HallTicket');
    
    const hallTickets = await HallTicket.find({ examId })
      .populate('studentId', 'name rollNo department')
      .populate('examId', 'title date startTime')
      .sort({ hallId: 1, benchNumber: 1 });
    
    // Return JSON data for now - PDF generation can be done client-side or with puppeteer
    return res.json({
      success: true,
      data: hallTickets,
      message: 'Export data ready. Use client-side PDF generation.'
    });
  } catch (err) {
    console.error('exportPDF error:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
};

// Export seating as CSV
exports.exportCSV = async (req, res) => {
  try {
    const { examId } = req.params;
    const HallTicket = require('../models/HallTicket');
    
    const hallTickets = await HallTicket.find({ examId })
      .populate('studentId', 'name rollNo department')
      .populate('examId', 'title date startTime')
      .sort({ hallId: 1, benchNumber: 1 });
    
    // Generate CSV
    let csv = 'Exam,Date,Roll No,Student Name,Department,Hall,Bench,Seat\n';
    hallTickets.forEach(ticket => {
      csv += `"${ticket.examTitle}","${ticket.examDate}","${ticket.rollNo}","${ticket.studentName}","${ticket.studentId?.department || ''}","${ticket.hallId}","${ticket.benchNumber}","${ticket.seatNumber}"\n`;
    });
    
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="seating-${examId}.csv"`);
    return res.send(csv);
  } catch (err) {
    console.error('exportCSV error:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
};

/**
 * ALLOCATE SEATING FOR AN EXAM
 * POST /api/seating/allocate
 * 
 * CRITICAL RULE: Only students with PAID status are allocated seats
 */
exports.allocateSeating = async (req, res) => {
  try {
    const { examId, hallCount, seatsPerBench, benchesPerHall } = req.body;
    
    if (!examId) {
      return res.status(400).json({
        success: false,
        message: 'examId is required'
      });
    }
    
    console.log(`🎯 Starting seating allocation for exam: ${examId}`);
    
    // Call seating allocation service
    const result = await seatingAllocationService.allocateSeating(examId, {
      hallCount,
      seatsPerBench,
      benchesPerHall
    });
    
    return res.json(result);
    
  } catch (error) {
    console.error('❌ Seating allocation error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to allocate seating',
      error: error.message
    });
  }
};

/**
 * GET SEATING ALLOCATIONS FOR AN EXAM
 * GET /api/seating/exam/:examId
 */
exports.getExamSeating = async (req, res) => {
  try {
    const { examId } = req.params;
    const { hallId } = req.query;
    
    let allocations;
    
    if (hallId) {
      allocations = await seatingAllocationService.getSeatingByHall(examId, hallId);
    } else {
      allocations = await seatingAllocationService.getExamSeating(examId);
    }
    
    return res.json({
      success: true,
      count: allocations.length,
      allocations
    });
    
  } catch (error) {
    console.error('getExamSeating error:', error);
    return res.status(500).json({
      success: false,
      error: error.message
    });
  }
};

/**
 * GET SEATING ALLOCATION FOR A STUDENT
 * GET /api/seating/student/:studentId/:examId
 */
exports.getStudentSeating = async (req, res) => {
  try {
    const { studentId, examId } = req.params;
    
    const allocation = await seatingAllocationService.getStudentSeating(studentId, examId);
    
    if (!allocation) {
      return res.status(404).json({
        success: false,
        message: 'No seating allocation found for this student'
      });
    }
    
    // Check payment status
    const hasPaid = await Payment.hasStudentPaid(studentId, examId);
    
    return res.json({
      success: true,
      allocation,
      paymentVerified: hasPaid
    });
    
  } catch (error) {
    console.error('getStudentSeating error:', error);
    return res.status(500).json({
      success: false,
      error: error.message
    });
  }
};

/**
 * CHECK STUDENT ELIGIBILITY FOR SEATING
 * GET /api/seating/eligibility/:studentId/:examId
 */
exports.checkEligibility = async (req, res) => {
  try {
    const { studentId, examId } = req.params;
    
    const eligibility = await seatingAllocationService.isStudentEligible(studentId, examId);
    
    return res.json({
      success: true,
      ...eligibility
    });
    
  } catch (error) {
    console.error('checkEligibility error:', error);
    return res.status(500).json({
      success: false,
      error: error.message
    });
  }
};

/**
 * REALLOCATE STUDENT TO DIFFERENT SEAT
 * PUT /api/seating/reallocate
 */
exports.reallocateStudent = async (req, res) => {
  try {
    const { studentId, examId, hallId, benchNumber, seatNumber } = req.body;
    
    if (!studentId || !examId || !hallId || !benchNumber || !seatNumber) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields'
      });
    }
    
    const updated = await seatingAllocationService.reallocateStudent(
      studentId,
      examId,
      hallId,
      benchNumber,
      seatNumber
    );
    
    return res.json({
      success: true,
      message: 'Student reallocated successfully',
      allocation: updated
    });
    
  } catch (error) {
    console.error('reallocateStudent error:', error);
    return res.status(500).json({
      success: false,
      error: error.message
    });
  }
};

/**
 * CLEAR SEATING ALLOCATIONS FOR AN EXAM
 * DELETE /api/seating/exam/:examId
 */
exports.clearExamSeating = async (req, res) => {
  try {
    const { examId } = req.params;
    
    const result = await seatingAllocationService.clearExamSeating(examId);
    
    return res.json({
      success: true,
      message: `Cleared ${result.deletedCount} seating allocations`,
      deletedCount: result.deletedCount
    });
    
  } catch (error) {
    console.error('clearExamSeating error:', error);
    return res.status(500).json({
      success: false,
      error: error.message
    });
  }
};

/**
 * GET HALL-WISE SEATING CHART (FOR INVIGILATORS)
 * GET /api/seating/chart/:examId/:hallId?
 */
exports.getSeatingChart = async (req, res) => {
  try {
    const { examId, hallId } = req.params;
    
    const allocations = await seatingAllocationService.getSeatingByHall(
      examId,
      hallId || null
    );
    
    // Group by hall and bench for chart display
    const chart = {};
    
    allocations.forEach(allocation => {
      const hall = allocation.hallId;
      if (!chart[hall]) {
        chart[hall] = {};
      }
      
      const bench = allocation.benchNumber;
      if (!chart[hall][bench]) {
        chart[hall][bench] = [];
      }
      
      chart[hall][bench].push({
        seatNumber: allocation.seatNumber,
        studentName: allocation.studentName,
        rollNo: allocation.rollNo,
        department: allocation.studentId?.department
      });
    });
    
    return res.json({
      success: true,
      chart,
      totalStudents: allocations.length
    });
    
  } catch (error) {
    console.error('getSeatingChart error:', error);
    return res.status(500).json({
      success: false,
      error: error.message
    });
  }
};
