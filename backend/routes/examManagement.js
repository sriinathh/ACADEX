const express = require('express');
const router = express.Router();

const examManagementController = require('../controllers/examManagementController');
const auth = require('../middleware/auth');

// All routes require authentication
router.use(auth);

// Exam management routes
router.post('/create', examManagementController.createExam);
router.post('/bulk-create', examManagementController.bulkCreateExams);
router.get('/exams', examManagementController.getAllExams);
router.get('/exam/:id', examManagementController.getStudentDetails); // Reuse for exam details
router.put('/exam/:id', examManagementController.updateExam);
router.delete('/exam/:id', examManagementController.deleteExam);

// Student management routes
router.get('/students', examManagementController.getAllStudents);
router.get('/student/:id', examManagementController.getStudentDetails);

// Get eligible students for an exam (with fee status)
router.get('/eligible-students/:examId', examManagementController.getEligibleStudents);

// Dashboard
router.get('/dashboard', examManagementController.getExamDashboard);

// Exam workflow endpoints
router.post('/exam/:id/finalize', examManagementController.finalizeExamEndpoint);
router.post('/exam/:id/allocate-seating', examManagementController.runSeatingAllocation);
router.post('/exam/:id/generate-halltickets', examManagementController.generateHallTicketsEndpoint);
router.post('/exam/:id/complete-workflow', examManagementController.completeWorkflow);

module.exports = router;
