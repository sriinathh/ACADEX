require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const path = require('path');

// Use same DB config as the app
const MONGO_URI = process.env.MONGODB_URI || process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/zignasa';

const User = require(path.join(__dirname, '..', 'models', 'User'));

async function reset() {
  try {
    await mongoose.connect(MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true });
    console.log('Connected to MongoDB');

    const email = 'admin@example.com';
    let user = await User.findOne({ email });
    const newPassword = 'Admin123';
    const passwordHash = await bcrypt.hash(newPassword, 10);

    if (!user) {
      user = await User.create({ name: 'Admin', email, passwordHash, roles: ['admin'] });
      console.log('Admin user created with email:', email);
    } else {
      user.passwordHash = passwordHash;
      await user.save();
      console.log('Admin password reset for:', email);
    }

    console.log('Reset completed. You can now login with', email, '/', newPassword);
    process.exit(0);
  } catch (err) {
    console.error('Reset error', err);
    process.exit(1);
  }
}

reset();
