const express = require('express');
const router = express.Router();
const auth = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');
const examController = require('../controllers/examController');

const allowed = ['seating','exam','controller','events','faculty','admin'];

router.get('/stats', auth, roleMiddleware(allowed), examController.getStats);
router.post('/create-order', auth, roleMiddleware(allowed), examController.createOrder);
router.post('/verify-payment', auth, roleMiddleware(allowed), examController.verifyPayment);
router.post('/save-payment', auth, roleMiddleware(allowed), examController.savePayment);

router.post('/halltickets/generate', auth, roleMiddleware(allowed), examController.generateHallticket);
router.get('/halltickets/:studentId', auth, roleMiddleware(allowed), examController.getHallticketsForStudent);

router.post('/seating/generate', auth, roleMiddleware(allowed), examController.generateSeating);
router.get('/seating/:examId', auth, roleMiddleware(allowed), examController.getSeating);
router.get('/seating/rooms', auth, roleMiddleware(allowed), examController.getRooms);

router.post('/subjects/add', auth, roleMiddleware(allowed), examController.addSubject);
router.get('/subjects/all', auth, roleMiddleware(allowed), examController.getSubjects);
router.post('/schedule/add', auth, roleMiddleware(allowed), examController.addSchedule);
router.get('/schedule/all', auth, roleMiddleware(allowed), examController.getSchedules);

router.post('/ai/predict', auth, roleMiddleware(allowed), examController.aiPredict);

router.get('/payments/recent', auth, roleMiddleware(allowed), examController.recentPayments);

module.exports = router;
