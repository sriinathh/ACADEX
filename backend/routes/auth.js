const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController_clean');
const auth = require('../middleware/auth');

// @route   POST /api/auth/register
// @desc    Register new user
// @access  Public
router.post('/register', authController.register);

// @route   POST /api/auth/login
// @desc    Login user
// @access  Public
router.post('/login', authController.login);

// Role-specific login endpoint e.g. POST /api/auth/student/login
router.post('/:role/login', (req, res) => {
	try {
		// inject role from URL into body so controller enforces role
		req.body.role = req.params.role;
		return authController.login(req, res);
	} catch (err) {
		console.error('Role-specific login error:', err);
		return res.status(500).json({ success: false, message: 'Server error' });
	}
});

// @route   GET /api/auth/me
// @desc    Get current user
// @access  Private
router.get('/me', auth, authController.getMe);

// (profile update route not available in the canonical controller)

module.exports = router;
