const mongoose = require('mongoose');

const syllabusUnitSchema = new mongoose.Schema({
  title: String,
  description: String,
  order: Number,
  isCompleted: { type: Boolean, default: false }
}, { _id: false });

const courseSchema = new mongoose.Schema({
  title: { type: String, required: true },
  code: { type: String, unique: true, sparse: true },
  year: { type: String },
  semester: { type: String },
  branch: { type: String },
  department: { type: String },
  section: { type: String },
  credits: { type: Number, default: 3 },
  description: { type: String },
  // Support both field names for backward compatibility
  facultyId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  faculty: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  students: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  syllabusUnits: [syllabusUnitSchema],
  // Auto-enrollment criteria
  autoEnroll: {
    enabled: { type: Boolean, default: false },
    criteria: {
      branch: String,
      year: String,
      semester: String,
      section: String
    }
  },
  // Course status
  status: { type: String, enum: ['active', 'archived', 'draft'], default: 'active' },
  // Attendance tracking summary
  totalClasses: { type: Number, default: 0 },
  // Assignment & performance tracking
  totalAssignments: { type: Number, default: 0 }
}, { timestamps: true });

// Pre-save hook to sync faculty and facultyId
courseSchema.pre('save', function(next) {
  if (this.faculty && !this.facultyId) {
    this.facultyId = this.faculty;
  } else if (this.facultyId && !this.faculty) {
    this.faculty = this.facultyId;
  }
  // Generate code if not provided
  if (!this.code && this.title) {
    const prefix = this.title.replace(/[^A-Z]/gi, '').substring(0, 3).toUpperCase();
    this.code = `${prefix}${Date.now().toString().slice(-4)}`;
  }
  next();
});

// Method to auto-enroll matching students
courseSchema.methods.autoEnrollStudents = async function() {
  if (!this.autoEnroll?.enabled || !this.autoEnroll?.criteria) return;
  
  const User = mongoose.model('User');
  const criteria = { roles: 'student' };
  
  if (this.autoEnroll.criteria.branch) {
    criteria.$or = [
      { department: this.autoEnroll.criteria.branch },
      { branch: this.autoEnroll.criteria.branch }
    ];
  }
  if (this.autoEnroll.criteria.year) criteria.class = this.autoEnroll.criteria.year;
  if (this.autoEnroll.criteria.semester) criteria.semester = this.autoEnroll.criteria.semester;
  
  const matchingStudents = await User.find(criteria).select('_id');
  const newStudentIds = matchingStudents.map(s => s._id);
  
  // Merge with existing students (avoid duplicates)
  const existingIds = this.students.map(id => id.toString());
  const toAdd = newStudentIds.filter(id => !existingIds.includes(id.toString()));
  
  if (toAdd.length > 0) {
    this.students.push(...toAdd);
    await this.save();
  }
  
  return toAdd.length;
};

// Static method to get courses for a student
courseSchema.statics.getCoursesForStudent = function(studentId) {
  return this.find({ students: studentId, status: 'active' }).populate('faculty facultyId', 'name email');
};

// Virtual for enrolled count
courseSchema.virtual('enrolledCount').get(function() {
  return this.students?.length || 0;
});

// Ensure virtuals are included in JSON
courseSchema.set('toJSON', { virtuals: true });
courseSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Course', courseSchema);
