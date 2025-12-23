const mongoose = require('mongoose');
const User = require('./models/User');

async function checkUser() {
  try {
    await mongoose.connect('mongodb://localhost:27017/acadex', { useNewUrlParser: true });
    
    // Find the user currently logged in (assuming there's a test user)
    const users = await User.find({}).select('_id email roles');
    console.log('All users in database:');
    users.forEach(u => {
      console.log(`  - ${u.email}: roles=${JSON.stringify(u.roles)}`);
    });
    
    // Find any user with 'faculty' role
    const facultyUser = await User.findOne({ roles: 'faculty' }).select('_id email roles');
    if (facultyUser) {
      console.log(`\nFaculty user found: ${facultyUser.email} with roles: ${JSON.stringify(facultyUser.roles)}`);
    } else {
      console.log('\nNo faculty user found. User needs faculty role to access faculty endpoints.');
    }
    
    mongoose.connection.close();
  } catch (err) {
    console.error('Error:', err.message);
    mongoose.connection.close();
  }
}

checkUser();
