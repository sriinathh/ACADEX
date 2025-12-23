const User = require('../models/User');
const Exam = require('../models/Exam');
const EligibilityCheck = require('../models/EligibilityCheck');
const Payment = require('../models/Payment');
const { allocateSeats, allocateLateStudents } = require('../utils/seatingAlgorithm');

/**
 * Check eligibility for all students for an exam
 * POST /api/seating/check-eligibility
 * Body: { examId }
 */
exports.checkEligibility = async (req, res) => {
  try {
    const { examId } = req.body;
    
    if (!examId) {
      return res.status(400).json({ success: false, message: 'examId required' });
    }
    
    // Fetch exam
    const exam = await Exam.findById(examId);
    if (!exam) {
      return res.status(404).json({ success: false, message: 'Exam not found' });
    }
    
    // Fetch all students
    const students = await User.find({ roles: 'student' });
    
    const eligible = [];
    const ineligible = [];
    
    // Check eligibility for each student
    for (const student of students) {
      const exclusionReasons = [];
      const checks = {
        paymentStatus: { passed: true, value: 'Paid' },
        detentionStatus: { passed: true, value: 'Not Detained' },
        blockStatus: { passed: true, value: 'Not Blocked' },
        attendance: { passed: true, value: student.attendance || 75 }
      };
      
      // Payment status check - CRITICAL: Only paid students are eligible
      if (exam.paymentRequired && exam.examFeeAmount > 0) {
        const hasPaid = await Payment.hasStudentPaid(student._id, examId);
        checks.paymentStatus.passed = hasPaid;
        checks.paymentStatus.value = hasPaid ? 'Paid' : 'Not Paid';
        if (!hasPaid) {
          exclusionReasons.push('Exam fee payment pending');
        }
      }
      
      // Detention status check (check if student has detention flag)
      // Note: Add detention field to User model if needed
      
      // Block status check (check if student is blocked)
      // Note: Add blocked field to User model if needed
      
      // Attendance check (minimum 75%)
      if (student.attendance < 75) {
        checks.attendance.passed = false;
        exclusionReasons.push('Attendance below 75%');
      }
      
      const isEligible = exclusionReasons.length === 0;
      
      // Save/update eligibility check
      await EligibilityCheck.findOneAndUpdate(
        { studentId: student._id, examId },
        {
          studentId: student._id,
          examId,
          isEligible,
          checks,
          exclusionReasons,
          checkedAt: new Date(),
          checkedBy: req.user?.id
        },
        { upsert: true, new: true }
      );
      
      if (isEligible) {
        eligible.push({
          _id: student._id,
          name: student.name,
          rollNo: student.rollNo,
          department: student.department || student.branch,
          semester: student.semester,
          attendance: student.attendance
        });
      } else {
        ineligible.push({
          _id: student._id,
          name: student.name,
          rollNo: student.rollNo,
          department: student.department || student.branch,
          reasons: exclusionReasons
        });
      }
    }
    
    return res.json({
      success: true,
      totalStudents: students.length,
      eligible: eligible.length,
      ineligible: ineligible.length,
      eligibleStudents: eligible,
      ineligibleStudents: ineligible
    });
    
  } catch (err) {
    console.error('checkEligibility error:', err);
    return res.status(500).json({ 
      success: false, 
      error: err.message 
    });
  }
};

/**
 * Allocate seats for eligible students
 * POST /api/seating/allocate
 * Body: { examId, halls: [{hallId, name, rows, cols, capacity}], spacingRule }
 */
exports.allocateSeating = async (req, res) => {
  try {
    const { examId, halls, spacingRule = 'one-seat-gap', randomize = true } = req.body;
    
    if (!examId || !halls || !Array.isArray(halls)) {
      return res.status(400).json({ 
        success: false, 
        message: 'examId and halls array required' 
      });
    }
    
    // Fetch eligible students from eligibility checks
    const eligibilityChecks = await EligibilityCheck.find({ 
      examId, 
      isEligible: true 
    }).populate('studentId');
    
    const eligibleStudents = eligibilityChecks
      .filter(check => check.studentId)
      .map(check => ({
        _id: check.studentId._id,
        id: check.studentId._id,
        name: check.studentId.name,
        rollNo: check.studentId.rollNo,
        branch: check.studentId.department,
        department: check.studentId.department,
        semester: check.studentId.semester
      }));
    
    if (eligibleStudents.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No eligible students found. Run eligibility check first.'
      });
    }
    
    // Run allocation algorithm
    const allocationResult = allocateSeats(eligibleStudents, halls, {
      spacingRule,
      randomize,
      branchMixing: true
    });
    
    if (!allocationResult.success) {
      return res.status(500).json({
        success: false,
        message: 'Allocation failed',
        result: allocationResult
      });
    }
    
    return res.json({
      success: true,
      message: 'Seating allocation completed',
      ...allocationResult
    });
    
  } catch (err) {
    console.error('allocateSeating error:', err);
    return res.status(500).json({ 
      success: false, 
      error: err.message 
    });
  }
};

/**
 * Handle late student registration
 * POST /api/seating/late-register
 * Body: { examId, studentIds: [], halls: [] }
 */
exports.handleLateRegistration = async (req, res) => {
  try {
    const { examId, studentIds, halls } = req.body;
    
    if (!examId || !studentIds || !Array.isArray(studentIds)) {
      return res.status(400).json({ 
        success: false, 
        message: 'examId and studentIds array required' 
      });
    }
    
    // Fetch late students
    const students = await User.find({ 
      _id: { $in: studentIds },
      roles: 'student'
    });
    
    const lateStudents = students.map(s => ({
      _id: s._id,
      id: s._id,
      name: s.name,
      rollNo: s.rollNo,
      branch: s.department,
      department: s.department,
      semester: s.semester
    }));
    
    // Allocate without reshuffling existing seats
    const result = allocateLateStudents(lateStudents, halls);
    
    return res.json({
      success: true,
      message: 'Late registration allocation completed',
      ...result
    });
    
  } catch (err) {
    console.error('handleLateRegistration error:', err);
    return res.status(500).json({ 
      success: false, 
      error: err.message 
    });
  }
};

/**
 * Get allocation details for an exam
 * GET /api/seating/allocation/:examId
 */
exports.getAllocation = async (req, res) => {
  try {
    const { examId } = req.params;
    
    const HallTicket = require('../models/HallTicket');
    
    const allocations = await HallTicket.find({ examId })
      .populate('studentId', 'name rollNo email department semester')
      .sort({ hallId: 1, benchNumber: 1, seatNumber: 1 });
    
    // Group by hall
    const halls = {};
    allocations.forEach(ticket => {
      if (!halls[ticket.hallId]) {
        halls[ticket.hallId] = {
          hallId: ticket.hallId,
          hallName: ticket.building,
          students: []
        };
      }
      halls[ticket.hallId].students.push({
        studentId: ticket.studentId._id,
        name: ticket.studentId.name,
        rollNo: ticket.rollNo,
        department: ticket.studentId.department,
        benchNumber: ticket.benchNumber,
        seatNumber: ticket.seatNumber
      });
    });
    
    return res.json({
      success: true,
      examId,
      totalAllocations: allocations.length,
      halls: Object.values(halls)
    });
    
  } catch (err) {
    console.error('getAllocation error:', err);
    return res.status(500).json({ 
      success: false, 
      error: err.message 
    });
  }
};

module.exports = exports;
