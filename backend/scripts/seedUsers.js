require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');

const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log('✅ MongoDB Connected');
  } catch (error) {
    console.error('❌ MongoDB connection error:', error);
    process.exit(1);
  }
};

const seedUsers = async () => {
  try {
    await connectDB();

    // Clear existing test users (optional - comment out to preserve existing data)
    // await User.deleteMany({});
    // console.log('🗑️  Cleared existing users');

    const testUsers = [
      {
        name: 'System Administrator',
        email: 'admin@iaems.edu',
        passwordHash: 'Admin@123',
        roles: ['admin'],
        department: 'Administration',
        isVerified: true
      },
      {
        name: 'Dr. John Smith',
        email: 'faculty@iaems.edu',
        passwordHash: 'Faculty@123',
        roles: ['faculty'],
        department: 'Computer Science',
        isVerified: true
      },
      {
        name: 'Jane Doe',
        email: 'student@iaems.edu',
        passwordHash: 'Student@123',
        roles: ['student'],
        rollNo: '21CS001',
        class: 'CSE 3rd Year',
        department: 'Computer Science',
        dob: new Date('2002-05-15'),
        isVerified: true
      },
      {
        name: 'Exam Controller',
        email: 'seating@iaems.edu',
        passwordHash: 'Seating@123',
        roles: ['seating'],
        department: 'Examination Cell',
        isVerified: true
      },
      {
        name: 'Event Coordinator',
        email: 'event@iaems.edu',
        passwordHash: 'Event@123',
        roles: ['event'],
        department: 'Student Affairs',
        isVerified: true
      },
      // Multi-role user example
      {
        name: 'Prof. Sarah Wilson',
        email: 'multirole@iaems.edu',
        passwordHash: 'Multi@123',
        roles: ['faculty', 'event'],
        department: 'Computer Science',
        isVerified: true
      }
    ];

    for (const userData of testUsers) {
      // Check if user already exists
      const existingUser = await User.findOne({ email: userData.email });
      if (existingUser) {
        console.log(`⚠️  User already exists: ${userData.email}`);
        continue;
      }

      // Create user (password will be hashed by pre-save hook)
      const user = new User(userData);
      await user.save();
      console.log(`✅ Created user: ${userData.email} (${userData.roles.join(', ')})`);
    }

    console.log('\n🎉 Seed completed successfully!\n');
    console.log('📋 Test Users Created:');
    console.log('==========================================');
    console.log('Admin       : admin@iaems.edu / Admin@123');
    console.log('Faculty     : faculty@iaems.edu / Faculty@123');
    console.log('Student     : student@iaems.edu / Student@123 (Roll: 21CS001)');
    console.log('Seating Mgr : seating@iaems.edu / Seating@123');
    console.log('Event Org   : event@iaems.edu / Event@123');
    console.log('Multi-role  : multirole@iaems.edu / Multi@123 (faculty + event)');
    console.log('==========================================\n');

    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding users:', error);
    process.exit(1);
  }
};

seedUsers();
