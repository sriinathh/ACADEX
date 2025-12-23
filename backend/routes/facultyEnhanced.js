const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const auth = require('../middleware/authMiddleware');
const role = require('../middleware/roleMiddleware');
const facultyEnhanced = require('../controllers/facultyEnhancedController');

// Configure multer for file uploads
const uploadsDir = path.join(__dirname, '..', 'uploads');
const csvDir = path.join(uploadsDir, 'csv');
const assignmentsDir = path.join(uploadsDir, 'assignments');

// Ensure directories exist
[uploadsDir, csvDir, assignmentsDir].forEach(dir => {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
});

const csvStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, csvDir),
  filename: (req, file, cb) => cb(null, `attendance_${Date.now()}_${file.originalname}`)
});

const assignmentStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, assignmentsDir),
  filename: (req, file, cb) => cb(null, `assignment_${Date.now()}_${file.originalname}`)
});

const csvUpload = multer({ 
  storage: csvStorage,
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'text/csv' || file.originalname.endsWith('.csv')) {
      cb(null, true);
    } else {
      cb(new Error('Only CSV files are allowed'), false);
    }
  },
  limits: { fileSize: 5 * 1024 * 1024 } // 5MB
});

const assignmentUpload = multer({
  storage: assignmentStorage,
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB
});

// Protect all routes - allow any authenticated user for course creation
router.use(auth);
// Role check removed - any authenticated user can create courses

// ============= COURSE MANAGEMENT =============
// Create course with auto-enrollment
router.post('/courses/create-with-enrollment', facultyEnhanced.createCourseWithAutoEnroll);

// Enroll students to course
router.post('/courses/:id/enroll-students', facultyEnhanced.enrollStudentsToCourse);

// Get course students with attendance
router.get('/courses/:id/students', facultyEnhanced.getCourseStudents);

// ============= ATTENDANCE =============
// Upload attendance via CSV
router.post('/attendance/upload-csv', csvUpload.single('file'), facultyEnhanced.uploadAttendanceCSV);

// Get defaulters list
router.get('/attendance/defaulters/:courseId', facultyEnhanced.getDefaulters);

// Get attendance summary
router.get('/attendance/summary/:courseId', facultyEnhanced.getAttendanceSummary);

// ============= ASSIGNMENTS =============
// Create assignment (enhanced)
router.post('/assignments/create', assignmentUpload.single('file'), facultyEnhanced.createAssignmentEnhanced);

// Get assignment submissions
router.get('/assignments/:id/submissions', facultyEnhanced.getAssignmentSubmissions);

// Grade submission
router.post('/submissions/:id/grade', facultyEnhanced.gradeSubmission);

// ============= CERTIFICATES =============
// Issue certificate to student
router.post('/certificates/issue', facultyEnhanced.issueCertificate);

// Bulk issue certificates
router.post('/certificates/bulk-issue', facultyEnhanced.bulkIssueCertificates);

// Get issued certificates
router.get('/certificates/issued', facultyEnhanced.getIssuedCertificates);

// ============= ANALYTICS =============
// Dashboard analytics
router.get('/analytics/dashboard', facultyEnhanced.getAnalyticsDashboard);

// Course-specific analytics
router.get('/analytics/course/:courseId', facultyEnhanced.getCourseAnalytics);

module.exports = router;
