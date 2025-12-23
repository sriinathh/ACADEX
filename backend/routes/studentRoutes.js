const express = require('express');
const router = express.Router();
const studentController = require('../controllers/studentController');
const learningPathController = require('../controllers/learningPathController');
const mindMapController = require('../controllers/mindMapController');
const auth = require('../middleware/auth');
const multer = require('multer');

// Configure multer for PDF uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/pdfs/');
  },
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}-${file.originalname}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/pdf') {
      cb(null, true);
    } else {
      cb(new Error('Only PDF files are allowed'), false);
    }
  }
});

// All routes require authentication
router.use(auth);

// Dashboard endpoints
router.get('/dashboard', studentController.getDashboard);
router.get('/progress', studentController.getProgress);
router.get('/exams/upcoming', studentController.getUpcomingExams);
router.get('/assignments', studentController.getAssignments);
router.get('/performance', studentController.getPerformance);
router.get('/notifications', studentController.getNotifications);
router.get('/hallticket', studentController.getHallTicket);
router.get('/seating', studentController.getSeating);
router.get('/payment-status', studentController.getPaymentStatus);
router.get('/leaderboard', studentController.getLeaderboard);
router.get('/studyplan', studentController.getStudyPlan);
router.get('/courses', studentController.getMyCourses);
router.get('/courses/:courseId', studentController.getCourseById);

// Notes & Attendance routes (for student dashboard)
router.get('/notes', studentController.getNotes);
router.get('/attendance', studentController.getAttendance);
router.get('/certificates', studentController.getCertificates);

// Video Learning routes
router.get('/videos', studentController.getVideoLectures);
router.post('/videos/:videoId/complete', studentController.markVideoComplete);
router.get('/videos/:videoId/quiz', studentController.getVideoQuiz);
router.post('/videos/:videoId/quiz/submit', studentController.submitVideoQuiz);

// Profile routes
router.get('/profile', studentController.getProfile);
router.put('/profile', studentController.updateProfile);

// AI Learning Path routes
router.post('/learning/generate', upload.single('pdf'), learningPathController.generateLearningPath);
router.get('/learning/path', learningPathController.getLearningPath);
router.get('/learning/path/:id', learningPathController.getLearningPathById);
router.put('/learning/progress', learningPathController.updateLearningProgress);
router.delete('/learning/path/:id', learningPathController.deleteLearningPath);
router.get('/learning/stats', learningPathController.getLearningStats);

// Mind Map routes
router.post('/mindmap/generate', upload.single('pdf'), mindMapController.generateMindMap);
router.get('/mindmaps', mindMapController.getMindMaps);
router.get('/mindmap/:id', mindMapController.getMindMapById);
router.delete('/mindmap/:id', mindMapController.deleteMindMap);

// AI Insights route
router.post('/ai-insights', mindMapController.generateAIInsights);

module.exports = router;
