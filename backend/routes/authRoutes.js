const express = require('express');
const router = express.Router();

const upload = require('../middleware/upload');
const auth = require('../middleware/auth');
const authController = require('../controllers/authController_clean');

// OTP endpoints
router.post('/send-register-otp', authController.sendRegisterOtp);
router.post('/send-forgot-otp', authController.sendForgotOtp);
router.post('/reset-password', authController.resetPassword);

// Registration endpoints
router.post('/register', upload.single('profilePic'), authController.register);
router.post('/:role/register', upload.single('profilePic'), (req, res, next) => { req.body.role = req.params.role; return authController.register(req, res, next); });

// Google login
router.post('/google-login', authController.googleLogin);
// Admin-specific Google login (verifies token and creates/admins admin users)
router.post('/admin/google-login', authController.adminGoogleLogin);

// role-specific login endpoints expected by frontend
const roles = ['student', 'faculty', 'seating', 'events', 'admin'];
roles.forEach(role => {
  router.post(`/${role}/login`, (req, res, next) => { req.requiredRole = role; return authController.login(req, res, next); });
});

// generic login (fallback)
router.post('/login', (req, res, next) => { req.requiredRole = null; return authController.login(req, res, next); });

// get current user
router.get('/me', auth, authController.getMe);

module.exports = router;
