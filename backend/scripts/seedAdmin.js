require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const path = require('path');

// Try to use same config as the app
const MONGO_URI = process.env.MONGODB_URI || process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/zignasa';

const User = require(path.join(__dirname, '..', 'models', 'User'));

async function seed() {
  try {
    await mongoose.connect(MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true });
    console.log('Connected to MongoDB');

    const email = 'admin@example.com';
    let user = await User.findOne({ email });
    if (user) {
      console.log('Admin user already exists:', email);
      console.log('roles:', user.roles);
      process.exit(0);
    }

    const passwordHash = await bcrypt.hash('Admin123', 10);
    user = await User.create({ name: 'Admin', email, passwordHash, roles: ['admin'] });
    console.log('Created admin user:', email);
    process.exit(0);
  } catch (err) {
    console.error('Seed error', err);
    process.exit(1);
  }
}

seed();
