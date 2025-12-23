const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');

async function createTestFacultyUser() {
  try {
    await mongoose.connect('mongodb://localhost:27017/acadex', { useNewUrlParser: true });
    
    // Create a test faculty user
    const email = 'faculty@example.com';
    const password = 'faculty123';
    
    // Check if user already exists
    let user = await User.findOne({ email });
    if (!user) {
      const passwordHash = await bcrypt.hash(password, 10);
      user = new User({
        email,
        passwordHash,
        roles: ['faculty'],
        name: 'Test Faculty',
        phone: '9999999999',
        department: 'Computer Science'
      });
      await user.save();
      console.log(`✓ Created faculty user: ${email} with password: ${password}`);
      console.log(`  Roles: ${JSON.stringify(user.roles)}`);
    } else {
      // Update roles if user exists
      if (!user.roles.includes('faculty')) {
        user.roles.push('faculty');
        await user.save();
        console.log(`✓ Updated user ${email} - added faculty role`);
        console.log(`  Roles: ${JSON.stringify(user.roles)}`);
      } else {
        console.log(`✓ User ${email} already exists with faculty role`);
        console.log(`  Roles: ${JSON.stringify(user.roles)}`);
      }
    }
    
    mongoose.connection.close();
  } catch (err) {
    console.error('Error:', err.message);
    mongoose.connection.close();
  }
}

createTestFacultyUser();
