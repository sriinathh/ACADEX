const express = require('express');
const router = express.Router();
const mlService = require('../services/mlService');
const verifyToken = require('../middleware/auth');

/**
 * ML API Routes
 * All routes are protected and require authentication
 */

// Health check for ML service
router.get('/health', verifyToken, async (req, res) => {
  try {
    const health = await mlService.healthCheck();
    res.json(health);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Train ML model (Admin/Faculty only)
router.post('/train', verifyToken, async (req, res) => {
  try {
    const { modelType } = req.body;
    const result = await mlService.trainModel(modelType || 'RandomForest');
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get prediction for a student in a course
router.get('/predict/student/:studentId/course/:courseId', verifyToken, async (req, res) => {
  try {
    const { studentId, courseId } = req.params;
    
    // Authorization: Faculty can see any student, students can only see themselves
    if (req.user.roles.includes('student') && req.user._id.toString() !== studentId) {
      return res.status(403).json({ error: 'Unauthorized' });
    }
    
    const prediction = await mlService.predictStudent(studentId, courseId);
    res.json(prediction);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get predictions for all students in a course (Faculty only)
router.post('/predict/course/:courseId', verifyToken, async (req, res) => {
  try {
    if (!req.user.roles.includes('faculty') && !req.user.roles.includes('admin')) {
      return res.status(403).json({ error: 'Faculty access required' });
    }
    
    const { courseId } = req.params;
    const facultyId = req.user._id;
    
    const result = await mlService.predictCourse(courseId, facultyId);
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get faculty insights
router.get('/insights/faculty', verifyToken, async (req, res) => {
  try {
    if (!req.user.roles.includes('faculty') && !req.user.roles.includes('admin')) {
      return res.status(403).json({ error: 'Faculty access required' });
    }
    
    const facultyId = req.user._id;
    const insights = await mlService.getFacultyInsights(facultyId);
    res.json(insights);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get student's own ML predictions
router.get('/student/predictions', verifyToken, async (req, res) => {
  try {
    const MLPrediction = require('../models/MLPrediction');
    
    const predictions = await MLPrediction.find({
      studentId: req.user._id,
      predictionDate: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } // Last 30 days
    }).populate('courseId', 'title code').sort({ predictionDate: -1 });
    
    res.json(predictions);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get teaching health KPIs for faculty
router.get('/teaching-health', verifyToken, async (req, res) => {
  try {
    if (!req.user.roles.includes('faculty') && !req.user.roles.includes('admin')) {
      return res.status(403).json({ error: 'Faculty access required' });
    }
    
    const Course = require('../models/Course');
    const MLPrediction = require('../models/MLPrediction');
    const Assignment = require('../models/Assignment');
    const Submission = require('../models/Submission');
    const Attendance = require('../models/Attendance');
    
    const facultyId = req.user._id;
    
    // Get faculty courses
    const courses = await Course.find({ facultyId });
    const courseIds = courses.map(c => c._id);
    
    // Get all student IDs from courses
    const allStudentIds = courses.reduce((acc, course) => {
      return [...acc, ...course.students];
    }, []);
    const uniqueStudentIds = [...new Set(allStudentIds.map(id => id.toString()))];
    
    // Get predictions
    const predictions = await MLPrediction.find({
      courseId: { $in: courseIds },
      predictionDate: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) }
    });
    
    // Get assignments and submissions
    const assignments = await Assignment.find({ facultyId });
    const submissions = await Submission.find({
      assignment: { $in: assignments.map(a => a._id) }
    });
    
    // Get attendance
    const attendanceRecords = await Attendance.find({
      course: { $in: courseIds }
    });
    
    // Calculate metrics
    const highRiskCount = predictions.filter(p => p.riskLevel === 'HIGH').length;
    const mediumRiskCount = predictions.filter(p => p.riskLevel === 'MEDIUM').length;
    
    const pendingReviews = submissions.filter(s => !s.marks).length;
    
    let avgAttendance = 0;
    if (attendanceRecords.length > 0 && uniqueStudentIds.length > 0) {
      const totalPossible = attendanceRecords.length * uniqueStudentIds.length;
      const totalPresent = attendanceRecords.reduce((sum, record) => {
        return sum + (record.present ? record.present.length : 0);
      }, 0);
      avgAttendance = totalPossible > 0 ? (totalPresent / totalPossible) * 100 : 0;
    }
    
    // Calculate AI Engagement Score
    const avgPredictionScore = predictions.length > 0
      ? predictions.reduce((sum, p) => sum + p.predictedScore, 0) / predictions.length
      : 0;
    
    const aiEngagementScore = Math.round((avgAttendance + avgPredictionScore) / 2);
    
    res.json({
      totalStudents: uniqueStudentIds.length,
      totalCourses: courses.length,
      pendingReviews,
      avgAttendance: Math.round(avgAttendance),
      aiEngagementScore,
      atRiskStudents: highRiskCount + mediumRiskCount,
      highRiskCount,
      mediumRiskCount,
      healthStatus: highRiskCount > 5 ? 'NEEDS_ATTENTION' : mediumRiskCount > 10 ? 'MONITOR' : 'HEALTHY'
    });
  } catch (error) {
    console.error('Teaching health KPI error:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
