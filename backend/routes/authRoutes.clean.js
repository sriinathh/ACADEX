const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController_clean');
const upload = require('../middleware/upload');

// Send register OTP
router.post('/send-register-otp', authController.sendRegisterOtp);

// Role-specific register via form-data (fallback will work with generic too)
router.post('/:role/register', upload.single('profilePic'), authController.register);

// Generic register (form-data)
router.post('/register', upload.single('profilePic'), authController.register);

// Role-specific login (inject role param)
router.post('/:role/login', (req, res, next) => {
  req.body.role = req.params.role;
  return authController.login(req, res, next);
});

// Generic login
router.post('/login', authController.login);

// Google login
router.post('/google-login', authController.googleLogin);

// Forgot/reset
router.post('/send-forgot-otp', authController.sendForgotOtp);
router.post('/reset-password', authController.resetPassword);

// Get me
router.get('/me', authController.getMe);

module.exports = router;
