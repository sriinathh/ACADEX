const express = require('express');
const router = express.Router();
const quizController = require('../controllers/quizController');
const auth = require('../middleware/auth');

router.use(auth);

// Quiz routes
router.get('/course/:courseId', quizController.getCourseQuizzes);
router.get('/:quizId', quizController.getQuiz);
router.post('/:quizId/submit', quizController.submitQuiz);

// Certificate routes
router.get('/certificates/my', quizController.getMyCertificates);
router.get('/certificates/:certificateId/download', quizController.downloadCertificate);

module.exports = router;
