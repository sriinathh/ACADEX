require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const path = require('path');

const MONGO_URI = process.env.MONGODB_URI || process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/zignasa';
const User = require(path.join(__dirname, '..', 'models', 'User'));

(async function dump() {
  try {
    await mongoose.connect(MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true });
    console.log('Connected to MongoDB at', MONGO_URI);
    const email = 'admin@example.com';
    const user = await User.findOne({ email }).lean();
    if (!user) {
      console.log('Admin user not found:', email);
      process.exit(0);
    }
    const hasPasswordHash = !!user.passwordHash;
    let matches = false;
    if (hasPasswordHash) {
      matches = await bcrypt.compare('Admin123', user.passwordHash);
    }
    // Print safe info for debugging
    console.log('Admin user:');
    console.log({ email: user.email, roles: user.roles, hasPasswordHash, passwordMatchesAdmin123: matches });
    if (hasPasswordHash) console.log('passwordHash (Dev only):', user.passwordHash);
    process.exit(0);
  } catch (err) {
    console.error('dumpAdmin error', err);
    process.exit(1);
  }
})();
