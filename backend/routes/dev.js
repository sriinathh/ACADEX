const express = require('express');
const router = express.Router();
const User = require('../models/User');

// Dev-only: seed a test user (POST /dev/seed-user)
// Body: { email, password, name, roles }
router.post('/seed-user', async (req, res) => {
  if (process.env.NODE_ENV === 'production') return res.status(403).json({ message: 'Not allowed in production' });
  try {
    const { email, password, name, roles } = req.body;
    if (!email || !password) return res.status(400).json({ message: 'email and password required' });

    let user = await User.findOne({ email: email.toLowerCase() });
    if (user) return res.json({ message: 'User already exists', user: { id: user._id, email: user.email } });

    user = await User.create({
      name: name || 'Dev User',
      email: email.toLowerCase(),
      passwordHash: password,
      roles: roles || ['student'],
      isVerified: true
    });

    return res.json({ message: 'User seeded', user: { id: user._id, email: user.email, roles: user.roles } });
  } catch (err) {
    console.error('Seed user error:', err);
    res.status(500).json({ message: 'Failed to seed user' });
  }
});

module.exports = router;
