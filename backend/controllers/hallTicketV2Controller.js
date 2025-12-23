/**
 * Hall Ticket V2 Controller
 * Production-ready controller for QR-based hall ticket system
 * QR codes contain public URLs for Google Lens compatibility
 */
const HallTicketV2 = require('../models/HallTicketV2');
const User = require('../models/User');
const Exam = require('../models/Exam');
const QRCode = require('qrcode');

// Base URL for verification (update in production)
const getBaseUrl = () => {
  return process.env.FRONTEND_URL || 'http://localhost:3000';
};

/**
 * Generate QR Code with public verification URL
 */
const generateQRCode = async (ticketId) => {
  const verificationURL = `${getBaseUrl()}/hallticket/verify/${ticketId}`;
  
  try {
    // Generate QR code as base64 data URL
    const qrCodeDataURL = await QRCode.toDataURL(verificationURL, {
      width: 300,
      margin: 2,
      color: {
        dark: '#000000',
        light: '#FFFFFF'
      },
      errorCorrectionLevel: 'H' // High error correction for better scanning
    });
    
    return {
      qrCodeURL: qrCodeDataURL,
      verificationURL
    };
  } catch (error) {
    console.error('QR Code generation error:', error);
    throw new Error('Failed to generate QR code');
  }
};

/**
 * @route   POST /api/hallticket-v2/generate
 * @desc    Generate hall ticket for student after exam registration
 * @access  Private (Student/Admin)
 */
exports.generateHallTicket = async (req, res) => {
  try {
    const { examId, studentId } = req.body;
    const requesterId = req.user?.id || req.user?._id;
    
    // Validate required fields
    if (!examId) {
      return res.status(400).json({ 
        success: false, 
        message: 'Exam ID is required' 
      });
    }
    
    // Use requester's ID if studentId not provided (student generating own ticket)
    const targetStudentId = studentId || requesterId;
    
    // Check if hall ticket already exists
    const existingTicket = await HallTicketV2.findOne({ 
      studentId: targetStudentId, 
      examId 
    });
    
    if (existingTicket) {
      return res.status(400).json({ 
        success: false, 
        message: 'Hall ticket already generated for this exam',
        hallTicket: existingTicket
      });
    }
    
    // Fetch student details
    const student = await User.findById(targetStudentId);
    if (!student) {
      return res.status(404).json({ 
        success: false, 
        message: 'Student not found' 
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
    
    // Generate unique ticket ID
    const ticketId = HallTicketV2.generateTicketId();
    
    // Generate QR Code
    const { qrCodeURL, verificationURL } = await generateQRCode(ticketId);
    
    // Create hall ticket
    const hallTicket = new HallTicketV2({
      ticketId,
      studentId: targetStudentId,
      examId,
      studentDetails: {
        name: student.name,
        rollNumber: student.rollNo || student.rollNumber || `STU-${Date.now()}`,
        email: student.email,
        department: student.department,
        year: student.class || student.year,
        semester: student.semester,
        profilePic: student.profilePic
      },
      examDetails: {
        examName: exam.title,
        subject: exam.courseName || exam.course,
        courseCode: exam.courseCode,
        examDate: exam.examDate || new Date(exam.date),
        examTime: exam.startTime && exam.endTime 
          ? `${exam.startTime} - ${exam.endTime}` 
          : exam.time,
        startTime: exam.startTime,
        endTime: exam.endTime,
        duration: exam.duration,
        totalMarks: exam.totalMarks
      },
      venueDetails: {
        examCenter: 'Main Campus Examination Hall',
        building: exam.rooms?.[0]?.building || 'Block A',
        hallNumber: exam.rooms?.[0]?.roomNumber || 'Hall 1',
        roomNumber: exam.rooms?.[0]?.roomNumber,
        floor: exam.rooms?.[0]?.floor || 'Ground Floor',
        seatNumber: `S-${Math.floor(Math.random() * 100) + 1}`, // Auto-assign
        benchNumber: Math.floor(Math.random() * 50) + 1
      },
      qrCodeURL,
      verificationURL,
      status: 'active',
      paymentStatus: exam.paymentRequired ? 'pending' : 'waived',
      generatedAt: new Date(),
      generatedBy: requesterId,
      expiresAt: new Date(exam.examDate || exam.date).getTime() + 24 * 60 * 60 * 1000 // 24 hours after exam
    });
    
    await hallTicket.save();
    
    // Emit socket event for real-time update
    const io = req.app.get('io');
    if (io) {
      io.to(`user:${targetStudentId}`).emit('hall_ticket_generated', {
        ticketId: hallTicket.ticketId,
        examName: exam.title,
        message: 'Your hall ticket has been generated!'
      });
    }
    
    res.status(201).json({
      success: true,
      message: 'Hall ticket generated successfully',
      hallTicket: {
        ticketId: hallTicket.ticketId,
        qrCodeURL: hallTicket.qrCodeURL,
        verificationURL: hallTicket.verificationURL,
        studentDetails: hallTicket.studentDetails,
        examDetails: hallTicket.examDetails,
        venueDetails: hallTicket.venueDetails,
        status: hallTicket.status,
        paymentStatus: hallTicket.paymentStatus,
        generatedAt: hallTicket.generatedAt
      }
    });
    
  } catch (error) {
    console.error('Generate hall ticket error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to generate hall ticket',
      error: error.message 
    });
  }
};

/**
 * @route   GET /api/hallticket-v2/verify/:ticketId
 * @desc    Public verification endpoint - No auth required
 * @access  Public
 */
exports.verifyHallTicket = async (req, res) => {
  try {
    const { ticketId } = req.params;
    
    if (!ticketId) {
      return res.status(400).json({
        success: false,
        message: 'Ticket ID is required',
        verification: {
          isValid: false,
          reason: 'Missing ticket ID'
        }
      });
    }
    
    // Find the hall ticket
    const hallTicket = await HallTicketV2.findOne({ ticketId })
      .populate('studentId', 'name email profilePic')
      .populate('examId', 'title');
    
    if (!hallTicket) {
      return res.status(404).json({
        success: false,
        message: 'Hall ticket not found',
        verification: {
          isValid: false,
          reason: 'Invalid QR Code - Ticket not found in system',
          ticketId
        }
      });
    }
    
    // Check ticket validity
    const validityCheck = hallTicket.isValidForVerification();
    
    // Record verification attempt
    await hallTicket.recordVerification({
      ipAddress: req.ip || req.connection?.remoteAddress,
      userAgent: req.get('User-Agent')
    });
    
    // Build response
    const response = {
      success: true,
      message: validityCheck.valid ? 'Hall ticket verified successfully' : validityCheck.reason,
      verification: {
        isValid: validityCheck.valid,
        reason: validityCheck.reason,
        ticketId: hallTicket.ticketId,
        status: hallTicket.status,
        paymentStatus: hallTicket.paymentStatus,
        verifiedAt: new Date().toISOString(),
        verificationCount: hallTicket.verificationCount
      },
      hallTicket: {
        ticketId: hallTicket.ticketId,
        studentDetails: {
          name: hallTicket.studentDetails.name,
          rollNumber: hallTicket.studentDetails.rollNumber,
          email: hallTicket.studentDetails.email,
          department: hallTicket.studentDetails.department,
          year: hallTicket.studentDetails.year,
          semester: hallTicket.studentDetails.semester,
          profilePic: hallTicket.studentDetails.profilePic
        },
        examDetails: {
          examName: hallTicket.examDetails.examName,
          subject: hallTicket.examDetails.subject,
          courseCode: hallTicket.examDetails.courseCode,
          examDate: hallTicket.examDetails.examDate,
          formattedDate: hallTicket.formattedExamDate,
          examTime: hallTicket.examDetails.examTime,
          duration: hallTicket.examDetails.duration,
          totalMarks: hallTicket.examDetails.totalMarks
        },
        venueDetails: {
          examCenter: hallTicket.venueDetails.examCenter,
          building: hallTicket.venueDetails.building,
          hallNumber: hallTicket.venueDetails.hallNumber,
          roomNumber: hallTicket.venueDetails.roomNumber,
          floor: hallTicket.venueDetails.floor,
          seatNumber: hallTicket.venueDetails.seatNumber,
          benchNumber: hallTicket.venueDetails.benchNumber
        },
        generatedAt: hallTicket.generatedAt,
        examStatus: hallTicket.examStatus
      }
    };
    
    res.status(200).json(response);
    
  } catch (error) {
    console.error('Verify hall ticket error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Verification failed',
      verification: {
        isValid: false,
        reason: 'Server error during verification'
      },
      error: error.message 
    });
  }
};

/**
 * @route   GET /api/hallticket-v2/my-tickets
 * @desc    Get all hall tickets for logged-in student
 * @access  Private
 */
exports.getMyHallTickets = async (req, res) => {
  try {
    const studentId = req.user?.id || req.user?._id;
    
    const hallTickets = await HallTicketV2.find({ studentId })
      .sort({ 'examDetails.examDate': -1 })
      .lean();
    
    res.status(200).json({
      success: true,
      count: hallTickets.length,
      hallTickets: hallTickets.map(ticket => ({
        ticketId: ticket.ticketId,
        qrCodeURL: ticket.qrCodeURL,
        verificationURL: ticket.verificationURL,
        studentDetails: ticket.studentDetails,
        examDetails: ticket.examDetails,
        venueDetails: ticket.venueDetails,
        status: ticket.status,
        paymentStatus: ticket.paymentStatus,
        generatedAt: ticket.generatedAt,
        downloadCount: ticket.downloadCount
      }))
    });
    
  } catch (error) {
    console.error('Get my hall tickets error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch hall tickets',
      error: error.message 
    });
  }
};

/**
 * @route   GET /api/hallticket-v2/ticket/:ticketId
 * @desc    Get single hall ticket by ticketId (for download)
 * @access  Private
 */
exports.getHallTicketById = async (req, res) => {
  try {
    const { ticketId } = req.params;
    const studentId = req.user?.id || req.user?._id;
    
    const hallTicket = await HallTicketV2.findOne({ ticketId });
    
    if (!hallTicket) {
      return res.status(404).json({
        success: false,
        message: 'Hall ticket not found'
      });
    }
    
    // Check ownership (unless admin)
    const isAdmin = req.user?.roles?.includes('admin');
    if (!isAdmin && hallTicket.studentId.toString() !== studentId.toString()) {
      return res.status(403).json({
        success: false,
        message: 'You can only access your own hall tickets'
      });
    }
    
    // Mark as downloaded
    await hallTicket.markDownloaded();
    
    res.status(200).json({
      success: true,
      hallTicket: {
        ticketId: hallTicket.ticketId,
        qrCodeURL: hallTicket.qrCodeURL,
        verificationURL: hallTicket.verificationURL,
        studentDetails: hallTicket.studentDetails,
        examDetails: hallTicket.examDetails,
        venueDetails: hallTicket.venueDetails,
        status: hallTicket.status,
        paymentStatus: hallTicket.paymentStatus,
        generatedAt: hallTicket.generatedAt,
        downloadCount: hallTicket.downloadCount
      }
    });
    
  } catch (error) {
    console.error('Get hall ticket by ID error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch hall ticket',
      error: error.message 
    });
  }
};

/**
 * @route   POST /api/hallticket-v2/bulk-generate
 * @desc    Generate hall tickets for multiple students (Admin/Seating Manager)
 * @access  Private (Admin/Seating)
 */
exports.bulkGenerateHallTickets = async (req, res) => {
  try {
    const { examId, studentIds } = req.body;
    const requesterId = req.user?.id || req.user?._id;
    
    if (!examId || !studentIds || !Array.isArray(studentIds)) {
      return res.status(400).json({
        success: false,
        message: 'Exam ID and student IDs array are required'
      });
    }
    
    const exam = await Exam.findById(examId);
    if (!exam) {
      return res.status(404).json({
        success: false,
        message: 'Exam not found'
      });
    }
    
    const results = {
      success: [],
      failed: [],
      skipped: []
    };
    
    for (const studentId of studentIds) {
      try {
        // Check if already exists
        const existing = await HallTicketV2.findOne({ studentId, examId });
        if (existing) {
          results.skipped.push({ studentId, reason: 'Already exists' });
          continue;
        }
        
        const student = await User.findById(studentId);
        if (!student) {
          results.failed.push({ studentId, reason: 'Student not found' });
          continue;
        }
        
        const ticketId = HallTicketV2.generateTicketId();
        const { qrCodeURL, verificationURL } = await generateQRCode(ticketId);
        
        const hallTicket = new HallTicketV2({
          ticketId,
          studentId,
          examId,
          studentDetails: {
            name: student.name,
            rollNumber: student.rollNo || `STU-${Date.now()}`,
            email: student.email,
            department: student.department,
            year: student.class,
            semester: student.semester,
            profilePic: student.profilePic
          },
          examDetails: {
            examName: exam.title,
            subject: exam.courseName || exam.course,
            courseCode: exam.courseCode,
            examDate: exam.examDate || new Date(exam.date),
            examTime: exam.startTime && exam.endTime 
              ? `${exam.startTime} - ${exam.endTime}` 
              : exam.time,
            startTime: exam.startTime,
            endTime: exam.endTime,
            duration: exam.duration,
            totalMarks: exam.totalMarks
          },
          venueDetails: {
            examCenter: 'Main Campus Examination Hall',
            building: exam.rooms?.[0]?.building || 'Block A',
            hallNumber: exam.rooms?.[0]?.roomNumber || 'Hall 1',
            seatNumber: `S-${results.success.length + 1}`,
            benchNumber: results.success.length + 1
          },
          qrCodeURL,
          verificationURL,
          status: 'active',
          paymentStatus: exam.paymentRequired ? 'pending' : 'waived',
          generatedBy: requesterId
        });
        
        await hallTicket.save();
        results.success.push({ studentId, ticketId });
        
        // Emit socket event
        const io = req.app.get('io');
        if (io) {
          io.to(`user:${studentId}`).emit('hall_ticket_generated', {
            ticketId,
            examName: exam.title
          });
        }
        
      } catch (err) {
        results.failed.push({ studentId, reason: err.message });
      }
    }
    
    res.status(200).json({
      success: true,
      message: `Generated ${results.success.length} hall tickets`,
      results
    });
    
  } catch (error) {
    console.error('Bulk generate error:', error);
    res.status(500).json({
      success: false,
      message: 'Bulk generation failed',
      error: error.message
    });
  }
};

/**
 * @route   PUT /api/hallticket-v2/update-payment/:ticketId
 * @desc    Update payment status for a hall ticket
 * @access  Private (Admin)
 */
exports.updatePaymentStatus = async (req, res) => {
  try {
    const { ticketId } = req.params;
    const { paymentStatus, paymentId, paymentAmount } = req.body;
    
    const hallTicket = await HallTicketV2.findOne({ ticketId });
    if (!hallTicket) {
      return res.status(404).json({
        success: false,
        message: 'Hall ticket not found'
      });
    }
    
    hallTicket.paymentStatus = paymentStatus;
    if (paymentId) hallTicket.paymentId = paymentId;
    if (paymentAmount) hallTicket.paymentAmount = paymentAmount;
    if (paymentStatus === 'paid') hallTicket.paidAt = new Date();
    
    await hallTicket.save();
    
    res.status(200).json({
      success: true,
      message: 'Payment status updated',
      hallTicket: {
        ticketId: hallTicket.ticketId,
        paymentStatus: hallTicket.paymentStatus,
        paidAt: hallTicket.paidAt
      }
    });
    
  } catch (error) {
    console.error('Update payment status error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update payment status',
      error: error.message
    });
  }
};

/**
 * @route   DELETE /api/hallticket-v2/cancel/:ticketId
 * @desc    Cancel a hall ticket
 * @access  Private (Admin)
 */
exports.cancelHallTicket = async (req, res) => {
  try {
    const { ticketId } = req.params;
    
    const hallTicket = await HallTicketV2.findOne({ ticketId });
    if (!hallTicket) {
      return res.status(404).json({
        success: false,
        message: 'Hall ticket not found'
      });
    }
    
    hallTicket.status = 'cancelled';
    hallTicket.isActive = false;
    await hallTicket.save();
    
    res.status(200).json({
      success: true,
      message: 'Hall ticket cancelled',
      ticketId
    });
    
  } catch (error) {
    console.error('Cancel hall ticket error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to cancel hall ticket',
      error: error.message
    });
  }
};

/**
 * @route   GET /api/hallticket-v2/exam/:examId
 * @desc    Get all hall tickets for an exam (Admin/Seating Manager)
 * @access  Private (Admin/Seating)
 */
exports.getHallTicketsByExam = async (req, res) => {
  try {
    const { examId } = req.params;
    
    const hallTickets = await HallTicketV2.find({ examId })
      .sort({ 'studentDetails.rollNumber': 1 })
      .lean();
    
    res.status(200).json({
      success: true,
      count: hallTickets.length,
      hallTickets
    });
    
  } catch (error) {
    console.error('Get hall tickets by exam error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch hall tickets',
      error: error.message
    });
  }
};
