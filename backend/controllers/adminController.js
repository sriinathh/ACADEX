const User = require('../models/User');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

const JWT_EXPIRES = '7d';
const generateToken = (user) => jwt.sign({ id: user._id, roles: user.roles }, process.env.JWT_SECRET || 'secret123', { expiresIn: JWT_EXPIRES });

exports.getAllUsers = async (req, res) => {
  try {
    const role = req.query.role;
    let query = {};
    if (role) {
      query.roles = role;
    }
    const users = await User.find(query).select('-passwordHash');
    return res.json(users);
  } catch (err) {
    console.error('getAllUsers error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

exports.getUsersByRole = async (req, res) => {
  try {
    const role = req.params.role;
    const users = await User.find({ roles: role }).select('-passwordHash');
    return res.json({ success: true, message: 'Users fetched', data: { users } });
  } catch (err) {
    console.error('getUsersByRole error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

exports.deleteUser = async (req, res) => {
  try {
    const id = req.params.id;
    await User.findByIdAndDelete(id);
    return res.json({ success: true, message: 'User deleted' });
  } catch (err) {
    console.error('deleteUser error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};
// controllers/adminController.js

exports.getDashboard = async (req, res) => {
  try {
    res.json({
      message: "Welcome to Admin Dashboard",
      user: req.user,
      data: {
        users: [],
        stats: {
          totalUsers: 0,
          totalStudents: 0,
          totalFaculty: 0
        }
      }
    });
  } catch (err) {
    res.status(500).json({ message: "Error fetching dashboard", error: err.message });
  }
};

// Admin login handler (separate from general auth controller)
exports.adminLogin = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ success: false, message: 'Email and password required' });

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) return res.status(401).json({ success: false, message: 'Invalid credentials' });

    if (!user.passwordHash) return res.status(401).json({ success: false, message: 'Please use Google login for this account' });

    const match = await user.comparePassword(password);
    if (!match) return res.status(401).json({ success: false, message: 'Invalid credentials' });

    if (!user.roles || !user.roles.includes('admin')) {
      return res.status(403).json({ success: false, message: 'Access denied. Admins only.' });
    }

    const token = generateToken(user);
    return res.json({ success: true, message: 'Admin login successful', token, user: { id: user._id, name: user.name, email: user.email, roles: user.roles } });
  } catch (err) {
    console.error('adminLogin error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

// Grant a role to a user (admin only)
exports.grantRole = async (req, res) => {
  try {
    const { email, role } = req.body;
    if (!email || !role) return res.status(400).json({ success: false, message: 'email and role are required' });

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    // ensure roles array exists
    user.roles = Array.isArray(user.roles) ? user.roles : (user.role ? [user.role] : []);

    if (user.roles.includes(role)) {
      return res.json({ success: true, message: 'User already has role', data: { user: { id: user._id, email: user.email, roles: user.roles } } });
    }

    // push and save
    user.roles.push(role);
    await user.save();

    return res.json({ success: true, message: 'Role granted', data: { user: { id: user._id, email: user.email, roles: user.roles } } });
  } catch (err) {
    console.error('grantRole error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};
