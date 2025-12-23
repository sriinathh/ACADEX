const express = require('express');
const router = express.Router();
const auth = require('../middleware/authMiddleware');
const role = require('../middleware/roleMiddleware');
const upload = require('../middleware/upload');
const faculty = require('../controllers/facultyController');

// Protect all faculty routes by auth - any authenticated user allowed
router.use(auth);
// Role check removed - any authenticated user can access these routes

router.get('/courses', faculty.getCourses);
router.post('/courses', faculty.createCourse);
router.post('/notes', upload.single('file'), faculty.uploadNotes);
router.get('/students', faculty.getAllStudents);  // Get all students for faculty dashboard
router.get('/assignments', faculty.getAssignments);
router.post('/assignments', faculty.createAssignment);
router.delete('/assignments/:id', faculty.deleteAssignment);
router.post('/assignments/:id/grade', faculty.gradeSubmission);
router.post('/announcements', faculty.postAnnouncement);
router.post('/attendance/mark', faculty.markAttendance);
router.get('/live-classes', faculty.getLiveClasses);
router.get('/live-classes/:id', faculty.getLiveClassById);
router.post('/live-classes', faculty.createLiveClass);
router.put('/live-classes/:id', faculty.updateLiveClass);
router.delete('/live-classes/:id', faculty.deleteLiveClass);
router.post('/live-classes/:id/share', faculty.shareLiveClass);
router.get('/dashboard', faculty.getDashboard);
router.get('/profile', faculty.getProfile);
router.put('/profile', faculty.updateProfile);
router.get('/syllabus', faculty.getSyllabus);
router.get('/coverage', faculty.getCoverage);
router.get('/doubts', faculty.getDoubts);
router.post('/doubts/:id/resolve', faculty.resolveDoubt);

// Analytics / ML endpoints
router.get('/performance/summary', faculty.performanceSummary);
router.get('/performance/predict/:studentId', faculty.predictStudent);
router.get('/students/performance', faculty.studentsPerformance);
router.get('/analytics/overview', faculty.analyticsOverview);
// Announcements
router.get('/announcements/upcoming', faculty.getUpcomingAnnouncements);
// Exams CRUD
router.get('/exams', faculty.getExams);
router.post('/exams', faculty.createExam);
router.put('/exams/:id', faculty.updateExam);
router.delete('/exams/:id', faculty.deleteExam);

module.exports = router;
