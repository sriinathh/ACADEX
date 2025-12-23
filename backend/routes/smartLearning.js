const express = require('express');
const router = express.Router();
const smartLearningController = require('../controllers/smartLearningController');
const auth = require('../middleware/auth');

// All routes require authentication
router.use(auth);

// === LIVE CLASSES ===
router.post('/live-class/create', smartLearningController.createLiveClass);
router.get('/live-class/my-classes', smartLearningController.getMyLiveClasses);
router.get('/live-class/student', smartLearningController.getStudentLiveClasses);
router.delete('/live-class/:classId', smartLearningController.deleteLiveClass);
router.put('/live-class/:classId/status', smartLearningController.updateClassStatus);
router.post('/live-class/:classId/summary', smartLearningController.generateClassSummary);

// === SYLLABUS ===
router.post(
  '/syllabus/upload',
  smartLearningController.upload.single('syllabus'),
  smartLearningController.uploadSyllabus
);
router.get('/syllabus/my-syllabi', smartLearningController.getMySyllabi);
router.get('/syllabus/coverage/:syllabusId', smartLearningController.getSyllabusCoverage);
router.put('/syllabus/coverage/:syllabusId/:topicId', smartLearningController.updateTopicCoverage);

// === NOTES ===
router.post(
  '/notes/upload',
  smartLearningController.upload.single('notes'),
  smartLearningController.uploadNotes
);
router.get('/notes/my-notes', smartLearningController.getMyNotes);

// === ANALYTICS & DASHBOARD ===
router.get('/analytics/attendance', smartLearningController.getAttendanceAnalytics);
router.get('/dashboard/stats', smartLearningController.getDashboardStats);

module.exports = router;
