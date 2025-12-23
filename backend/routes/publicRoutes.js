const express = require('express');
const router = express.Router();
const Certificate = require('../models/Certificate');
const Attendance = require('../models/Attendance');

// Public route - no auth required
// GET /api/certificate/verify/:certificateNumber
router.get('/verify/:certificateNumber', async (req, res) => {
  try {
    const { certificateNumber } = req.params;
    
    const result = await Certificate.verifyCertificate(certificateNumber);
    
    if (!result.valid) {
      return res.status(404).json(result);
    }
    
    res.json(result);
  } catch (err) {
    console.error('Certificate verification error:', err);
    res.status(500).json({ valid: false, error: err.message });
  }
});

// Public route - attendance summary for student (read-only)
// GET /api/public/attendance/:courseId/:studentId
router.get('/attendance/:courseId/:studentId', async (req, res) => {
  try {
    const { courseId, studentId } = req.params;
    
    const attendance = await Attendance.getStudentAttendance(studentId, courseId);
    
    res.json({
      courseId,
      studentId,
      ...attendance
    });
  } catch (err) {
    console.error('Public attendance error:', err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
