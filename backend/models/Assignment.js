const mongoose = require('mongoose');

const assignmentSchema = new mongoose.Schema({
  courseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
  // Support both field names
  course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course' },
  facultyId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  title: { type: String, required: true },
  description: { type: String },
  instructions: { type: String },
  deadline: { type: Date },
  dueDate: { type: Date },
  maxMarks: { type: Number, default: 100 },
  passingMarks: { type: Number, default: 40 },
  type: { type: String, enum: ['assignment', 'quiz', 'project', 'lab'], default: 'assignment' },
  status: { type: String, enum: ['draft', 'published', 'closed', 'graded'], default: 'published' },
  // File attachment
  attachmentUrl: { type: String },
  attachmentName: { type: String },
  // Submission settings
  allowLateSubmission: { type: Boolean, default: false },
  latePenaltyPercent: { type: Number, default: 10 },
  maxLateHours: { type: Number, default: 24 },
  // Tracking
  submissionCount: { type: Number, default: 0 },
  gradedCount: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now }
}, { timestamps: true });

// Pre-save hook to sync fields
assignmentSchema.pre('save', function(next) {
  if (this.courseId && !this.course) this.course = this.courseId;
  if (this.course && !this.courseId) this.courseId = this.course;
  if (this.facultyId && !this.createdBy) this.createdBy = this.facultyId;
  if (this.createdBy && !this.facultyId) this.facultyId = this.createdBy;
  if (this.deadline && !this.dueDate) this.dueDate = this.deadline;
  if (this.dueDate && !this.deadline) this.deadline = this.dueDate;
  next();
});

// Virtual for checking if assignment is past due
assignmentSchema.virtual('isPastDue').get(function() {
  const due = this.deadline || this.dueDate;
  return due ? new Date() > new Date(due) : false;
});

// Virtual for remaining time
assignmentSchema.virtual('remainingTime').get(function() {
  const due = this.deadline || this.dueDate;
  if (!due) return null;
  const diff = new Date(due) - new Date();
  if (diff < 0) return 'Past due';
  const hours = Math.floor(diff / (1000 * 60 * 60));
  const days = Math.floor(hours / 24);
  if (days > 0) return `${days} day(s)`;
  return `${hours} hour(s)`;
});

// Static method to get pending submissions for a student
assignmentSchema.statics.getPendingForStudent = async function(studentId, courseIds) {
  const Submission = mongoose.model('Submission');
  
  // Get all assignments for the courses
  const assignments = await this.find({
    $or: [
      { courseId: { $in: courseIds } },
      { course: { $in: courseIds } }
    ],
    status: { $in: ['published', 'closed'] }
  }).populate('courseId course', 'title code');
  
  // Get student's submissions
  const submissions = await Submission.find({ student: studentId });
  const submittedAssignmentIds = submissions.map(s => s.assignment?.toString());
  
  return assignments.filter(a => !submittedAssignmentIds.includes(a._id.toString()));
};

assignmentSchema.set('toJSON', { virtuals: true });
assignmentSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Assignment', assignmentSchema);
