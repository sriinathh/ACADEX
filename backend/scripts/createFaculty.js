// backend/scripts/createFaculty.js
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const User = require('../models/User');

async function run() {
  const mongoUri = process.env.MONGO_URI || 'mongodb://localhost:27017/learnbridge';
  console.log('Using MONGO_URI:', mongoUri);
  await mongoose.connect(mongoUri, { useNewUrlParser: true, useUnifiedTopology: true });
  console.log('Connected to MongoDB');

  const email = 'faculty@example.com';
  const password = 'faculty123';

  const hashed = await bcrypt.hash(password, 10);

  const update = {
    name: 'Faculty User',
    email,
    passwordHash: hashed,
    roles: ['faculty'],
    profilePic: '',
  };

  const opts = { upsert: true, new: true, setDefaultsOnInsert: true };
  const user = await User.findOneAndUpdate({ email }, update, opts);

  console.log('Faculty user created/updated:');
  console.log({ id: user._id.toString(), email: user.email, roles: user.roles });
  console.log('Password (plain):', password);
  await mongoose.disconnect();
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
