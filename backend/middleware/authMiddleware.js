const jwt = require('jsonwebtoken');
const User = require('../models/User');

const JWT_SECRET = process.env.JWT_SECRET || 'secret123';

/**
 * Verifies Bearer JWT in Authorization header, loads the user, and sets req.user
 */
module.exports = async (req, res, next) => {
  const authHeader = req.headers.authorization || req.headers.Authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ success: false, message: 'No token provided' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    const user = await User.findById(decoded.id).select('-passwordHash');
    if (!user) return res.status(401).json({ success: false, message: 'Invalid token user' });
    req.user = { id: user._id, roles: user.roles, email: user.email };
    return next();
  } catch (err) {
    console.error('authMiddleware error:', err.message || err);
    return res.status(401).json({ success: false, message: 'Invalid or expired token' });
  }
};
