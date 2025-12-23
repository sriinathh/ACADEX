const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const allowedRoles = ['student', 'faculty', 'seating', 'events', 'admin', 'club', 'clubCoordinator', 'eventManager', 'organizer', 'eventsOrganizer'];

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String },
  roles: { type: [String], enum: allowedRoles, default: ['student'] },
  rollNo: { type: String },
  dob: { type: String },
  class: { type: String }, // Year (e.g., "2024")
  className: { type: String }, // Class name (e.g., "CS-A")
  semester: { type: String }, // Semester (e.g., "6")
  department: { type: String }, // Branch/Department
  profilePic: { type: String }, // Profile picture URL or base64
  googleId: { type: String },
  isVerified: { type: Boolean, default: false },
  // LEARN BRIDGE fields
  attendance: { type: Number, default: 75, min: 0, max: 100 },
  credits: { type: Number, default: 0 },
  gpa: { type: Number, default: 7.0, min: 0, max: 10 },
  leaderboardPoints: { type: Number, default: 0 },
  badges: { type: [String], default: [] }
}, { timestamps: true });

// Hash password before saving if changed
userSchema.pre('save', async function(next) {
  if (!this.isModified('passwordHash')) return next();
  if (!this.passwordHash) return next();
  try {
    if (this.passwordHash.startsWith('$2')) return next();
    const salt = await bcrypt.genSalt(10);
    this.passwordHash = await bcrypt.hash(this.passwordHash, salt);
    return next();
  } catch (err) {
    return next(err);
  }
});

userSchema.methods.comparePassword = async function(candidate) {
  if (!this.passwordHash) return false;
  return bcrypt.compare(candidate, this.passwordHash);
};

module.exports = mongoose.model('User', userSchema);
