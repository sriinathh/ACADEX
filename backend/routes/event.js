const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');
const eventController = require('../controllers/eventController');
const upload = require('../middleware/upload');

// Legacy dashboard and stats - accessible to all authenticated users
router.get('/dashboard', authMiddleware, roleMiddleware(['events','eventManager','organizer','eventsOrganizer','faculty','admin','student','clubCoordinator']), eventController.getDashboard);
router.get('/stats', authMiddleware, roleMiddleware(['events','eventManager','organizer','eventsOrganizer','faculty','admin','student','clubCoordinator']), eventController.getStats);

// Create event (multipart/form-data) - any authenticated user can create events
router.post('/', authMiddleware, roleMiddleware(['clubCoordinator','events','eventManager','organizer','eventsOrganizer','admin','faculty','student']), upload.fields([{ name: 'poster' }, { name: 'document' }]), eventController.createEvent);

// Convenience legacy create route
router.post('/create', authMiddleware, roleMiddleware(['clubCoordinator','events','eventManager','organizer','eventsOrganizer','admin','faculty','student']), upload.fields([{ name: 'poster' }, { name: 'document' }]), eventController.createEvent);

// Dev helper: return decoded user/roles for debugging (auth required)
router.get('/debug-token', authMiddleware, (req, res) => {
	try {
		return res.json({ success: true, user: req.user });
	} catch (err) {
		return res.status(500).json({ success: false, message: 'Failed to read token' });
	}
});

// Get all events (admin/organizers) or public listing
router.get('/', authMiddleware, eventController.getEvents);

// Approved events for students / public
router.get('/approved', eventController.getApprovedEvents);
// Upcoming approved events (date >= today)
router.get('/upcoming', eventController.getUpcomingEvents);
// Public queries (no auth) - returns community queries for events
router.get('/queries/public', eventController.getQueries);
// Dev-only create approved event (no auth) — local testing only
router.post('/dev-create', eventController.devCreateEvent);
// Dev debug: list recent events (all statuses)
router.get('/debug-list', eventController.debugListEvents);

// Bulk approve (admin/eventManager/faculty/student can approve)
router.post('/bulk-approve', authMiddleware, roleMiddleware(['admin','eventManager','eventsOrganizer','organizer','faculty','events','clubCoordinator','student']), eventController.bulkApproveEvents);

// My events
router.get('/my-events', authMiddleware, eventController.getMyEvents);

// Live features: registration updates, team chat messages, QR attendance scans
router.post('/:id/emit-registration', authMiddleware, roleMiddleware(['events','eventManager','organizer','eventsOrganizer','faculty','admin']), eventController.emitRegistrationUpdate);
router.post('/:id/chat', authMiddleware, eventController.postChatMessage);
router.post('/:id/qr-scan', authMiddleware, roleMiddleware(['events','eventManager','organizer','eventsOrganizer','faculty','admin']), eventController.postQrScan);

// Approve / Reject (admin, eventManager, faculty, student, or organizer roles)
router.patch('/:id/approve', authMiddleware, roleMiddleware(['admin','eventManager','eventsOrganizer','organizer','faculty','events','clubCoordinator','student']), eventController.approveEvent);
router.patch('/:id/reject', authMiddleware, roleMiddleware(['admin','eventManager','eventsOrganizer','organizer','faculty','events','clubCoordinator','student']), eventController.rejectEvent);

// Delete event (owner or admin)
router.delete('/:id', authMiddleware, eventController.deleteEvent);
// Update event (owner or admin)
router.patch('/:id', authMiddleware, eventController.updateEvent);

// Registrations for an event
router.get('/:id/registrations', authMiddleware, roleMiddleware(['events','eventManager','organizer','eventsOrganizer','faculty','admin']), eventController.getRegistrations);

// Register for an event (authenticated students/users)
router.post('/:id/register', authMiddleware, eventController.registerForEvent);

// Notification sender
router.post('/notify', authMiddleware, roleMiddleware(['events','eventManager','organizer','eventsOrganizer','faculty','admin']), eventController.notify);

// Community queries (admin/organizers)
router.get('/queries', authMiddleware, roleMiddleware(['events','eventManager','organizer','eventsOrganizer','faculty','admin']), eventController.getQueries);
router.post('/queries/reply', authMiddleware, roleMiddleware(['events','eventManager','organizer','eventsOrganizer','faculty','admin']), eventController.replyQuery);

// Public: get single event details
router.get('/:id', eventController.getEventById);

module.exports = router;
