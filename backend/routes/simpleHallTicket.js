const express = require('express');
const router = express.Router();
const QRCode = require('qrcode');
const auth = require('../middleware/auth');
const User = require('../models/User');

/**
 * GET /api/simple-hallticket/my-ticket
 * Get hall ticket for logged-in student with plain text QR
 */
router.get('/my-ticket', auth, async (req, res) => {
  try {
    const studentId = req.user.id;
    
    // Fetch student from database
    const student = await User.findById(studentId);
    
    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found' });
    }
    
    // Build student data from database
    const studentData = {
      name: student.name || 'N/A',
      rollNo: student.rollNo || student.studentId || 'N/A',
      branch: student.branch || student.department || 'N/A',
      year: student.year || student.class || 'N/A',
      section: student.section || 'N/A'
    };
    
    // Create PLAIN TEXT for QR (readable by Google Scanner)
    const qrText = `Name: ${studentData.name}
Roll No: ${studentData.rollNo}
Branch: ${studentData.branch}
Year: ${studentData.year}
Section: ${studentData.section}`;
    
    // Generate QR code as base64 image
    const qrCodeImage = await QRCode.toDataURL(qrText, {
      width: 250,
      margin: 2,
      color: { dark: '#000000', light: '#FFFFFF' }
    });
    
    return res.json({
      success: true,
      student: studentData,
      qrCode: qrCodeImage,
      qrText: qrText
    });
    
  } catch (err) {
    console.error('Hall ticket error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
});

/**
 * GET /api/simple-hallticket/all-students
 * Get all students (for testing/admin)
 */
router.get('/all-students', auth, async (req, res) => {
  try {
    const students = await User.find({ roles: { $in: ['student'] } })
      .select('name rollNo studentId branch department year class section')
      .limit(20);
    
    return res.json({
      success: true,
      students: students.map(s => ({
        _id: s._id,
        name: s.name,
        rollNo: s.rollNo || s.studentId || 'N/A',
        branch: s.branch || s.department || 'N/A',
        year: s.year || s.class || 'N/A',
        section: s.section || 'N/A'
      }))
    });
  } catch (err) {
    console.error('Get students error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
});

/**
 * GET /api/simple-hallticket/student/:id
 * Get hall ticket for specific student (admin use)
 */
router.get('/student/:id', auth, async (req, res) => {
  try {
    const student = await User.findById(req.params.id);
    
    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found' });
    }
    
    const studentData = {
      name: student.name || 'N/A',
      rollNo: student.rollNo || student.studentId || 'N/A',
      branch: student.branch || student.department || 'N/A',
      year: student.year || student.class || 'N/A',
      section: student.section || 'N/A'
    };
    
    // Plain text QR content
    const qrText = `Name: ${studentData.name}
Roll No: ${studentData.rollNo}
Branch: ${studentData.branch}
Year: ${studentData.year}
Section: ${studentData.section}`;
    
    const qrCodeImage = await QRCode.toDataURL(qrText, {
      width: 250,
      margin: 2,
      color: { dark: '#000000', light: '#FFFFFF' }
    });
    
    return res.json({
      success: true,
      student: studentData,
      qrCode: qrCodeImage,
      qrText: qrText
    });
    
  } catch (err) {
    console.error('Hall ticket error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
});

module.exports = router;
