const express = require('express');
const router = express.Router();
const auth = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');
const ctrl = require('../controllers/facultyExtrasController');

// Approvals (events)
router.get('/approvals', auth, roleMiddleware(['admin','eventManager','seating']), ctrl.getApprovals);
router.post('/approvals/:id/approve', auth, roleMiddleware(['admin','eventManager']), ctrl.approveEvent);
router.post('/approvals/:id/reject', auth, roleMiddleware(['admin','eventManager']), ctrl.rejectEvent);

// Staff directory
router.get('/staff', auth, roleMiddleware(['admin','faculty','eventManager']), ctrl.getStaffDirectory);

// Badges & leaderboard
router.get('/badges', auth, roleMiddleware(['admin','faculty']), ctrl.getBadges);
router.get('/leaderboard', auth, roleMiddleware(['admin','faculty']), ctrl.getLeaderboard);

// Analytics
router.get('/analytics', auth, roleMiddleware(['admin','faculty']), ctrl.getAnalytics);

// Profile
router.get('/profile', auth, ctrl.getProfile);
router.put('/profile', auth, ctrl.updateProfile);

module.exports = router;
