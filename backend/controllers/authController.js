// Clean, single auth controller implementation
const path = require('path');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const fs = require('fs');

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
    console.log(`[AUTH] Login successful: ${user.email} id=${user._id} roles=${(user.roles||[]).join(',')} ip=${req.ip} ua=${req.get('user-agent') || ''} at=${new Date().toISOString()}`);
    return res.json({ success: true, message: 'Login successful', token, user: makeUserResponse(user) });
  } catch (err) {
    console.error('login error', err);
    return res.status(500).json({ success: false, message: 'Login failed' });
  }
};

// google login: expects payload { name, email, googleId, picture }
exports.googleLogin = async (req, res) => {
  try {
    const { name, email, googleId, picture } = req.body || {};
    if (!email || !googleId) return res.status(400).json({ success: false, message: 'Missing google payload' });

    let user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      // create as student by default
      const passwordHash = await bcrypt.hash(Math.random().toString(36), 8);
      user = await User.create({ name, email: email.toLowerCase(), passwordHash, googleId, roles: ['student'], profilePic: picture });
    } else if (!user.googleId) {
      user.googleId = googleId;
      await user.save();
    }

    const token = generateToken(user);
    console.log(`[AUTH] Google login successful: ${user.email} id=${user._id} roles=${(user.roles||[]).join(',')} ip=${req.ip} ua=${req.get('user-agent') || ''} at=${new Date().toISOString()}`);
    return res.json({ success: true, message: 'Google login successful', token, user: makeUserResponse(user) });
  } catch (err) {
    console.error('googleLogin error', err);
    return res.status(500).json({ success: false, message: 'Google login failed' });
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

// admin login helper - used by adminRoutes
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
    console.log(`[AUTH] Admin login successful: ${user.email} id=${user._id} roles=${(user.roles||[]).join(',')} ip=${req.ip} ua=${req.get('user-agent') || ''} at=${new Date().toISOString()}`);
    return res.json({ success: true, message: 'Login successful', token, user: makeUserResponse(user) });
  } catch (err) {
    console.error('adminLogin error', err);
    return res.status(500).json({ success: false, message: 'Login failed' });
  }
};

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
    const requiredRole = req.requiredRole; // injected by route wrapper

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
    const { name, email, googleId, picture } = req.body || {};
    if (!email || !googleId) return res.status(400).json({ success: false, message: 'Missing google payload' });

    let user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      // create as student by default
      const profilePicPath = null;
      user = await User.create({ name, email: email.toLowerCase(), passwordHash: Math.random().toString(36), googleId, roles: ['student'], profilePic: profilePicPath });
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

exports.sendForgotOtp = async (req, res) => {
  try {
    const { email } = req.body || {};
    if (!email) return res.status(400).json({ success: false, message: 'Email required' });

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) return res.status(400).json({ success: false, message: 'User not found' });

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);
    await Otp.create({ email: email.toLowerCase(), otp, expiresAt });
    await sendEmail({ to: email, subject: 'Password Reset OTP', html: `<p>Your OTP: <b>${otp}</b></p>` });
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
    if (!record || record.otp !== otp) return res.status(400).json({ success: false, message: 'OTP incorrect' });
    if (record.expiresAt < new Date()) return res.status(400).json({ success: false, message: 'OTP incorrect' });

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) return res.status(400).json({ success: false, message: 'User not found' });

    user.passwordHash = newPassword;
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

// admin login helper - used by adminRoutes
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
const path = require('path');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Otp = require('../models/Otp');
const sendEmail = require('../utils/sendEmail');

const JWT_SECRET = process.env.JWT_SECRET || 'secret123';
const JWT_EXPIRES = '7d';

const generateToken = (user) => jwt.sign({ id: user._id, roles: user.roles }, JWT_SECRET, { expiresIn: JWT_EXPIRES });

const makeUserResponse = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  roles: user.roles,
  profilePic: user.profilePic || null,
  profilePicUrl: user.profilePic ? `/uploads/${user.profilePic}` : null,
  rollNo: user.rollNo,
  dob: user.dob,
  class: user.class,
  department: user.department,
});

exports.sendRegisterOtp = async (req, res) => {
  try {
    const { email } = req.body || {};
    if (!email) return res.status(400).json({ success: false, message: 'Email required' });

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

    await Otp.create({ email: email.toLowerCase(), otp, expiresAt });
    await sendEmail({ to: email, subject: 'Registration OTP', html: `<p>Your OTP: <b>${otp}</b></p>` });

    return res.json({ success: true, message: 'OTP sent' });
  } catch (err) {
    console.error('sendRegisterOtp error:', err);
    return res.status(500).json({ success: false, message: 'Failed to send OTP' });
  }
};

exports.register = async (req, res) => {
  try {
    const { name, email, rollNo, dob, class: cls, password, otp, role } = req.body || {};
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
      if (cls) userData.class = cls;
    }

    const user = await User.create(userData);
    await Otp.deleteMany({ email: email.toLowerCase() });

    const token = generateToken(user);
    return res.status(201).json({ success: true, message: 'Registered', token, user: makeUserResponse(user) });
  } catch (err) {
    console.error('register error:', err);
    return res.status(500).json({ success: false, message: 'Registration failed' });
  }
};

exports.login = async (req, res) => {
  try {
    // Debugging: log incoming headers and body to help trace client issues
    console.debug('DEBUG /api/auth/login -- headers:', req.headers);
    console.debug('DEBUG /api/auth/login -- body:', req.body);

    const { email, password, role } = req.body || {};
    if (!email || !password) return res.status(400).json({ success: false, message: 'Email and password required' });

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) return res.status(401).json({ success: false, message: 'Invalid credentials' });

    if (!user.passwordHash) return res.status(401).json({ success: false, message: 'Please use Google login for this account' });

    // Compare password: prefer model helper if exists, otherwise use bcrypt
    let match = false;
    if (typeof user.comparePassword === 'function') {
      match = await user.comparePassword(password);
    } else {
      match = await bcrypt.compare(password, user.passwordHash);
    }

    if (!match) return res.status(401).json({ success: false, message: 'Invalid credentials' });

    if (role && (!user.roles || !user.roles.includes(role))) return res.status(403).json({ success: false, message: `Access denied for role: ${role}` });

    const token = generateToken(user);
    return res.json({ success: true, message: 'Login successful', token, user: makeUserResponse(user) });
  } catch (err) {
    console.error('login error:', err);
    return res.status(500).json({ success: false, message: 'Login failed' });
  }
};

exports.googleLogin = async (req, res) => {
  try {
    const { name, email, googleId, picture } = req.body || {};
    if (!email || !googleId) return res.status(400).json({ success: false, message: 'Missing google payload' });

    let user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      const passwordHash = await bcrypt.hash(Math.random().toString(36), 8);
      user = await User.create({ name, email: email.toLowerCase(), passwordHash, googleId, roles: ['student'], profilePic: picture });
    }

    const token = generateToken(user);
    return res.json({ success: true, message: 'Google login successful', token, user: makeUserResponse(user) });
  } catch (err) {
    console.error('googleLogin error:', err);
    return res.status(500).json({ success: false, message: 'Google login failed' });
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
    await sendEmail({ to: email, subject: 'Password Reset OTP', html: `<p>Your OTP: <b>${otp}</b></p>` });
    return res.json({ success: true, message: 'OTP sent' });
  } catch (err) {
    console.error('sendForgotOtp error:', err);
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
    console.error('resetPassword error:', err);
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
    console.error('getMe error:', err);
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
    console.error('updateProfile error:', err);
    return res.status(500).json({ success: false, message: 'Failed to update profile' });
  }
};

// Optional admin login helper (if admin route uses this controller)
exports.adminLogin = async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) return res.status(400).json({ success: false, message: 'Please provide email and password' });

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) return res.status(401).json({ success: false, message: 'Invalid credentials' });

    let match = false;
    if (typeof user.comparePassword === 'function') match = await user.comparePassword(password);
    else match = await bcrypt.compare(password, user.passwordHash);

    if (!match) return res.status(401).json({ success: false, message: 'Invalid credentials' });
    if (!user.roles || !user.roles.includes('admin')) return res.status(403).json({ success: false, message: 'Access denied. Admins only.' });

    const token = generateToken(user);
    return res.json({ success: true, message: 'Admin login successful', token, user: makeUserResponse(user) });
  } catch (err) {
    console.error('adminLogin error:', err);
    return res.status(500).json({ success: false, message: 'Admin login failed' });
  }
};
const User = require('../models/User');
const Otp = require('../models/Otp');
const jwt = require('jsonwebtoken');
const sendEmail = require('../utils/sendEmail');
const path = require('path');

const JWT_EXPIRES = '7d';

const generateToken = (user) => jwt.sign({ id: user._id, roles: user.roles }, process.env.JWT_SECRET, { expiresIn: JWT_EXPIRES });

const makeUserResponse = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  roles: user.roles,
  profilePic: user.profilePic || null,
  profilePicUrl: user.profilePic ? `/uploads/${user.profilePic}` : null
});

exports.sendRegisterOtp = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ success: false, message: 'Email required' });

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

    await Otp.create({ email, otp, expiresAt });
    await sendEmail({ to: email, subject: 'Registration OTP', html: `<p>Your OTP: <b>${otp}</b></p>` });

    return res.json({ success: true, message: 'OTP sent' });
  } catch (err) {
    console.error('sendRegisterOtp error:', err);
    return res.status(500).json({ success: false, message: 'Failed to send OTP' });
  }
};

exports.register = async (req, res) => {
  try {
    const { name, email, rollno, dob, class: cls, password, otp, role } = req.body;
    const profileFile = req.file ? path.join('profilePics', req.file.filename) : undefined;

    if (!name || !email || !password || !otp) return res.status(400).json({ success: false, message: 'Missing required fields' });

    const record = await Otp.findOne({ email }).sort({ createdAt: -1 });
    if (!record || record.otp !== otp) return res.status(400).json({ success: false, message: 'Invalid OTP' });
    if (record.expiresAt < new Date()) return res.status(400).json({ success: false, message: 'OTP expired' });

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) return res.status(400).json({ success: false, message: 'User already exists' });

    const allowed = ['student', 'faculty', 'seating', 'events', 'admin'];
    const assignRole = allowed.includes(role) ? role : 'student';

    const userData = {
      name,
      email: email.toLowerCase(),
      passwordHash: password,
      roles: [assignRole],
      profilePic: profileFile
    };
    if (assignRole === 'student') {
      if (!rollno) return res.status(400).json({ success: false, message: 'rollno required for student' });
      userData.rollno = rollno;
      if (dob) userData.dob = dob;
      if (cls) userData.class = cls;
    }

    const user = await User.create(userData);
    await Otp.deleteMany({ email });

    const token = generateToken(user);
    return res.json({ success: true, message: 'Registered', token, user: makeUserResponse(user) });
  } catch (err) {
    console.error('register error:', err);
    return res.status(500).json({ success: false, message: 'Registration failed' });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password, role } = req.body;
    if (!email || !password) return res.status(400).json({ success: false, message: 'Email and password required' });

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) return res.status(401).json({ success: false, message: 'Invalid credentials' });

    if (!user.passwordHash) return res.status(401).json({ success: false, message: 'Please use Google login for this account' });

    const match = await user.comparePassword(password);
    if (!match) return res.status(401).json({ success: false, message: 'Invalid credentials' });

    if (role && (!user.roles || !user.roles.includes(role))) return res.status(403).json({ success: false, message: `Access denied for role: ${role}` });

    const token = generateToken(user);
    return res.json({ success: true, message: 'Login successful', token, user: makeUserResponse(user) });
  } catch (err) {
    console.error('login error:', err);
    return res.status(500).json({ success: false, message: 'Login failed' });
  }
};

exports.googleLogin = async (req, res) => {
  try {
    const { name, email, googleId, picture } = req.body;
    if (!email || !googleId) return res.status(400).json({ success: false, message: 'Missing google payload' });

    let user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      user = await User.create({ name, email: email.toLowerCase(), passwordHash: Math.random().toString(36), googleId, roles: ['student'], profilePic: picture });
    }

    const token = generateToken(user);
    return res.json({ success: true, message: 'Google login successful', token, user: makeUserResponse(user) });
  } catch (err) {
    console.error('googleLogin error:', err);
    return res.status(500).json({ success: false, message: 'Google login failed' });
  }
};

exports.sendForgotOtp = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ success: false, message: 'Email required' });
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) return res.status(400).json({ success: false, message: 'User not found' });

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);
    await Otp.create({ email, otp, expiresAt });
    await sendEmail({ to: email, subject: 'Password Reset OTP', html: `<p>Your OTP: <b>${otp}</b></p>` });
    return res.json({ success: true, message: 'OTP sent' });
  } catch (err) {
    console.error('sendForgotOtp error:', err);
    return res.status(500).json({ success: false, message: 'Failed to send OTP' });
  }
};

exports.resetPassword = async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body;
    if (!email || !otp || !newPassword) return res.status(400).json({ success: false, message: 'Missing fields' });

    const record = await Otp.findOne({ email }).sort({ createdAt: -1 });
    if (!record || record.otp !== otp) return res.status(400).json({ success: false, message: 'Invalid OTP' });
    if (record.expiresAt < new Date()) return res.status(400).json({ success: false, message: 'OTP expired' });

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) return res.status(400).json({ success: false, message: 'User not found' });

    user.passwordHash = newPassword;
    await user.save();
    await Otp.deleteMany({ email });

    return res.json({ success: true, message: 'Password updated' });
  } catch (err) {
    console.error('resetPassword error:', err);
    return res.status(500).json({ success: false, message: 'Failed to reset password' });
  }
};

exports.getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-passwordHash');
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    return res.json({ success: true, message: 'User fetched', user: makeUserResponse(user) });
  } catch (err) {
    console.error('getMe error:', err);
    return res.status(500).json({ success: false, message: 'Failed to fetch user' });
  }
};
const User = require('../models/User');
const Otp = require('../models/Otp');
const jwt = require('jsonwebtoken');
const sendEmail = require('../utils/sendEmail');
const path = require('path');

const JWT_EXPIRES = '7d';

const generateToken = (user) => jwt.sign({ id: user._id, roles: user.roles }, process.env.JWT_SECRET, { expiresIn: JWT_EXPIRES });

const makeUserResponse = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  roles: user.roles,
  profilePic: user.profilePic || null,
  profilePicUrl: user.profilePic ? `/uploads/${user.profilePic}` : null
});

exports.sendRegisterOtp = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ success: false, message: 'Email required' });

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

    await Otp.create({ email, otp, expiresAt });
    await sendEmail({ to: email, subject: 'Registration OTP', html: `<p>Your OTP: <b>${otp}</b></p>` });

    return res.json({ success: true, message: 'OTP sent' });
  } catch (err) {
    console.error('sendRegisterOtp error:', err);
    return res.status(500).json({ success: false, message: 'Failed to send OTP' });
  }
};

exports.register = async (req, res) => {
  try {
    const { name, email, rollno, dob, class: cls, password, otp, role } = req.body;
    const profileFile = req.file ? path.join('profilePics', req.file.filename) : undefined;

    if (!name || !email || !password || !otp) return res.status(400).json({ success: false, message: 'Missing required fields' });

    const record = await Otp.findOne({ email }).sort({ createdAt: -1 });
    if (!record || record.otp !== otp) return res.status(400).json({ success: false, message: 'Invalid OTP' });
    if (record.expiresAt < new Date()) return res.status(400).json({ success: false, message: 'OTP expired' });

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) return res.status(400).json({ success: false, message: 'User already exists' });

    const allowed = ['student', 'faculty', 'seating', 'events', 'admin'];
    const assignRole = allowed.includes(role) ? role : 'student';

    const userData = {
      name,
      email: email.toLowerCase(),
      passwordHash: password,
      roles: [assignRole],
      profilePic: profileFile
    };
    if (assignRole === 'student') {
      if (!rollno) return res.status(400).json({ success: false, message: 'rollno required for student' });
      userData.rollno = rollno;
      if (dob) userData.dob = dob;
      if (cls) userData.class = cls;
    }

    const user = await User.create(userData);
    await Otp.deleteMany({ email });

    const token = generateToken(user);
    return res.json({ success: true, message: 'Registered', token, user: makeUserResponse(user) });
  } catch (err) {
    console.error('register error:', err);
    return res.status(500).json({ success: false, message: 'Registration failed' });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password, role } = req.body;
    if (!email || !password) return res.status(400).json({ success: false, message: 'Email and password required' });

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) return res.status(401).json({ success: false, message: 'Invalid credentials' });

    if (!user.passwordHash) return res.status(401).json({ success: false, message: 'Please use Google login for this account' });

    const match = await user.comparePassword(password);
    if (!match) return res.status(401).json({ success: false, message: 'Invalid credentials' });

    if (role && (!user.roles || !user.roles.includes(role))) return res.status(403).json({ success: false, message: `Access denied for role: ${role}` });

    const token = generateToken(user);
    return res.json({ success: true, message: 'Login successful', token, user: makeUserResponse(user) });
  } catch (err) {
    console.error('login error:', err);
    return res.status(500).json({ success: false, message: 'Login failed' });
  }
};

exports.googleLogin = async (req, res) => {
  try {
    const { name, email, googleId, picture } = req.body;
    if (!email || !googleId) return res.status(400).json({ success: false, message: 'Missing google payload' });

    let user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      user = await User.create({ name, email: email.toLowerCase(), passwordHash: Math.random().toString(36), googleId, roles: ['student'], profilePic: picture });
    }

    const token = generateToken(user);
    return res.json({ success: true, message: 'Google login successful', token, user: makeUserResponse(user) });
  } catch (err) {
    console.error('googleLogin error:', err);
    return res.status(500).json({ success: false, message: 'Google login failed' });
  }
};

exports.sendForgotOtp = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ success: false, message: 'Email required' });
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) return res.status(400).json({ success: false, message: 'User not found' });

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);
    await Otp.create({ email, otp, expiresAt });
    await sendEmail({ to: email, subject: 'Password Reset OTP', html: `<p>Your OTP: <b>${otp}</b></p>` });
    return res.json({ success: true, message: 'OTP sent' });
  } catch (err) {
    console.error('sendForgotOtp error:', err);
    return res.status(500).json({ success: false, message: 'Failed to send OTP' });
  }
};

exports.resetPassword = async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body;
    if (!email || !otp || !newPassword) return res.status(400).json({ success: false, message: 'Missing fields' });

    const record = await Otp.findOne({ email }).sort({ createdAt: -1 });
    if (!record || record.otp !== otp) return res.status(400).json({ success: false, message: 'Invalid OTP' });
    if (record.expiresAt < new Date()) return res.status(400).json({ success: false, message: 'OTP expired' });

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) return res.status(400).json({ success: false, message: 'User not found' });

    user.passwordHash = newPassword;
    await user.save();
    await Otp.deleteMany({ email });

    return res.json({ success: true, message: 'Password updated' });
  } catch (err) {
    console.error('resetPassword error:', err);
    return res.status(500).json({ success: false, message: 'Failed to reset password' });
  }
};

exports.getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-passwordHash');
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    return res.json({ success: true, message: 'User fetched', user: makeUserResponse(user) });
  } catch (err) {
    console.error('getMe error:', err);
    return res.status(500).json({ success: false, message: 'Failed to fetch user' });
  }
};
const User = require('../models/User');
const Otp = require('../models/Otp');
const jwt = require('jsonwebtoken');
const sendEmail = require('../utils/sendEmail');
const path = require('path');

const JWT_EXPIRES = '7d';

const generateToken = (user) => {
  return jwt.sign({ id: user._id, roles: user.roles }, process.env.JWT_SECRET, { expiresIn: JWT_EXPIRES });
};

exports.sendRegisterOtp = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ success: false, message: 'Email required' });

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

    await Otp.create({ email, otp, expiresAt });
    await sendEmail({ to: email, subject: 'Registration OTP', html: `<p>Your OTP: <b>${otp}</b></p>` });

    return res.json({ success: true, message: 'OTP sent' });
  } catch (err) {
    console.error('sendRegisterOtp error:', err);
    return res.status(500).json({ success: false, message: 'Failed to send OTP' });
  }
};

exports.register = async (req, res) => {
  try {
    const { name, email, rollno, dob, class: cls, password, otp, role } = req.body;
    const profilePic = req.file ? path.join('profilePics', req.file.filename) : undefined;

    if (!name || !email || !password || !otp) return res.status(400).json({ success: false, message: 'Missing required fields' });

    // verify OTP
    const record = await Otp.findOne({ email }).sort({ createdAt: -1 });
    if (!record || record.otp !== otp) return res.status(400).json({ success: false, message: 'Invalid OTP' });
    if (record.expiresAt < new Date()) return res.status(400).json({ success: false, message: 'OTP expired' });

    const existing = await User.findOne({ email });
    if (existing) return res.status(400).json({ success: false, message: 'User already exists' });

    const allowed = ['student', 'faculty', 'seating', 'events', 'admin'];
    const assignRole = allowed.includes(role) ? role : 'student';

    const userData = {
      name,
      email: email.toLowerCase(),
      passwordHash: password,
      roles: [assignRole],
      profilePic,
      googleId: undefined
    };
    if (assignRole === 'student') {
      userData.rollno = rollno;
      if (dob) userData.dob = dob;
      if (cls) userData.class = cls;
    }

    const user = await User.create(userData);
    await Otp.deleteMany({ email });

    const token = generateToken(user);
    return res.json({ success: true, message: 'Registered', token, user: { _id: user._id, name: user.name, email: user.email, roles: user.roles, profilePic: user.profilePic } });
  } catch (err) {
    console.error('register error:', err);
    return res.status(500).json({ success: false, message: 'Registration failed' });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password, role } = req.body;
    if (!email || !password) return res.status(400).json({ success: false, message: 'Email and password required' });

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) return res.status(401).json({ success: false, message: 'Invalid credentials' });

    if (!user.passwordHash) return res.status(401).json({ success: false, message: 'Please use Google login for this account' });

    const match = await user.comparePassword(password);
    if (!match) return res.status(401).json({ success: false, message: 'Invalid credentials' });

    if (role && (!user.roles || !user.roles.includes(role))) return res.status(403).json({ success: false, message: `Access denied for role: ${role}` });

    const token = generateToken(user);
    return res.json({ success: true, message: 'Login successful', token, user: { _id: user._id, name: user.name, email: user.email, roles: user.roles, profilePic: user.profilePic } });
  } catch (err) {
    console.error('login error:', err);
    return res.status(500).json({ success: false, message: 'Login failed' });
  }
};

exports.googleLogin = async (req, res) => {
  try {
    const { name, email, googleId, picture } = req.body;
    if (!email || !googleId) return res.status(400).json({ success: false, message: 'Missing google payload' });

    let user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      user = await User.create({ name, email: email.toLowerCase(), passwordHash: Math.random().toString(36), googleId, roles: ['student'], profilePic: picture });
    }

    const token = generateToken(user);
    return res.json({ success: true, message: 'Google login successful', token, user: { _id: user._id, name: user.name, email: user.email, roles: user.roles, profilePic: user.profilePic } });
  } catch (err) {
    console.error('googleLogin error:', err);
    return res.status(500).json({ success: false, message: 'Google login failed' });
  }
};

exports.sendForgotOtp = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ success: false, message: 'Email required' });
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) return res.status(400).json({ success: false, message: 'User not found' });

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);
    await Otp.create({ email, otp, expiresAt });
    await sendEmail({ to: email, subject: 'Password Reset OTP', html: `<p>Your OTP: <b>${otp}</b></p>` });
    return res.json({ success: true, message: 'OTP sent' });
  } catch (err) {
    console.error('sendForgotOtp error:', err);
    return res.status(500).json({ success: false, message: 'Failed to send OTP' });
  }
};

exports.resetPassword = async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body;
    if (!email || !otp || !newPassword) return res.status(400).json({ success: false, message: 'Missing fields' });

    const record = await Otp.findOne({ email }).sort({ createdAt: -1 });
    if (!record || record.otp !== otp) return res.status(400).json({ success: false, message: 'Invalid OTP' });
    if (record.expiresAt < new Date()) return res.status(400).json({ success: false, message: 'OTP expired' });

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) return res.status(400).json({ success: false, message: 'User not found' });

    user.passwordHash = newPassword;
    await user.save();
    await Otp.deleteMany({ email });

    return res.json({ success: true, message: 'Password updated' });
  } catch (err) {
    console.error('resetPassword error:', err);
    return res.status(500).json({ success: false, message: 'Failed to reset password' });
  }
};

exports.getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-passwordHash');
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    return res.json({ success: true, message: 'User fetched', user });
  } catch (err) {
    console.error('getMe error:', err);
    return res.status(500).json({ success: false, message: 'Failed to fetch user' });
  }
};
const User = require('../models/User');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

// Generate JWT Token
const generateToken = (userId, roles) => {
  return jwt.sign(
    { id: userId, roles },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );
};

// @desc    Register new user
// @route   POST /api/auth/register
// @access  Public
exports.register = async (req, res) => {
  try {
    const { name, email, password, roles, rollNo, dob, class: userClass, department } = req.body;

    // Validation
    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide name, email, and password'
      });
    }

    // Check if roles include student and rollNo is missing
    if (roles && roles.includes('student') && !rollNo) {
      return res.status(400).json({
        success: false,
        message: 'Roll number is required for student registration'
      });
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'User with this email already exists'
      });
    }

    // If rollNo provided, check if student with this rollNo exists
    if (rollNo) {
      const existingStudent = await User.findOne({ rollNo });
      if (existingStudent) {
        return res.status(400).json({
          success: false,
          message: 'Student with this roll number already exists'
        });
      }
    }

    // Create user
    const user = new User({
      name,
      email: email.toLowerCase(),
      passwordHash: password, // Will be hashed by pre-save hook
      roles: roles || ['student'],
      rollNo: roles && roles.includes('student') ? rollNo : undefined,
      dob,
      class: userClass,
      department
    });

    await user.save();

    // Generate token
    const token = generateToken(user._id, user.roles);

    // Return user data (without password)
    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        roles: user.roles,
        rollNo: user.rollNo,
        dob: user.dob,
        class: user.class,
        department: user.department
      }
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during registration',
      error: error.message
    });
  }
};

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
exports.login = async (req, res) => {
  try {
    const { email, password, role } = req.body;

    // Validation
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide email and password'
      });
    }

    // Find user
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      console.log('Login: user not found for', email);
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    // Ensure user has a password (Google-only accounts may not)
    if (!user.passwordHash) {
      console.log('Login: user has no passwordHash, suggest Google login for', email);
      return res.status(401).json({
        success: false,
        message: 'Please use Google login for this account'
      });
    }

    // Check password (guard with try/catch to avoid unexpected errors)
    let isMatch = false;
    try {
      isMatch = await user.comparePassword(password);
    } catch (cmpErr) {
      console.error('Error comparing password for', email, cmpErr);
      return res.status(500).json({ success: false, message: 'Error verifying password' });
    }

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    // If a specific role was requested for this login, ensure the user has it
    if (role) {
      if (!user.roles || !user.roles.includes(role)) {
        return res.status(403).json({
          success: false,
          message: `Access denied for role: ${role}`
        });
      }
    }

    // Generate token
    const token = generateToken(user._id, user.roles);

    // Return user data
    res.json({
      success: true,
      message: 'Login successful',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        roles: user.roles,
        rollNo: user.rollNo,
        dob: user.dob,
        class: user.class,
        department: user.department,
        profilePicUrl: user.profilePicUrl
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during login',
      error: error.message
    });
  }
};

// @desc    Get current user
// @route   GET /api/auth/me
// @access  Private
exports.getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-passwordHash');
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.json({
      success: true,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        roles: user.roles,
        rollNo: user.rollNo,
        dob: user.dob,
        class: user.class,
        department: user.department,
        profilePicUrl: user.profilePicUrl,
        createdAt: user.createdAt
      }
    });
  } catch (error) {
    console.error('GetMe error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// @desc    Update user profile
// @route   PUT /api/auth/profile
// @access  Private
exports.updateProfile = async (req, res) => {
  try {
    const { name, dob, class: userClass, department, rollNo } = req.body;

    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Update fields
    if (name) user.name = name;
    if (dob) user.dob = dob;
    if (userClass) user.class = userClass;
    if (department) user.department = department;
    
    // Only allow students to update rollNo
    if (rollNo && user.roles.includes('student')) {
      // Check if rollNo is already taken by another user
      const existingStudent = await User.findOne({ rollNo, _id: { $ne: user._id } });
      if (existingStudent) {
        return res.status(400).json({
          success: false,
          message: 'Roll number already exists'
        });
      }
      user.rollNo = rollNo;
    }

    await user.save();

    res.json({
      success: true,
      message: 'Profile updated successfully',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        roles: user.roles,
        rollNo: user.rollNo,
        dob: user.dob,
        class: user.class,
        department: user.department,
        profilePicUrl: user.profilePicUrl
      }
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// @desc    Admin login (only users with 'admin' role)
// @route   POST /api/admin/login
// @access  Public
exports.adminLogin = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Please provide email and password' });
    }

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    // Check password
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    // Ensure user has admin role
    if (!user.roles || !user.roles.includes('admin')) {
      return res.status(403).json({ success: false, message: 'Access denied. Admins only.' });
    }

    // Generate token
    const token = generateToken(user._id, user.roles);

    res.json({
      success: true,
      message: 'Admin login successful',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        roles: user.roles
      }
    });
  } catch (error) {
    console.error('Admin login error:', error);
    res.status(500).json({ success: false, message: 'Server error during admin login', error: error.message });
  }
};
