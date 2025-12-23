const express = require('express');
const router = express.Router();

const seatingAllocationController = require('../controllers/seatingAllocationController');
const auth = require('../middleware/auth');

// All routes require authentication
router.use(auth);

// Check eligibility for students
router.post('/check-eligibility', seatingAllocationController.checkEligibility);

// Allocate seats for eligible students
router.post('/allocate', seatingAllocationController.allocateSeating);

// Handle late student registration
router.post('/late-register', seatingAllocationController.handleLateRegistration);

// Get allocation details for an exam
router.get('/allocation/:examId', seatingAllocationController.getAllocation);

module.exports = router;
