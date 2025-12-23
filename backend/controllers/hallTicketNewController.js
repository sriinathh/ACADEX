/**
 * NEW HALL TICKET CONTROLLER
 * Clean implementation - NO static data, NO embedded JSON in QR
 * QR contains ONLY verification URL
 */

const HallTicket = require('../models/HallTicket');
const User = require('../models/User');
const Exam = require('../models/Exam');
const crypto = require('crypto');

/**
 * Generate unique hall ticket ID
 */
function generateTicketId() {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = crypto.randomBytes(4).toString('hex').toUpperCase();
  return `HT-${timestamp}-${random}`;
}

/**
 * Generate Hall Ticket for logged-in student
 * POST /api/halltickets/generate
 * Body: { examId }
 * Uses req.user from JWT - NO frontend student data accepted
 */
exports.generateHallTicket = async (req, res) => {
  try {
    const { examId } = req.body;
    
    // Get student ID from JWT (req.user set by auth middleware)
    const studentId = req.user.id;
    
    if (!examId) {
      return res.status(400).json({ success: false, message: 'examId is required' });
    }
    
    // Fetch student from database - NEVER trust frontend data
    const student = await User.findById(studentId).select('-passwordHash');
    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found' });
    }
    
    // Fetch exam from database
    const exam = await Exam.findById(examId);
    if (!exam) {
      return res.status(404).json({ success: false, message: 'Exam not found' });
    }
    
    // Check if hall ticket already exists
    let hallTicket = await HallTicket.findOne({ studentId, examId });
    
    if (hallTicket && hallTicket.status !== 'cancelled') {
      return res.status(200).json({ 
        success: true, 
        message: 'Hall ticket already exists',
        hallTicket,
        isExisting: true
      });
    }
    
    // Generate unique ticket ID
    const ticketId = generateTicketId();
    
    // Create hall ticket - data from DB only
    hallTicket = new HallTicket({
      examId: exam._id,
      studentId: student._id,
      rollNo: student.rollNo || student.email.split('@')[0],
      studentName: student.name,
      examTitle: exam.title,
      examDate: exam.examDate || exam.date,
      startTime: exam.startTime || exam.time,
      endTime: exam.endTime,
      roomNumber: exam.rooms?.[0]?.roomNumber || 'TBA',
      building: exam.rooms?.[0]?.building || 'Main Building',
      seatNumber: 'TBA',
      hallId: ticketId, // Using ticketId as hallId for verification
      qrData: ticketId, // Store only ticket ID
      status: 'generated',
      generatedAt: new Date(),
      examDetails: {
        subject: exam.courseName || exam.course || exam.title,
        session: exam.semester,
        duration: exam.duration ? `${exam.duration} mins` : 'As per schedule'
      }
    });
    
    await hallTicket.save();
    
    return res.status(201).json({
      success: true,
      message: 'Hall ticket generated successfully',
      hallTicket,
      ticketId
    });
    
  } catch (err) {
    console.error('generateHallTicket error:', err);
    if (err.code === 11000) {
      return res.status(400).json({ success: false, message: 'Hall ticket already exists for this exam' });
    }
    return res.status(500).json({ success: false, message: 'Failed to generate hall ticket', error: err.message });
  }
};

/**
 * Get all hall tickets for logged-in student
 * GET /api/halltickets/my
 */
exports.getMyHallTickets = async (req, res) => {
  try {
    const studentId = req.user.id;
    
    const hallTickets = await HallTicket.find({ studentId, status: { $ne: 'cancelled' } })
      .populate('examId', 'title courseName examDate startTime endTime duration department semester')
      .sort({ generatedAt: -1 });
    
    return res.json({ success: true, hallTickets });
  } catch (err) {
    console.error('getMyHallTickets error:', err);
    return res.status(500).json({ success: false, message: 'Failed to fetch hall tickets' });
  }
};

/**
 * Get single hall ticket by ID for logged-in student
 * GET /api/halltickets/my/:ticketId
 */
exports.getMyHallTicketById = async (req, res) => {
  try {
    const studentId = req.user.id;
    const { ticketId } = req.params;
    
    const hallTicket = await HallTicket.findOne({ 
      $or: [{ hallId: ticketId }, { _id: ticketId }],
      studentId 
    }).populate('examId').populate('studentId', 'name email rollNo department class semester');
    
    if (!hallTicket) {
      return res.status(404).json({ success: false, message: 'Hall ticket not found' });
    }
    
    return res.json({ success: true, hallTicket });
  } catch (err) {
    console.error('getMyHallTicketById error:', err);
    return res.status(500).json({ success: false, message: 'Failed to fetch hall ticket' });
  }
};

/**
 * PUBLIC: Verify hall ticket by ID (for QR scan)
 * GET /api/halltickets/verify/:ticketId
 * NO AUTH REQUIRED - Public endpoint for QR scanning
 */
exports.verifyHallTicket = async (req, res) => {
  try {
    const { ticketId } = req.params;
    
    if (!ticketId) {
      return res.status(400).json({ success: false, message: 'Ticket ID required', valid: false });
    }
    
    // Find hall ticket by multiple fields - hallId, qrData, or _id
    let hallTicket = await HallTicket.findOne({ hallId: ticketId })
      .populate('studentId', 'name email rollNo department class semester profilePic')
      .populate('examId', 'title courseName examDate startTime endTime department semester');
    
    // If not found by hallId, try qrData
    if (!hallTicket) {
      hallTicket = await HallTicket.findOne({ qrData: ticketId })
        .populate('studentId', 'name email rollNo department class semester profilePic')
        .populate('examId', 'title courseName examDate startTime endTime department semester');
    }
    
    // If still not found and ticketId looks like MongoDB ObjectId, try _id
    if (!hallTicket && ticketId.match(/^[0-9a-fA-F]{24}$/)) {
      hallTicket = await HallTicket.findById(ticketId)
        .populate('studentId', 'name email rollNo department class semester profilePic')
        .populate('examId', 'title courseName examDate startTime endTime department semester');
    }
    
    if (!hallTicket) {
      return res.status(404).json({ 
        success: false, 
        message: 'Invalid Hall Ticket', 
        valid: false 
      });
    }
    
    if (hallTicket.status === 'cancelled') {
      return res.status(400).json({ 
        success: false, 
        message: 'This hall ticket has been cancelled', 
        valid: false 
      });
    }
    
    // Return verification data
    const student = hallTicket.studentId;
    const exam = hallTicket.examId;
    
    return res.json({
      success: true,
      valid: true,
      verification: {
        ticketId: hallTicket.hallId || hallTicket._id,
        status: hallTicket.status === 'cancelled' ? 'INVALID' : 'VALID',
        student: {
          id: student?.rollNo || hallTicket.rollNo || student?._id,
          name: student?.name || hallTicket.studentName,
          email: student?.email,
          department: student?.department || hallTicket.examDetails?.session,
          class: student?.class,
          profilePic: student?.profilePic
        },
        exam: {
          id: exam?._id,
          name: exam?.title || hallTicket.examTitle,
          subject: exam?.courseName || hallTicket.examDetails?.subject,
          date: exam?.examDate || hallTicket.examDate,
          time: exam?.startTime || hallTicket.startTime,
          duration: hallTicket.examDetails?.duration
        },
        venue: {
          room: hallTicket.roomNumber,
          building: hallTicket.building,
          seat: hallTicket.seatNumber
        },
        generatedAt: hallTicket.generatedAt
      }
    });
    
  } catch (err) {
    console.error('verifyHallTicket error:', err);
    return res.status(500).json({ success: false, message: 'Verification failed', valid: false });
  }
};

/**
 * EXAM MANAGER: Get all hall tickets
 * GET /api/halltickets/all
 * Query params: examId, department, status
 */
exports.getAllHallTickets = async (req, res) => {
  try {
    const { examId, department, status } = req.query;
    
    const filter = {};
    if (examId) filter.examId = examId;
    if (status) filter.status = status;
    
    let hallTickets = await HallTicket.find(filter)
      .populate('studentId', 'name email rollNo department class semester')
      .populate('examId', 'title courseName examDate startTime department semester')
      .sort({ generatedAt: -1 });
    
    // Filter by department if specified
    if (department) {
      hallTickets = hallTickets.filter(ht => 
        ht.studentId?.department === department || 
        ht.examId?.department === department
      );
    }
    
    return res.json({ 
      success: true, 
      count: hallTickets.length,
      hallTickets 
    });
  } catch (err) {
    console.error('getAllHallTickets error:', err);
    return res.status(500).json({ success: false, message: 'Failed to fetch hall tickets' });
  }
};

/**
 * EXAM MANAGER: Generate hall ticket for a specific student
 * POST /api/halltickets/generate-for-student
 * Body: { studentId, examId }
 */
exports.generateForStudent = async (req, res) => {
  try {
    const { studentId, examId } = req.body;
    
    if (!studentId || !examId) {
      return res.status(400).json({ success: false, message: 'studentId and examId are required' });
    }
    
    // Fetch student from database
    const student = await User.findById(studentId).select('-passwordHash');
    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found' });
    }
    
    // Fetch exam from database
    const exam = await Exam.findById(examId);
    if (!exam) {
      return res.status(404).json({ success: false, message: 'Exam not found' });
    }
    
    // Check if hall ticket already exists
    let hallTicket = await HallTicket.findOne({ studentId, examId });
    
    if (hallTicket && hallTicket.status !== 'cancelled') {
      return res.status(200).json({ 
        success: true, 
        message: 'Hall ticket already exists',
        hallTicket,
        isExisting: true
      });
    }
    
    // Generate unique ticket ID
    const ticketId = generateTicketId();
    
    // Create hall ticket
    hallTicket = new HallTicket({
      examId: exam._id,
      studentId: student._id,
      rollNo: student.rollNo || student.email.split('@')[0],
      studentName: student.name,
      examTitle: exam.title,
      examDate: exam.examDate || exam.date,
      startTime: exam.startTime || exam.time,
      endTime: exam.endTime,
      roomNumber: exam.rooms?.[0]?.roomNumber || 'TBA',
      building: exam.rooms?.[0]?.building || 'Main Building',
      seatNumber: 'TBA',
      hallId: ticketId,
      qrData: ticketId,
      status: 'generated',
      generatedAt: new Date(),
      examDetails: {
        subject: exam.courseName || exam.course || exam.title,
        session: exam.semester,
        duration: exam.duration ? `${exam.duration} mins` : 'As per schedule'
      }
    });
    
    await hallTicket.save();
    
    return res.status(201).json({
      success: true,
      message: 'Hall ticket generated successfully',
      hallTicket,
      ticketId
    });
    
  } catch (err) {
    console.error('generateForStudent error:', err);
    if (err.code === 11000) {
      return res.status(400).json({ success: false, message: 'Hall ticket already exists' });
    }
    return res.status(500).json({ success: false, message: 'Failed to generate hall ticket', error: err.message });
  }
};

/**
 * Cancel hall ticket
 * PATCH /api/halltickets/:ticketId/cancel
 */
exports.cancelHallTicket = async (req, res) => {
  try {
    const { ticketId } = req.params;
    
    const hallTicket = await HallTicket.findOneAndUpdate(
      { $or: [{ hallId: ticketId }, { _id: ticketId }] },
      { status: 'cancelled' },
      { new: true }
    );
    
    if (!hallTicket) {
      return res.status(404).json({ success: false, message: 'Hall ticket not found' });
    }
    
    return res.json({ success: true, message: 'Hall ticket cancelled', hallTicket });
  } catch (err) {
    console.error('cancelHallTicket error:', err);
    return res.status(500).json({ success: false, message: 'Failed to cancel hall ticket' });
  }
};

/**
 * BULK: Generate hall tickets with seating allocation
 * POST /api/halltickets/generate-bulk
 * Body: { examId, allocations: [{studentId, rollNo, name, hallId, hallName, benchNumber, seatNumber}] }
 */
exports.generateBulkHallTickets = async (req, res) => {
  try {
    const { examId, allocations } = req.body;
    
    if (!examId || !allocations || !Array.isArray(allocations)) {
      return res.status(400).json({ 
        success: false, 
        message: 'examId and allocations array required' 
      });
    }
    
    // Fetch exam from database
    const exam = await Exam.findById(examId);
    if (!exam) {
      return res.status(404).json({ success: false, message: 'Exam not found' });
    }
    
    const generatedTickets = [];
    const errors = [];
    
    for (const allocation of allocations) {
      try {
        const { studentId, rollNo, name, hallId, hallName, benchNumber, seatNumber, email, department } = allocation;
        
        // Check if hall ticket already exists
        let hallTicket = await HallTicket.findOne({ studentId, examId });
        
        // Generate unique ticket ID
        const ticketId = generateTicketId();
        
        if (hallTicket && hallTicket.status !== 'cancelled') {
          // Update existing ticket with seating info
          hallTicket.hallId = ticketId;
          hallTicket.qrData = ticketId;
          hallTicket.roomNumber = hallId;
          hallTicket.building = hallName || 'Main Hall';
          hallTicket.benchNumber = benchNumber;
          hallTicket.seatNumber = `${benchNumber}-${seatNumber}`;
          hallTicket.status = 'generated';
          hallTicket.generatedAt = new Date();
        } else {
          // Create new hall ticket
          hallTicket = new HallTicket({
            examId: exam._id,
            studentId,
            rollNo,
            studentName: name,
            examTitle: exam.title || exam.name,
            examDate: exam.examDate || exam.date,
            startTime: exam.startTime,
            endTime: exam.endTime,
            hallId: ticketId,
            roomNumber: hallId,
            building: hallName || 'Main Hall',
            seatNumber: `${benchNumber}-${seatNumber}`,
            benchNumber,
            qrData: ticketId, // Store only ticket ID for QR verification
            status: 'generated',
            generatedAt: new Date(),
            examDetails: {
              subject: exam.courseName || exam.subject || exam.title,
              session: exam.semester,
              duration: exam.duration ? `${exam.duration} mins` : 'As per schedule'
            }
          });
        }
        
        await hallTicket.save();
        generatedTickets.push({
          ...hallTicket.toObject(),
          ticketId,
          email: email || `${rollNo?.toLowerCase()}@college.edu`
        });
        
      } catch (err) {
        errors.push({ 
          studentId: allocation.studentId, 
          rollNo: allocation.rollNo,
          error: err.message 
        });
      }
    }
    
    return res.status(201).json({
      success: true,
      message: `Generated ${generatedTickets.length} hall tickets`,
      generated: generatedTickets.length,
      failed: errors.length,
      hallTickets: generatedTickets,
      errors
    });
    
  } catch (err) {
    console.error('generateBulkHallTickets error:', err);
    return res.status(500).json({ success: false, message: 'Failed to generate hall tickets', error: err.message });
  }
};

/**
 * Get hall tickets for specific exam
 * GET /api/halltickets/exam/:examId
 */
exports.getHallTicketsByExam = async (req, res) => {
  try {
    const { examId } = req.params;
    
    const hallTickets = await HallTicket.find({ examId, status: { $ne: 'cancelled' } })
      .populate('studentId', 'name email rollNo department class semester')
      .sort({ generatedAt: -1 });
    
    return res.json({ 
      success: true, 
      count: hallTickets.length,
      hallTickets 
    });
  } catch (err) {
    console.error('getHallTicketsByExam error:', err);
    return res.status(500).json({ success: false, message: 'Failed to fetch hall tickets' });
  }
};
