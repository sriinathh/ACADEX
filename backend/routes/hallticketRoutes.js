const express = require('express');
const router = express.Router();
const QRCode = require('qrcode');
const crypto = require('crypto');
const auth = require('../middleware/auth');
const User = require('../models/User');
const Exam = require('../models/Exam');

// Simple secret for verification (in production use env variable)
const VERIFY_SECRET = 'ACADEX_HALL_TICKET_2024';

/**
 * Generate verification code for QR
 */
function generateVerificationCode(studentId, examId) {
  const data = `${studentId}-${examId}-${VERIFY_SECRET}`;
  return crypto.createHash('md5').update(data).digest('hex').substring(0, 8).toUpperCase();
}

/**
 * GET /api/hallticket/generate
 * Generate hall ticket for logged-in student with exam details
 */
router.get('/generate', auth, async (req, res) => {
  try {
    const studentId = req.user.id;
    
    // Fetch student from database
    const student = await User.findById(studentId);
    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found' });
    }
    
    // Get upcoming exams for this student's department/branch
    const exams = await Exam.find({
      $or: [
        { department: student.branch },
        { department: student.department },
        { section: student.section }
      ],
      examDate: { $gte: new Date() }
    }).sort({ examDate: 1 }).limit(5);
    
    // Build student data
    const studentData = {
      id: student._id.toString(),
      name: student.name || 'N/A',
      rollNo: student.rollNo || student.studentId || 'N/A',
      branch: student.branch || student.department || 'N/A',
      year: student.year || student.class || 'N/A',
      section: student.section || 'N/A',
      email: student.email || 'N/A'
    };
    
    // Generate verification code
    const verifyCode = generateVerificationCode(student._id.toString(), 'EXAM2024');
    
    // Create PLAIN TEXT for QR (readable by Google Scanner)
    // Format: Each line is readable when scanned
    const qrText = `═══════════════════════
    HALL TICKET
═══════════════════════
Name: ${studentData.name}
Roll No: ${studentData.rollNo}
Branch: ${studentData.branch}
Year: ${studentData.year}
Section: ${studentData.section}
───────────────────────
Verify Code: ${verifyCode}
───────────────────────
Status: ✓ VALID
═══════════════════════`;
    
    // Generate QR code as base64 image
    const qrCodeImage = await QRCode.toDataURL(qrText, {
      width: 300,
      margin: 2,
      color: { dark: '#000000', light: '#FFFFFF' },
      errorCorrectionLevel: 'M'
    });
    
    return res.json({
      success: true,
      student: studentData,
      exams: exams.map(e => ({
        id: e._id,
        title: e.title,
        course: e.courseName || e.course,
        courseCode: e.courseCode,
        date: e.examDate || e.date,
        time: e.startTime ? `${e.startTime} - ${e.endTime}` : e.time,
        room: e.rooms && e.rooms.length > 0 ? e.rooms[0].roomNumber : 'TBA'
      })),
      qrCode: qrCodeImage,
      qrText: qrText,
      verifyCode: verifyCode
    });
    
  } catch (err) {
    console.error('Hall ticket generate error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
});

/**
 * POST /api/hallticket/verify
 * Verify a hall ticket by scanning QR or entering verify code
 */
router.post('/verify', async (req, res) => {
  try {
    const { qrText, verifyCode, rollNo } = req.body;
    
    let extractedCode = verifyCode;
    let extractedRollNo = rollNo;
    
    // If QR text is provided, extract the verify code from it
    if (qrText) {
      const codeMatch = qrText.match(/Verify Code:\s*([A-Z0-9]+)/i);
      if (codeMatch) {
        extractedCode = codeMatch[1].toUpperCase();
      }
      
      const rollMatch = qrText.match(/Roll No:\s*(.+)/i);
      if (rollMatch) {
        extractedRollNo = rollMatch[1].trim();
      }
    }
    
    if (!extractedCode && !extractedRollNo) {
      return res.status(400).json({ 
        success: false, 
        valid: false,
        message: 'Please provide QR text, verify code, or roll number' 
      });
    }
    
    // Find student by roll number
    let student = null;
    if (extractedRollNo) {
      student = await User.findOne({
        $or: [
          { rollNo: extractedRollNo },
          { studentId: extractedRollNo }
        ]
      });
    }
    
    if (!student) {
      return res.json({
        success: true,
        valid: false,
        message: 'Student not found with this roll number'
      });
    }
    
    // Verify the code
    const expectedCode = generateVerificationCode(student._id.toString(), 'EXAM2024');
    const isValid = extractedCode ? (extractedCode.toUpperCase() === expectedCode) : true;
    
    if (!isValid) {
      return res.json({
        success: true,
        valid: false,
        message: 'Invalid verification code - Hall ticket may be tampered'
      });
    }
    
    // Return verified student details
    return res.json({
      success: true,
      valid: true,
      message: 'Hall ticket is VALID ✓',
      student: {
        name: student.name,
        rollNo: student.rollNo || student.studentId,
        branch: student.branch || student.department,
        year: student.year || student.class,
        section: student.section,
        email: student.email
      },
      verifyCode: expectedCode
    });
    
  } catch (err) {
    console.error('Hall ticket verify error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
});

/**
 * GET /api/hallticket/verify/:rollNo
 * Quick verify by roll number (for public access via QR scan)
 */
router.get('/verify/:rollNo', async (req, res) => {
  try {
    const { rollNo } = req.params;
    const { code } = req.query;
    
    const student = await User.findOne({
      $or: [
        { rollNo: rollNo },
        { studentId: rollNo }
      ]
    });
    
    if (!student) {
      return res.json({
        success: true,
        valid: false,
        message: 'Student not found'
      });
    }
    
    // Check verify code if provided
    if (code) {
      const expectedCode = generateVerificationCode(student._id.toString(), 'EXAM2024');
      if (code.toUpperCase() !== expectedCode) {
        return res.json({
          success: true,
          valid: false,
          message: 'Invalid verification code'
        });
      }
    }
    
    return res.json({
      success: true,
      valid: true,
      message: 'Hall ticket VERIFIED ✓',
      student: {
        name: student.name,
        rollNo: student.rollNo || student.studentId,
        branch: student.branch || student.department,
        year: student.year,
        section: student.section
      }
    });
    
  } catch (err) {
    console.error('Verify error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
});

module.exports = router;
