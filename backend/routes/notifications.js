const express = require('express');
const router = express.Router();
const auth = require('../middleware/authMiddleware');
const notificationController = require('../controllers/notificationController');

router.use(auth);
router.post('/send', notificationController.sendNotification);
router.get('/me', notificationController.getForUser);

module.exports = router;
