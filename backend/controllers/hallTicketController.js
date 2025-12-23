const HallTicket = require('../models/HallTicket');
const User = require('../models/User');
const Exam = require('../models/Exam');
const Payment = require('../models/Payment');
const { generateHallTicketQR, verifyQRCode } = require('../utils/qrGenerator');
const { generateSeatingChartPDF, generateSeatingChartCSV, generateSeatingChartData } = require('../utils/seatingChartExport');
const { generateHallTicketPDF } = require('../utils/pdfGenerator');
const emailService = require('../services/emailService');
const fs = require('fs');
const path = require('path');
const QRCode = require('qrcode');

// ========== SIMPLE HALL TICKET ENDPOINTS ==========

/**
 * PUBLIC: Verify hall ticket by ticketId (for QR scan)
 * GET /api/hallticket/verify/:ticketId
 */
exports.verifyTicketById = async (req, res) => {
  try {
    const { ticketId } = req.params;
    
    if (!ticketId) {
      return res.status(400).json({ success: false, message: 'Ticket ID required' });
    }
    
    const hallTicket = await HallTicket.findOne({ ticketId })
      .populate('studentId', 'name email rollNo studentId department branch semester section')
      .populate('examId', 'title examDate date startTime endTime courseName courseCode');
    
    if (!hallTicket) {
      return res.status(404).json({ 
        success: false, 
        valid: false,
        message: 'Invalid Ticket - Hall ticket not found' 
      });
    }
    
    // Mark as verified
    hallTicket.status = 'verified';
    hallTicket.verifiedAt = new Date();
    await hallTicket.save();
    
    // Return ticket details
    return res.json({
      success: true,
      valid: true,
      message: 'Valid Hall Ticket',
      ticket: {
        ticketId: hallTicket.ticketId,
        studentName: hallTicket.studentId?.name || hallTicket.studentName,
        studentId: hallTicket.studentId?.rollNo || hallTicket.studentId?.studentId || hallTicket.rollNo,
        studentEmail: hallTicket.studentId?.email,
        class: hallTicket.studentId?.department || hallTicket.studentId?.branch || 'N/A',
        semester: hallTicket.studentId?.semester || 'N/A',
        section: hallTicket.studentId?.section || 'N/A',
        examName: hallTicket.examId?.title || hallTicket.examTitle,
        examDate: hallTicket.examId?.examDate || hallTicket.examId?.date || hallTicket.examDate,
        startTime: hallTicket.examId?.startTime || hallTicket.startTime,
        endTime: hallTicket.examId?.endTime || hallTicket.endTime,
        roomNumber: hallTicket.roomNumber,
        seatNumber: hallTicket.seatNumber,
        status: hallTicket.status,
        verifiedAt: hallTicket.verifiedAt
      }
    });
  } catch (err) {
    console.error('verifyTicketById error:', err);
    return res.status(500).json({ success: false, message: 'Server error verifying ticket' });
  }
};

/**
 * Get hall tickets for logged-in student
 * GET /api/hallticket/my-tickets
 */
exports.getMyHallTickets = async (req, res) => {
  try {
    const studentId = req.user.id;
    
    const hallTickets = await HallTicket.find({ studentId })
      .populate('examId', 'title examDate date startTime endTime courseName courseCode department')
      .sort({ generatedAt: -1 });
    
    return res.json({
      success: true,
      tickets: hallTickets.map(ticket => ({
        _id: ticket._id,
        ticketId: ticket.ticketId,
        examName: ticket.examId?.title || ticket.examTitle,
        examDate: ticket.examId?.examDate || ticket.examId?.date || ticket.examDate,
        startTime: ticket.examId?.startTime || ticket.startTime,
        endTime: ticket.examId?.endTime || ticket.endTime,
        roomNumber: ticket.roomNumber,
        seatNumber: ticket.seatNumber,
        qrCodeUrl: ticket.qrCodeUrl,
        status: ticket.status,
        generatedAt: ticket.generatedAt
      }))
    });
  } catch (err) {
    console.error('getMyHallTickets error:', err);
    return res.status(500).json({ success: false, message: 'Server error fetching hall tickets' });
  }
};

/**
 * Generate hall ticket for logged-in student
 * POST /api/hallticket/generate-my-ticket
 * Body: { examId }
 */
exports.generateMyHallTicket = async (req, res) => {
  try {
    const studentId = req.user.id;
    const { examId } = req.body;
    
    // Get student details
    const student = await User.findById(studentId);
    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found' });
    }
    
    // Get exam details
    const exam = await Exam.findById(examId);
    if (!exam) {
      return res.status(404).json({ success: false, message: 'Exam not found' });
    }
    
    // Check if hall ticket already exists
    let hallTicket = await HallTicket.findOne({ studentId, examId });
    
    if (hallTicket) {
      // Return existing ticket
      return res.json({
        success: true,
        message: 'Hall ticket already exists',
        ticket: {
          _id: hallTicket._id,
          ticketId: hallTicket.ticketId,
          studentName: student.name,
          studentId: student.rollNo || student.studentId || student._id.toString().slice(-8).toUpperCase(),
          class: student.department || student.branch || 'N/A',
          examName: exam.title,
          examDate: exam.examDate || exam.date,
          startTime: exam.startTime,
          endTime: exam.endTime,
          roomNumber: hallTicket.roomNumber || 'TBA',
          seatNumber: hallTicket.seatNumber || 'TBA',
          qrCodeUrl: hallTicket.qrCodeUrl,
          status: hallTicket.status
        }
      });
    }
    
    // Generate new hall ticket
    const rollNo = student.rollNo || student.studentId || student._id.toString().slice(-8).toUpperCase();
    
    hallTicket = new HallTicket({
      studentId,
      examId,
      rollNo,
      studentName: student.name,
      examTitle: exam.title,
      examDate: exam.examDate || exam.date,
      startTime: exam.startTime,
      endTime: exam.endTime,
      roomNumber: 'TBA',
      seatNumber: 'TBA',
      examDetails: {
        subject: exam.courseName || exam.title,
        duration: exam.duration ? `${exam.duration} mins` : 'N/A'
      }
    });
    
    // Generate QR code with URL only
    const baseUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
    const verifyUrl = `${baseUrl}/verify/${hallTicket.ticketId}`;
    
    // Generate QR code as base64
    const qrCodeBase64 = await QRCode.toDataURL(verifyUrl, {
      width: 200,
      margin: 2,
      color: { dark: '#000000', light: '#FFFFFF' }
    });
    
    hallTicket.qrCodeUrl = qrCodeBase64;
    hallTicket.qrData = verifyUrl;
    
    await hallTicket.save();
    
    return res.json({
      success: true,
      message: 'Hall ticket generated successfully',
      ticket: {
        _id: hallTicket._id,
        ticketId: hallTicket.ticketId,
        studentName: student.name,
        studentId: rollNo,
        class: student.department || student.branch || 'N/A',
        examName: exam.title,
        examDate: exam.examDate || exam.date,
        startTime: exam.startTime,
        endTime: exam.endTime,
        roomNumber: hallTicket.roomNumber,
        seatNumber: hallTicket.seatNumber,
        qrCodeUrl: qrCodeBase64,
        status: hallTicket.status
      }
    });
  } catch (err) {
    console.error('generateMyHallTicket error:', err);
    return res.status(500).json({ success: false, message: 'Server error generating hall ticket' });
  }
};

// ========== EXISTING HALL TICKET ENDPOINTS ==========

/**
 * Generate hall tickets for all allocated students
 * POST /api/hallticket/generate
 * Body: { examId, allocations: [{studentId, rollNo, name, hallId, hallName, benchNumber, seatNumber}] }
 */
exports.generateHallTickets = async (req, res) => {
  try {
    const { examId, allocations } = req.body;
    
    if (!examId || !allocations || !Array.isArray(allocations)) {
      return res.status(400).json({ 
        success: false, 
        message: 'examId and allocations array required' 
      });
    }
    
    // Fetch exam details
    const exam = await Exam.findById(examId);
    if (!exam) {
      return res.status(404).json({ success: false, message: 'Exam not found' });
    }
    
    const generatedTickets = [];
    const errors = [];
    
    // Generate hall ticket for each allocation
    for (const allocation of allocations) {
      try {
        const { studentId, rollNo, name, hallId, hallName, benchNumber, seatNumber } = allocation;
        
        // Check if hall ticket already exists
        let hallTicket = await HallTicket.findOne({ studentId, examId });
        
        if (hallTicket) {
          // Update existing hall ticket
          hallTicket.hallId = hallId;
          hallTicket.benchNumber = benchNumber;
          hallTicket.seatNumber = `${benchNumber}-${seatNumber}`;
          hallTicket.roomNumber = hallId;
          hallTicket.building = hallName;
        } else {
          // Create new hall ticket
          hallTicket = new HallTicket({
            studentId,
            examId,
            rollNo,
            studentName: name,
            examTitle: exam.title || exam.name,
            examDate: exam.date,
            startTime: exam.startTime,
            endTime: exam.endTime,
            hallId,
            roomNumber: hallId,
            building: hallName,
            seatNumber: `${benchNumber}-${seatNumber}`,
            benchNumber,
            examDetails: {
              subject: exam.subject,
              session: exam.session,
              duration: exam.duration
            }
          });
        }
        
        // Generate QR code with encrypted seating info and student details
        const qrData = await generateHallTicketQR({
          studentId,
          examId,
          hallId,
          benchNumber,
          seatNumber,
          rollNo,
          studentName: name,
          examTitle: exam.title,
          examDate: exam.examDate || exam.date,
          branch: allocation.branch || allocation.department,
          semester: allocation.semester
        });
        
        hallTicket.qrData = qrData.qrData;
        hallTicket.qrCodeUrl = qrData.qrCode;
        hallTicket.status = 'generated';
        hallTicket.generatedAt = new Date();
        
        await hallTicket.save();
        generatedTickets.push(hallTicket);
        
      } catch (err) {
        errors.push({ 
          studentId: allocation.studentId, 
          error: err.message 
        });
      }
    }
    
    return res.json({
      success: true,
      message: `Generated ${generatedTickets.length} hall tickets`,
      generated: generatedTickets.length,
      errors: errors.length,
      errorDetails: errors
    });
    
  } catch (err) {
    console.error('generateHallTickets error:', err);
    return res.status(500).json({ 
      success: false, 
      message: 'Failed to generate hall tickets',
      error: err.message 
    });
  }
};

/**
 * Get hall ticket for a student
 * GET /api/hallticket/student/:studentId/:examId
 */
exports.getStudentHallTicket = async (req, res) => {
  try {
    const { studentId, examId } = req.params;
    
    const hallTicket = await HallTicket.findOne({ studentId, examId })
      .populate('studentId', 'name rollNo email department semester profilePic')
      .populate('examId', 'title subject date session duration');
    
    if (!hallTicket) {
      return res.status(404).json({ 
        success: false, 
        message: 'Hall ticket not found' 
      });
    }
    
    return res.json({ 
      success: true, 
      hallTicket 
    });
    
  } catch (err) {
    console.error('getStudentHallTicket error:', err);
    return res.status(500).json({ 
      success: false, 
      error: err.message 
    });
  }
};

/**
 * Get all hall tickets for a student (across all exams)
 * GET /api/hallticket/student/:studentId
 */
exports.getStudentHallTickets = async (req, res) => {
  try {
    const { studentId } = req.params;
    
    const hallTickets = await HallTicket.find({ studentId })
      .populate('examId', 'title subject date session duration')
      .sort({ examDate: -1 });
    
    return res.json({ 
      success: true, 
      hallTickets 
    });
    
  } catch (err) {
    console.error('getStudentHallTickets error:', err);
    return res.status(500).json({ 
      success: false, 
      error: err.message 
    });
  }
};

/**
 * Get all hall tickets for an exam
 * GET /api/hallticket/exam/:examId
 */
exports.getExamHallTickets = async (req, res) => {
  try {
    const { examId } = req.params;
    
    const hallTickets = await HallTicket.find({ examId })
      .populate('studentId', 'name rollNo email department semester')
      .sort({ rollNo: 1 });
    
    return res.json({ 
      success: true, 
      hallTickets 
    });
    
  } catch (err) {
    console.error('getExamHallTickets error:', err);
    return res.status(500).json({ 
      success: false, 
      error: err.message 
    });
  }
};

/**
 * Mark hall ticket as downloaded
 * POST /api/hallticket/download/:id
 */
exports.markDownloaded = async (req, res) => {
  try {
    const hallTicket = await HallTicket.findById(req.params.id);
    
    if (!hallTicket) {
      return res.status(404).json({ success: false, message: 'Hall ticket not found' });
    }
    
    await hallTicket.markDownloaded();
    
    return res.json({ success: true, message: 'Download recorded' });
    
  } catch (err) {
    console.error('markDownloaded error:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
};

/**
 * Verify QR code
 * POST /api/hallticket/verify-qr
 * Body: { qrData }
 * Returns complete student, exam, and hall ticket details for QR verification page
 */
exports.verifyQR = async (req, res) => {
  try {
    const { qrData } = req.body;
    
    if (!qrData) {
      return res.status(400).json({ success: false, message: 'QR data required' });
    }
    
    // Decrypt and verify QR data
    const decoded = verifyQRCode(qrData);
    
    if (!decoded) {
      return res.status(400).json({ 
        success: false, 
        message: 'Invalid or tampered QR code. This hall ticket cannot be verified.' 
      });
    }
    
    // Find hall ticket in database with full population
    const hallTicket = await HallTicket.findOne({
      studentId: decoded.studentId,
      examId: decoded.examId
    })
    .populate('studentId', 'name rollNo email department semester profilePic phone year section')
    .populate('examId', 'title subject courseCode date startTime endTime duration session totalMarks');
    
    if (!hallTicket) {
      return res.status(404).json({ 
        success: false, 
        message: 'Hall ticket not found. This student may not be registered for this exam.' 
      });
    }
    
    // Verify seat matches (optional - can be lenient for public verification)
    const seatMatches = (
      hallTicket.hallId === decoded.hallId &&
      hallTicket.benchNumber === decoded.benchNumber
    );
    
    if (!seatMatches) {
      // Return mismatch info but still show details (may be reallocation)
      console.warn(`Seat mismatch for student ${decoded.rollNo}: expected ${hallTicket.hallId}/${hallTicket.benchNumber}, got ${decoded.hallId}/${decoded.benchNumber}`);
    }
    
    // Build complete response for QR verification page
    const student = hallTicket.studentId || {
      name: hallTicket.studentName,
      rollNo: hallTicket.rollNo,
      department: null,
      semester: null
    };
    
    const exam = hallTicket.examId || {
      title: hallTicket.examTitle,
      subject: hallTicket.examDetails?.subject,
      courseCode: null,
      date: hallTicket.examDate,
      startTime: hallTicket.startTime,
      endTime: hallTicket.endTime,
      duration: hallTicket.examDetails?.duration,
      session: hallTicket.examDetails?.session
    };
    
    // Mark as verified if user is authenticated (invigilator)
    if (req.user?.id) {
      try {
        await hallTicket.markVerified(req.user.id);
      } catch (e) {
        console.warn('Could not mark as verified:', e.message);
      }
    }
    
    return res.json({
      success: true,
      verified: true,
      message: 'Hall ticket verified successfully',
      student: {
        _id: student._id,
        name: student.name,
        rollNo: student.rollNo || hallTicket.rollNo,
        email: student.email,
        department: student.department,
        semester: student.semester,
        year: student.year,
        section: student.section,
        profilePic: student.profilePic
      },
      exam: {
        _id: exam._id,
        title: exam.title || hallTicket.examTitle,
        subject: exam.subject || hallTicket.examDetails?.subject,
        courseCode: exam.courseCode,
        date: exam.date || hallTicket.examDate,
        examDate: exam.date || hallTicket.examDate,
        startTime: exam.startTime || hallTicket.startTime,
        endTime: exam.endTime || hallTicket.endTime,
        duration: exam.duration || hallTicket.examDetails?.duration,
        session: exam.session || hallTicket.examDetails?.session,
        totalMarks: exam.totalMarks
      },
      hallTicket: {
        _id: hallTicket._id,
        hallId: hallTicket.hallId,
        roomNumber: hallTicket.roomNumber,
        building: hallTicket.building,
        benchNumber: hallTicket.benchNumber,
        seatNumber: hallTicket.seatNumber,
        status: hallTicket.status,
        generatedAt: hallTicket.generatedAt,
        verifiedAt: hallTicket.verifiedAt,
        examTitle: hallTicket.examTitle,
        examDate: hallTicket.examDate,
        startTime: hallTicket.startTime,
        endTime: hallTicket.endTime,
        examDetails: hallTicket.examDetails
      },
      seat: {
        hall: hallTicket.hallId,
        bench: hallTicket.benchNumber,
        seat: hallTicket.seatNumber
      }
    });
    
  } catch (err) {
    console.error('verifyQR error:', err);
    return res.status(500).json({ success: false, message: 'Verification failed: ' + err.message });
  }
};

/**
 * Get seating chart for an exam hall
 * GET /api/hallticket/seating-chart/:examId/:hallId
 */
exports.getSeatingChart = async (req, res) => {
  try {
    const { examId, hallId } = req.params;
    
    const hallTickets = await HallTicket.find({ examId, hallId })
      .populate('studentId', 'name rollNo department semester profilePic')
      .sort({ benchNumber: 1, seatNumber: 1 });
    
    // Group by bench
    const benches = {};
    hallTickets.forEach(ticket => {
      if (!benches[ticket.benchNumber]) {
        benches[ticket.benchNumber] = [];
      }
      benches[ticket.benchNumber].push({
        seatNumber: ticket.seatNumber,
        student: ticket.studentId,
        rollNo: ticket.rollNo,
        status: ticket.status,
        verifiedAt: ticket.verifiedAt
      });
    });
    
    return res.json({
      success: true,
      hallId,
      examId,
      totalSeats: hallTickets.length,
      benches,
      students: hallTickets
    });
    
  } catch (err) {
    console.error('getSeatingChart error:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
};

/**
 * Get all seating charts for an exam (all halls)
 * GET /api/hallticket/seating-chart/:examId
 */
exports.getAllSeatingCharts = async (req, res) => {
  try {
    const { examId } = req.params;
    
    const hallTickets = await HallTicket.find({ examId })
      .populate('studentId', 'name rollNo department semester profilePic')
      .sort({ hallId: 1, benchNumber: 1, seatNumber: 1 });
    
    // Group by hall
    const halls = {};
    hallTickets.forEach(ticket => {
      if (!halls[ticket.hallId]) {
        halls[ticket.hallId] = {
          hallId: ticket.hallId,
          hallName: ticket.building,
          students: [],
          benches: {}
        };
      }
      
      halls[ticket.hallId].students.push(ticket);
      
      if (!halls[ticket.hallId].benches[ticket.benchNumber]) {
        halls[ticket.hallId].benches[ticket.benchNumber] = [];
      }
      
      halls[ticket.hallId].benches[ticket.benchNumber].push({
        seatNumber: ticket.seatNumber,
        student: ticket.studentId,
        rollNo: ticket.rollNo,
        status: ticket.status
      });
    });
    
    return res.json({
      success: true,
      examId,
      totalStudents: hallTickets.length,
      totalHalls: Object.keys(halls).length,
      halls: Object.values(halls)
    });
    
  } catch (err) {
    console.error('getAllSeatingCharts error:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
};

/**
 * Export seating chart as PDF for invigilators
 * GET /api/hallticket/seating-chart/:examId/export/pdf
 */
exports.exportSeatingChartPDF = async (req, res) => {
  try {
    const { examId } = req.params;
    const { hallId } = req.query;
    
    const pdfBuffer = await generateSeatingChartPDF(examId, hallId);
    
    const exam = await Exam.findById(examId);
    const filename = `Seating_Chart_${exam?.title || 'Exam'}_${hallId || 'All_Halls'}.pdf`
      .replace(/[^a-zA-Z0-9_\-\.]/g, '_');
    
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(pdfBuffer);
    
  } catch (err) {
    console.error('exportSeatingChartPDF error:', err);
    return res.status(500).json({ 
      success: false, 
      message: 'Failed to generate PDF seating chart',
      error: err.message 
    });
  }
};

/**
 * Export seating chart as CSV for invigilators
 * GET /api/hallticket/seating-chart/:examId/export/csv
 */
exports.exportSeatingChartCSV = async (req, res) => {
  try {
    const { examId } = req.params;
    const { hallId } = req.query;
    
    const csvData = await generateSeatingChartCSV(examId, hallId);
    
    const exam = await Exam.findById(examId);
    const filename = `Seating_Chart_${exam?.title || 'Exam'}_${hallId || 'All_Halls'}.csv`
      .replace(/[^a-zA-Z0-9_\-\.]/g, '_');
    
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(csvData);
    
  } catch (err) {
    console.error('exportSeatingChartCSV error:', err);
    return res.status(500).json({ 
      success: false, 
      message: 'Failed to generate CSV seating chart',
      error: err.message 
    });
  }
};

/**
 * Get seating chart data (JSON) for preview
 * GET /api/hallticket/seating-chart/:examId/data
 */
exports.getSeatingChartData = async (req, res) => {
  try {
    const { examId } = req.params;
    const { hallId } = req.query;
    
    const data = await generateSeatingChartData(examId);
    
    if (!data.success) {
      return res.status(404).json(data);
    }
    
    // Filter by hall if specified
    if (hallId) {
      data.halls = data.halls.filter(h => h.hallId === hallId);
    }
    
    return res.json(data);
    
  } catch (err) {
    console.error('getSeatingChartData error:', err);
    return res.status(500).json({ 
      success: false, 
      error: err.message 
    });
  }
};

/**
 * Generate single hall ticket for a student (used after payment)
 * @param {string} examId 
 * @param {string} studentId 
 * @param {Object} allocation - Seating allocation data
 */
exports.generateSingleHallTicket = async (examId, studentId, allocation) => {
  try {
    // Fetch exam details
    const exam = await Exam.findById(examId);
    if (!exam) {
      throw new Error('Exam not found');
    }
    
    // Fetch student details
    const student = await User.findById(studentId);
    if (!student) {
      throw new Error('Student not found');
    }
    
    // Check if hall ticket already exists
    let hallTicket = await HallTicket.findOne({ studentId, examId });
    
    if (hallTicket) {
      console.log(`Hall ticket already exists for student ${studentId}`);
      return hallTicket;
    }
    
    // Create new hall ticket
    hallTicket = new HallTicket({
      studentId,
      examId,
      rollNo: student.rollNo,
      studentName: student.name,
      examTitle: exam.title,
      examDate: exam.examDate,
      startTime: exam.startTime,
      endTime: exam.endTime,
      hallId: allocation.hallId,
      roomNumber: allocation.hallId,
      building: allocation.hallName || allocation.hallId,
      seatNumber: `${allocation.benchNumber}-${allocation.seatNumber}`,
      benchNumber: allocation.benchNumber,
      examDetails: {
        subject: exam.subject,
        session: exam.session,
        duration: exam.duration
      }
    });
    
    // Generate QR code
    const qrData = await generateHallTicketQR({
      studentId: studentId.toString(),
      examId: examId.toString(),
      hallId: allocation.hallId,
      benchNumber: allocation.benchNumber,
      seatNumber: allocation.seatNumber,
      rollNo: student.rollNo,
      studentName: student.name,
      examTitle: exam.title,
      examDate: exam.examDate || exam.date,
      branch: student.department || student.branch,
      semester: student.semester
    });
    
    hallTicket.qrData = qrData.qrData;
    hallTicket.qrCodeUrl = qrData.qrCode;
    hallTicket.status = 'generated';
    hallTicket.generatedAt = new Date();
    
    await hallTicket.save();
    
    // Generate PDF
    try {
      const pdfBuffer = await generateHallTicketPDF(hallTicket, student, exam);
      
      // Save PDF to filesystem
      const uploadsDir = path.join(__dirname, '../uploads/halltickets');
      if (!fs.existsSync(uploadsDir)) {
        fs.mkdirSync(uploadsDir, { recursive: true });
      }
      
      const filename = `HallTicket_${student.rollNo}_${examId}.pdf`;
      const filepath = path.join(uploadsDir, filename);
      fs.writeFileSync(filepath, pdfBuffer);
      
      hallTicket.pdfUrl = `/uploads/halltickets/${filename}`;
      await hallTicket.save();
      
    // Send email with PDF attachment
      await emailService.sendHallTicketEmail(hallTicket, student, exam, pdfBuffer);
      
      // Emit Socket.IO event for real-time notification
      try {
        const io = require('../utils/io').getIo();
        if (io) {
          const ticketData = {
            id: hallTicket._id.toString(),
            examTitle: hallTicket.examTitle,
            examDate: hallTicket.examDate,
            rollNo: hallTicket.rollNo,
            studentName: hallTicket.studentName,
            hallId: hallTicket.hallId,
            seatNumber: hallTicket.seatNumber,
            benchNumber: hallTicket.benchNumber,
            startTime: hallTicket.startTime,
            endTime: hallTicket.endTime,
            qrCode: hallTicket.qrCodeUrl,
            status: hallTicket.status,
            generatedAt: hallTicket.generatedAt
          };
          
          // Emit to specific student's room
          io.to(`user:${studentId}`).emit('hall_ticket_generated', {
            hallTicket: ticketData,
            message: `Your hall ticket for ${exam.title} is ready!`
          });
          
          console.log(`✅ Socket.IO notification sent to student ${studentId}`);
        }
      } catch (socketErr) {
        console.error('Failed to emit hall_ticket_generated event:', socketErr.message);
      }
      
    } catch (pdfErr) {
      console.error('PDF generation/email error:', pdfErr.message);
      // Don't fail the hall ticket generation if PDF/email fails
    }
    
    return hallTicket;
    
  } catch (err) {
    console.error('generateSingleHallTicket error:', err);
    throw err;
  }
};

/**
 * Download hall ticket PDF
 * GET /api/hallticket/download/:ticketId
 */
exports.downloadHallTicket = async (req, res) => {
  try {
    const { ticketId } = req.params;
    
    const hallTicket = await HallTicket.findById(ticketId)
      .populate('studentId', 'name rollNo email department semester')
      .populate('examId', 'title examDate startTime endTime duration');
    
    if (!hallTicket) {
      return res.status(404).json({ 
        success: false, 
        message: 'Hall ticket not found' 
      });
    }
    
    // Check if PDF exists
    if (hallTicket.pdfUrl) {
      const filepath = path.join(__dirname, '..', hallTicket.pdfUrl);
      if (fs.existsSync(filepath)) {
        // Mark as downloaded
        await hallTicket.markDownloaded();
        
        const filename = `HallTicket_${hallTicket.rollNo}_${hallTicket.examTitle.replace(/\s+/g, '_')}.pdf`;
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
        return res.sendFile(filepath);
      }
    }
    
    // If PDF doesn't exist, generate on-the-fly
    const pdfBuffer = await generateHallTicketPDF(
      hallTicket, 
      hallTicket.studentId, 
      hallTicket.examId
    );
    
    // Mark as downloaded
    await hallTicket.markDownloaded();
    
    const filename = `HallTicket_${hallTicket.rollNo}_${hallTicket.examTitle.replace(/\s+/g, '_')}.pdf`;
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    return res.send(pdfBuffer);
    
  } catch (err) {
    console.error('downloadHallTicket error:', err);
    return res.status(500).json({ 
      success: false, 
      message: 'Failed to download hall ticket',
      error: err.message 
    });
  }
};

/**
 * Regenerate hall ticket (Admin only)
 * POST /api/hallticket/regenerate/:ticketId
 */
exports.regenerateHallTicket = async (req, res) => {
  try {
    const { ticketId } = req.params;
    
    const hallTicket = await HallTicket.findById(ticketId)
      .populate('studentId', 'name rollNo email department semester')
      .populate('examId', 'title examDate startTime endTime duration');
    
    if (!hallTicket) {
      return res.status(404).json({ 
        success: false, 
        message: 'Hall ticket not found' 
      });
    }
    
    // Regenerate QR code with student details
    const qrData = await generateHallTicketQR({
      studentId: hallTicket.studentId._id.toString(),
      examId: hallTicket.examId._id.toString(),
      hallId: hallTicket.hallId,
      benchNumber: hallTicket.benchNumber,
      seatNumber: hallTicket.seatNumber,
      rollNo: hallTicket.rollNo,
      studentName: hallTicket.studentId.name,
      examTitle: hallTicket.examId.title,
      examDate: hallTicket.examId.examDate,
      branch: hallTicket.studentId.department,
      semester: hallTicket.studentId.semester
    });
    
    hallTicket.qrData = qrData.qrData;
    hallTicket.qrCodeUrl = qrData.qrCode;
    hallTicket.generatedAt = new Date();
    
    await hallTicket.save();
    
    // Regenerate PDF
    const pdfBuffer = await generateHallTicketPDF(
      hallTicket, 
      hallTicket.studentId, 
      hallTicket.examId
    );
    
    // Save PDF
    const uploadsDir = path.join(__dirname, '../uploads/halltickets');
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }
    
    const filename = `HallTicket_${hallTicket.rollNo}_${hallTicket.examId._id}.pdf`;
    const filepath = path.join(uploadsDir, filename);
    fs.writeFileSync(filepath, pdfBuffer);
    
    hallTicket.pdfUrl = `/uploads/halltickets/${filename}`;
    await hallTicket.save();
    
    return res.json({
      success: true,
      message: 'Hall ticket regenerated successfully',
      hallTicket
    });
    
  } catch (err) {
    console.error('regenerateHallTicket error:', err);
    return res.status(500).json({ 
      success: false, 
      message: 'Failed to regenerate hall ticket',
      error: err.message 
    });
  }
};

/**
 * Bulk email hall tickets
 * POST /api/hallticket/bulk-email
 * Body: { examId, studentIds: [] } (optional studentIds, sends to all if not provided)
 */
exports.bulkEmailHallTickets = async (req, res) => {
  try {
    const { examId, studentIds } = req.body;
    
    if (!examId) {
      return res.status(400).json({ 
        success: false, 
        message: 'examId required' 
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
    
    // Build query
    const query = { examId };
    if (studentIds && Array.isArray(studentIds) && studentIds.length > 0) {
      query.studentId = { $in: studentIds };
    }
    
    const hallTickets = await HallTicket.find(query)
      .populate('studentId', 'name rollNo email department semester')
      .populate('examId', 'title examDate startTime endTime duration');
    
    const results = {
      total: hallTickets.length,
      sent: 0,
      failed: 0,
      errors: []
    };
    
    // Send emails (with rate limiting - batch of 10 at a time)
    for (let i = 0; i < hallTickets.length; i += 10) {
      const batch = hallTickets.slice(i, i + 10);
      
      await Promise.all(batch.map(async (hallTicket) => {
        try {
          // Generate PDF if it doesn't exist
          let pdfBuffer;
          
          if (hallTicket.pdfUrl) {
            const filepath = path.join(__dirname, '..', hallTicket.pdfUrl);
            if (fs.existsSync(filepath)) {
              pdfBuffer = fs.readFileSync(filepath);
            }
          }
          
          if (!pdfBuffer) {
            pdfBuffer = await generateHallTicketPDF(
              hallTicket, 
              hallTicket.studentId, 
              hallTicket.examId
            );
          }
          
          // Send email
          const emailResult = await emailService.sendHallTicketEmail(
            hallTicket,
            hallTicket.studentId,
            hallTicket.examId,
            pdfBuffer
          );
          
          if (emailResult.success) {
            results.sent += 1;
          } else {
            results.failed += 1;
            results.errors.push({
              studentId: hallTicket.studentId._id,
              rollNo: hallTicket.rollNo,
              error: emailResult.error
            });
          }
          
        } catch (err) {
          results.failed += 1;
          results.errors.push({
            studentId: hallTicket.studentId._id,
            rollNo: hallTicket.rollNo,
            error: err.message
          });
        }
      }));
      
      // Wait 2 seconds between batches to avoid rate limiting
      if (i + 10 < hallTickets.length) {
        await new Promise(resolve => setTimeout(resolve, 2000));
      }
    }
    
    return res.json({
      success: true,
      message: `Sent ${results.sent} of ${results.total} hall tickets`,
      results
    });
    
  } catch (err) {
    console.error('bulkEmailHallTickets error:', err);
    return res.status(500).json({ 
      success: false, 
      message: 'Failed to send bulk emails',
      error: err.message 
    });
  }
};

/**
 * Generate hall tickets in bulk for an exam (from existing allocations)
 * POST /api/hallticket/generate-bulk
 * Body: { examId }
 */
exports.generateBulkHallTickets = async (req, res) => {
  try {
    const { examId, studentIds } = req.body;
    
    if (!examId) {
      return res.status(400).json({ 
        success: false, 
        message: 'examId required' 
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
    
    // Fetch seating allocations
    const SeatingAllocation = require('../models/SeatingAllocation');
    const query = { examId };
    
    // Filter by specific students if provided
    if (studentIds && Array.isArray(studentIds) && studentIds.length > 0) {
      query.studentId = { $in: studentIds };
    }
    
    const allocations = await SeatingAllocation.find(query)
      .populate('studentId', 'name rollNo email department semester');
    
    if (allocations.length === 0) {
      return res.status(404).json({ 
        success: false, 
        message: 'No seating allocations found. Please allocate seats first.' 
      });
    }
    
    const results = {
      total: allocations.length,
      generated: 0,
      errors: 0,
      emailsSent: 0,
      errorDetails: []
    };
    
    // Generate hall tickets
    for (const allocation of allocations) {
      try {
        const { studentId, hallId, benchNumber, seatNumber } = allocation;
        
        if (!studentId || !studentId._id) {
          results.errors += 1;
          results.errorDetails.push({
            studentId: 'unknown',
            error: 'Invalid student reference'
          });
          continue;
        }
        
        // Check if hall ticket already exists
        let hallTicket = await HallTicket.findOne({ 
          studentId: studentId._id, 
          examId 
        });
        
        if (hallTicket) {
          // Update existing
          hallTicket.hallId = hallId;
          hallTicket.benchNumber = benchNumber;
          hallTicket.seatNumber = seatNumber;
        } else {
          // Create new
          hallTicket = new HallTicket({
            studentId: studentId._id,
            examId,
            rollNo: studentId.rollNo,
            studentName: studentId.name,
            examTitle: exam.title,
            examDate: exam.examDate,
            startTime: exam.startTime,
            endTime: exam.endTime,
            hallId,
            benchNumber,
            seatNumber,
            examDetails: {
              subject: exam.subject,
              session: exam.session,
              duration: exam.duration
            }
          });
        }
        
        // Generate QR code with full student details for Google Lens
        const qrData = await generateHallTicketQR({
          studentId: studentId._id.toString(),
          examId: examId.toString(),
          hallId,
          benchNumber,
          seatNumber,
          rollNo: studentId.rollNo,
          studentName: studentId.name,
          examTitle: exam.title,
          examDate: exam.examDate,
          branch: studentId.department || studentId.branch,
          semester: studentId.semester
        });
        
        hallTicket.qrData = qrData.qrData;
        hallTicket.qrCodeUrl = qrData.qrCode;
        hallTicket.status = 'generated';
        hallTicket.generatedAt = new Date();
        
        await hallTicket.save();
        
        // Generate PDF
        try {
          const pdfBuffer = await generateHallTicketPDF(hallTicket, studentId, exam);
          
          // Save PDF to filesystem
          const uploadsDir = path.join(__dirname, '../uploads/halltickets');
          if (!fs.existsSync(uploadsDir)) {
            fs.mkdirSync(uploadsDir, { recursive: true });
          }
          
          const filename = `HallTicket_${studentId.rollNo}_${examId}.pdf`;
          const filepath = path.join(uploadsDir, filename);
          fs.writeFileSync(filepath, pdfBuffer);
          
          hallTicket.pdfUrl = `/uploads/halltickets/${filename}`;
          await hallTicket.save();
          
          // Send email
          const emailResult = await emailService.sendHallTicketEmail(
            hallTicket,
            studentId,
            exam,
            pdfBuffer
          );
          
          if (emailResult.success) {
            results.emailsSent += 1;
          }
          
          // Emit Socket.IO notification
          try {
            const io = require('../utils/io').getIo();
            if (io) {
              io.to(`user:${studentId._id}`).emit('hall_ticket_generated', {
                hallTicket: {
                  id: hallTicket._id.toString(),
                  examTitle: hallTicket.examTitle,
                  rollNo: hallTicket.rollNo,
                  hallId: hallTicket.hallId,
                  seatNumber: hallTicket.seatNumber,
                  qrCode: hallTicket.qrCodeUrl
                },
                message: `Your hall ticket for ${exam.title} is ready!`
              });
            }
          } catch (socketErr) {
            console.error('Socket.IO error:', socketErr.message);
          }
          
        } catch (pdfErr) {
          console.error('PDF/Email error for student', studentId.rollNo, ':', pdfErr.message);
          // Don't fail the entire process
        }
        
        results.generated += 1;
        
      } catch (err) {
        results.errors += 1;
        results.errorDetails.push({
          studentId: allocation.studentId?._id || 'unknown',
          error: err.message
        });
      }
    }
    
    return res.json({
      success: true,
      message: `Generated ${results.generated} hall tickets`,
      ...results
    });
    
  } catch (err) {
    console.error('generateBulkHallTickets error:', err);
    return res.status(500).json({ 
      success: false, 
      message: 'Failed to generate bulk hall tickets',
      error: err.message 
    });
  }
};

/**
 * Generate and email hall tickets for given students
 * POST /api/hallticket/generate-and-email
 * Body: { examId, studentIds: [] }
 */
exports.generateAndEmail = async (req, res) => {
  try {
    const { examId, studentIds } = req.body;
    if (!examId || !studentIds || !Array.isArray(studentIds) || studentIds.length === 0) {
      return res.status(400).json({ success: false, message: 'examId and studentIds array required' });
    }

    const results = [];
    for (const sid of studentIds) {
      try {
        // Attempt to find allocation for this student
        // Allocation retrieval could be custom; here we try to find an existing HallTicket allocation or fallback to empty
        const existing = await HallTicket.findOne({ studentId: sid, examId });
        let allocation = { hallId: '', hallName: '', benchNumber: '', seatNumber: '' };
        if (existing) {
          allocation = {
            hallId: existing.hallId || existing.roomNumber || '',
            hallName: existing.building || '',
            benchNumber: existing.benchNumber || '',
            seatNumber: existing.seatNumber || ''
          };
        } else {
          // Try to look up seating allocation collection if exists
          try {
            const allocRes = await require('../models/SeatingAllocation')?.findOne({ examId, 'students.studentId': sid }).lean();
            if (allocRes) {
              const st = (allocRes.students || []).find(s => String(s.studentId) === String(sid));
              if (st) allocation = { hallId: st.hallId || '', hallName: st.hallName || '', benchNumber: st.benchNumber || '', seatNumber: st.seatNumber || '' };
            }
          } catch (e) {
            // ignore
          }
        }

        const hallTicket = await exports.generateSingleHallTicket(examId, sid, allocation);
        results.push({ studentId: sid, ok: true, hallTicketId: hallTicket._id, pdfUrl: hallTicket.pdfUrl });
      } catch (err) {
        results.push({ studentId: sid, ok: false, error: err.message });
      }
    }

    return res.json({ success: true, message: `Processed ${results.length} students`, results });
  } catch (err) {
    console.error('generateAndEmail error:', err);
    return res.status(500).json({ success: false, message: 'Failed to generate and email hall tickets', error: err.message });
  }
};

/**
 * Get hall ticket status for a student-exam pair
 * GET /api/hallticket/status/:studentId/:examId
 */
exports.getHallTicketStatus = async (req, res) => {
  try {
    const { studentId, examId } = req.params;
    
    // Check payment status
    const payment = await Payment.findOne({ studentId, examId, status: 'PAID' });
    
    // Check hall ticket
    const hallTicket = await HallTicket.findOne({ studentId, examId });
    
    const status = {
      hasPaid: !!payment,
      hasHallTicket: !!hallTicket,
      ticketStatus: hallTicket?.status || 'not_generated',
      canDownload: !!payment && !!hallTicket
    };
    
    if (payment) {
      status.paymentDate = payment.paidAt;
      status.amount = payment.amount;
    }
    
    if (hallTicket) {
      status.hallTicketId = hallTicket._id;
      status.generatedAt = hallTicket.generatedAt;
      status.downloadCount = hallTicket.downloadCount;
    }
    
    return res.json({
      success: true,
      status
    });
    
  } catch (err) {
    console.error('getHallTicketStatus error:', err);
    return res.status(500).json({ 
      success: false, 
      error: err.message 
    });
  }
};

/**
 * Send email for a single hall ticket
 * POST /api/hallticket/send-email
 * Body: { ticketId }
 */
exports.sendSingleEmail = async (req, res) => {
  try {
    const { ticketId } = req.body;
    
    if (!ticketId) {
      return res.status(400).json({ success: false, message: 'ticketId required' });
    }
    
    // Find the hall ticket
    const hallTicket = await HallTicket.findById(ticketId)
      .populate('studentId', 'name rollNo email department semester')
      .populate('examId', 'title subject date startTime endTime duration');
    
    if (!hallTicket) {
      return res.status(404).json({ success: false, message: 'Hall ticket not found' });
    }
    
    const student = hallTicket.studentId;
    const exam = hallTicket.examId;
    
    if (!student?.email) {
      return res.status(400).json({ success: false, message: 'Student email not found' });
    }
    
    // Generate PDF if not already generated
    let pdfBuffer = null;
    try {
      pdfBuffer = await generateHallTicketPDF(hallTicket, student, exam);
    } catch (pdfErr) {
      console.error('PDF generation error:', pdfErr.message);
    }
    
    // Send email
    const emailResult = await emailService.sendHallTicketEmail(
      hallTicket,
      student,
      exam,
      pdfBuffer
    );
    
    if (emailResult.success) {
      hallTicket.emailSentAt = new Date();
      await hallTicket.save();
      
      return res.json({
        success: true,
        message: `Hall ticket sent to ${student.email}`,
        email: student.email
      });
    } else {
      return res.status(500).json({
        success: false,
        message: 'Failed to send email: ' + (emailResult.error || 'Unknown error')
      });
    }
    
  } catch (err) {
    console.error('sendSingleEmail error:', err);
    return res.status(500).json({ 
      success: false, 
      error: err.message 
    });
  }
};

module.exports = exports;
