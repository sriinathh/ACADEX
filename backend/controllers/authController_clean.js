// Auth controller (clean copy)
const path = require('path');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const fs = require('fs');
const { OAuth2Client } = require('google-auth-library');

const User = require('../models/User');
const Otp = require('../models/Otp');
const sendEmail = require('../utils/sendEmail');

const JWT_SECRET = process.env.JWT_SECRET || 'secret123';
const JWT_EXPIRES = '7d';
const BASE_URL = process.env.BASE_URL || `http://localhost:${process.env.PORT || 5000}`;

const generateToken = (user) => jwt.sign({ id: user._id, roles: user.roles }, JWT_SECRET, { expiresIn: JWT_EXPIRES });

const makeUserResponse = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  roles: user.roles,
  profilePic: user.profilePic || null,
  profilePicUrl: user.profilePic ? `${BASE_URL}/uploads/${path.basename(user.profilePic)}` : null,
  rollNo: user.rollNo,
  dob: user.dob,
  class: user.class,
  department: user.department,
});

// send OTP for register
exports.sendRegisterOtp = async (req, res) => {
  try {
    const { email } = req.body || {};
    if (!email) return res.status(400).json({ success: false, message: 'Email required' });

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

    await Otp.create({ email: email.toLowerCase(), otp, expiresAt });
    try { await sendEmail({ to: email, subject: 'Registration OTP', html: `<p>Your OTP: <b>${otp}</b></p>` }); } catch (e) { console.warn('sendEmail failed (dev):', e && e.message); }
    return res.json({ success: true, message: 'OTP sent' });
  } catch (err) {
    console.error('sendRegisterOtp error', err);
    return res.status(500).json({ success: false, message: 'Failed to send OTP' });
  }
};

// register with otp and optional profilePic (multer)
exports.register = async (req, res) => {
  try {
    const { name, email, password, otp, role, rollNo, dob, class: klass } = req.body || {};
    const profileFile = req.file ? path.join('profilePics', req.file.filename) : undefined;

    if (!name || !email || !password || !otp) return res.status(400).json({ success: false, message: 'Missing required fields' });

    const record = await Otp.findOne({ email: email.toLowerCase() }).sort({ createdAt: -1 });
    if (!record || record.otp !== otp) return res.status(400).json({ success: false, message: 'Invalid OTP' });
    if (record.expiresAt < new Date()) return res.status(400).json({ success: false, message: 'OTP expired' });

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) return res.status(400).json({ success: false, message: 'User already exists' });

    const allowed = ['student', 'faculty', 'seating', 'events', 'admin'];
    const assignRole = allowed.includes(role) ? role : 'student';

    const passwordHash = await bcrypt.hash(password, 10);

    const userData = {
      name,
      email: email.toLowerCase(),
      passwordHash,
      roles: [assignRole],
      profilePic: profileFile,
    };

    if (assignRole === 'student') {
      if (!rollNo) return res.status(400).json({ success: false, message: 'rollNo required for student' });
      userData.rollNo = rollNo;
      if (dob) userData.dob = dob;
      if (klass) userData.class = klass;
    }

    const user = await User.create(userData);
    await Otp.deleteMany({ email: email.toLowerCase() });

    const token = generateToken(user);
    return res.status(201).json({ success: true, message: 'Registered', token, user: makeUserResponse(user) });
  } catch (err) {
    console.error('register error', err);
    return res.status(500).json({ success: false, message: 'Registration failed' });
  }
};

// generic login used by role-specific endpoints
exports.login = async (req, res) => {
  try {
    console.debug('login headers', req.headers);
    console.debug('login body', req.body);

    const { email, password } = req.body || {};
    const requiredRole = req.requiredRole || null;

    if (!email || !password) return res.status(400).json({ success: false, message: 'Email and password required' });

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) return res.status(401).json({ success: false, message: 'Invalid credentials' });

    if (!user.passwordHash) return res.status(401).json({ success: false, message: 'Please use Google login for this account' });

    const match = await user.comparePassword(password);
    if (!match) return res.status(401).json({ success: false, message: 'Invalid credentials' });

    if (requiredRole && (!user.roles || !user.roles.includes(requiredRole))) return res.status(403).json({ success: false, message: `Access denied for role: ${requiredRole}` });

    const token = generateToken(user);
    return res.json({ success: true, message: 'Login successful', token, user: makeUserResponse(user) });
  } catch (err) {
    console.error('login error', err);
    return res.status(500).json({ success: false, message: 'Login failed' });
  }
};

// google login: expects payload { name, email, googleId, picture }
exports.googleLogin = async (req, res) => {
  try {
    const { name, email, googleId, picture, role } = req.body || {};
    if (!email || !googleId) return res.status(400).json({ success: false, message: 'Missing google payload' });

    let user = await User.findOne({ email: email.toLowerCase() });

    // If client requests admin login via Google, only allow it for existing users
    // who already have the admin role. Do NOT create a new admin account via Google.
    if (role === 'admin') {
      if (!user) return res.status(403).json({ success: false, message: 'Admin account not found' });
      if (!user.roles || !user.roles.includes('admin')) return res.status(403).json({ success: false, message: 'Access denied. Admins only.' });
      if (!user.googleId) {
        user.googleId = googleId;
        await user.save();
      }
      const token = generateToken(user);
      return res.json({ success: true, message: 'Google admin login successful', token, user: makeUserResponse(user) });
    }

    // Non-admin flow: create or update user (default role: student)
    if (!user) {
      const passwordHash = await bcrypt.hash(Math.random().toString(36), 8);
      user = await User.create({ name, email: email.toLowerCase(), passwordHash, googleId, roles: ['student'], profilePic: picture });
    } else if (!user.googleId) {
      user.googleId = googleId;
      await user.save();
    }

    const token = generateToken(user);
    return res.json({ success: true, message: 'Google login successful', token, user: makeUserResponse(user) });
  } catch (err) {
    console.error('googleLogin error', err);
    return res.status(500).json({ success: false, message: 'Google login failed' });
  }
};

// Admin-specific Google login: verifies Google ID token and creates/returns admin user
exports.adminGoogleLogin = async (req, res) => {
  try {
    const { credential } = req.body || {};
    if (!credential) return res.status(400).json({ success: false, message: 'Missing credential' });

    const clientId = process.env.GOOGLE_CLIENT_ID;
    if (!clientId) return res.status(500).json({ success: false, message: 'Google client not configured' });

    const client = new OAuth2Client(clientId);
    const ticket = await client.verifyIdToken({ idToken: credential, audience: clientId });
    const payload = ticket.getPayload();
    const email = payload?.email;
    const email_verified = payload?.email_verified;
    const name = payload?.name;
    const picture = payload?.picture;
    const sub = payload?.sub;

    if (!email || !email_verified) return res.status(403).json({ success: false, message: 'Google email not verified' });

    // find user first
    let user = await User.findOne({ email: email.toLowerCase() });

    // If an existing admin user is found, allow Google login for them (attach googleId if missing)
    if (user && user.roles && user.roles.includes('admin')) {
      if (!user.googleId) {
        user.googleId = sub;
        await user.save();
      }
      const token = generateToken(user);
      return res.json({ success: true, token, user: makeUserResponse(user) });
    }

    // Check allowed admin emails/domains before creating/upgrading a user to admin
    const allowedEmails = (process.env.ADMIN_ALLOWED_EMAILS || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
    const allowedDomains = (process.env.ADMIN_ALLOWED_DOMAINS || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
    const domain = email.split('@')[1]?.toLowerCase();

    const isEmailAllowed = allowedEmails.includes(email.toLowerCase());
    const isDomainAllowed = domain && allowedDomains.includes(domain);

    if (!isEmailAllowed && !isDomainAllowed) {
      return res.status(403).json({ success: false, message: 'Email not allowed for admin access' });
    }

    // create or upgrade user to admin
    if (user) {
      // ensure admin role
      if (!user.roles || !user.roles.includes('admin')) {
        user.roles = Array.from(new Set([...(user.roles || []), 'admin']));
      }
      if (!user.googleId) user.googleId = sub;
      await user.save();
    } else {
      const passwordHash = await bcrypt.hash(Math.random().toString(36), 10);
      user = await User.create({ name: name || 'Admin', email: email.toLowerCase(), passwordHash, googleId: sub, roles: ['admin'], profilePic: picture });
    }

    const token = generateToken(user);
    return res.json({ success: true, token, user: makeUserResponse(user) });
  } catch (err) {
    console.error('adminGoogleLogin error', err);
    return res.status(500).json({ success: false, message: 'Admin Google login failed' });
  }
};

exports.sendForgotOtp = async (req, res) => {
  try {
    const { email } = req.body || {};
    if (!email) return res.status(400).json({ success: false, message: 'Email required' });

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) return res.status(400).json({ success: false, message: 'User not found' });

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);
    await Otp.create({ email: email.toLowerCase(), otp, expiresAt });
    try { await sendEmail({ to: email, subject: 'Password Reset OTP', html: `<p>Your OTP: <b>${otp}</b></p>` }); } catch (e) { console.warn('sendEmail failed (dev):', e && e.message); }
    return res.json({ success: true, message: 'OTP sent' });
  } catch (err) {
    console.error('sendForgotOtp error', err);
    return res.status(500).json({ success: false, message: 'Failed to send OTP' });
  }
};

exports.resetPassword = async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body || {};
    if (!email || !otp || !newPassword) return res.status(400).json({ success: false, message: 'Missing fields' });

    const record = await Otp.findOne({ email: email.toLowerCase() }).sort({ createdAt: -1 });
    if (!record || record.otp !== otp) return res.status(400).json({ success: false, message: 'Invalid OTP' });
    if (record.expiresAt < new Date()) return res.status(400).json({ success: false, message: 'OTP expired' });

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) return res.status(400).json({ success: false, message: 'User not found' });

    user.passwordHash = await bcrypt.hash(newPassword, 10);
    await user.save();
    await Otp.deleteMany({ email: email.toLowerCase() });

    return res.json({ success: true, message: 'Password updated' });
  } catch (err) {
    console.error('resetPassword error', err);
    return res.status(500).json({ success: false, message: 'Failed to reset password' });
  }
};

exports.getMe = async (req, res) => {
  try {
    if (!req.user || !req.user.id) return res.status(401).json({ success: false, message: 'Unauthorized' });
    const user = await User.findById(req.user.id).select('-passwordHash');
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    return res.json({ success: true, message: 'User fetched', user: makeUserResponse(user) });
  } catch (err) {
    console.error('getMe error', err);
    return res.status(500).json({ success: false, message: 'Failed to fetch user' });
  }
};

exports.updateProfile = async (req, res) => {
  try {
    if (!req.user || !req.user.id) return res.status(401).json({ success: false, message: 'Unauthorized' });
    const { name, dob, class: userClass, department, rollNo } = req.body || {};

    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    if (name) user.name = name;
    if (dob) user.dob = dob;
    if (userClass) user.class = userClass;
    if (department) user.department = department;

    if (rollNo && user.roles && user.roles.includes('student')) {
      const existing = await User.findOne({ rollNo, _id: { $ne: user._id } });
      if (existing) return res.status(400).json({ success: false, message: 'Roll number already exists' });
      user.rollNo = rollNo;
    }

    if (req.file) {
      user.profilePic = path.join('profilePics', req.file.filename);
    }

    await user.save();
    return res.json({ success: true, message: 'Profile updated', user: makeUserResponse(user) });
  } catch (err) {
    console.error('updateProfile error', err);
    return res.status(500).json({ success: false, message: 'Failed to update profile' });
  }
};

exports.adminLogin = async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) return res.status(400).json({ success: false, message: 'Email and password required' });

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) return res.status(401).json({ success: false, message: 'Invalid credentials' });

    const match = await user.comparePassword(password);
    if (!match) return res.status(401).json({ success: false, message: 'Invalid credentials' });

    if (!user.roles || !user.roles.includes('admin')) return res.status(403).json({ success: false, message: 'Access denied. Admins only.' });

    const token = generateToken(user);
    return res.json({ success: true, message: 'Login successful', token, user: makeUserResponse(user) });
  } catch (err) {
    console.error('adminLogin error', err);
    return res.status(500).json({ success: false, message: 'Login failed' });
  }
};
