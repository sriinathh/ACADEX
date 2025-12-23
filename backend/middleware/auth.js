const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Auth middleware - verifies JWT and attaches user to request
const auth = async (req, res, next) => {
  try {
    // Accept multiple header casing forms and common alternatives
    const authHeader = req.headers.authorization || req.headers.Authorization || req.header('Authorization') || req.header('authorization') || req.headers['x-access-token'];

    if (!authHeader) {
      return res.status(401).json({ success: false, message: 'No token provided. Authorization denied.' });
    }

    // authHeader may be "Bearer <token>" or directly the token
    let token = authHeader;
    if (typeof token === 'string' && token.startsWith('Bearer ')) token = token.slice('Bearer '.length);

    if (!token) return res.status(401).json({ success: false, message: 'No token provided. Authorization denied.' });

    const JWT_SECRET = process.env.JWT_SECRET || 'secret123';
    const decoded = jwt.verify(token, JWT_SECRET);

    // Load user (exclude password field)
    const user = await User.findById(decoded.id).select('-passwordHash');
    if (!user) return res.status(401).json({ success: false, message: 'User not found. Authorization denied.' });

    req.user = { id: user._id, email: user.email, roles: user.roles || [], name: user.name };
    return next();
  } catch (err) {
    console.error('Auth middleware error:', err?.message || err);
    if (err && (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError')) {
      return res.status(401).json({ success: false, message: 'Invalid or expired token' });
    }
    return res.status(500).json({ success: false, message: 'Server error in authentication' });
  }
};

// Default export (middleware function)
module.exports = auth;
// Named export for backward compatibility: `const { verifyToken } = require('../middleware/auth')`
module.exports.verifyToken = auth;
