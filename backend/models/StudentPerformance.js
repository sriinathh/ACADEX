const mongoose = require('mongoose');

const studentPerformanceSchema = new mongoose.Schema({
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  courseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
  
  // Grades from different periods
  g1: { type: Number, min: 0, max: 100, default: 0 }, // 1st period grade
  g2: { type: Number, min: 0, max: 100, default: 0 }, // 2nd period grade
  g3: { type: Number, min: 0, max: 100, default: 0 }, // Final grade
  
  // Academic metrics
  studyTime: { type: Number, min: 1, max: 4, default: 2 }, // 1:<2h, 2:2-5h, 3:5-10h, 4:>10h
  failures: { type: Number, min: 0, default: 0 }, // Past class failures
  absences: { type: Number, min: 0, default: 0 },
  attendancePercentage: { type: Number, min: 0, max: 100, default: 75 },
  
  // Support factors
  schoolSupport: { type: Boolean, default: false },
  familySupport: { type: Boolean, default: true },
  paidClasses: { type: Boolean, default: false },
  internet: { type: Boolean, default: true },
  
  // Social factors
  goOut: { type: Number, min: 1, max: 5, default: 3 }, // 1:low to 5:high
  romantic: { type: Boolean, default: false },
  freeTime: { type: Number, min: 1, max: 5, default: 3 },
  
  // Family background (for ML features)
  motherEducation: { type: Number, min: 0, max: 4, default: 2 },
  fatherEducation: { type: Number, min: 0, max: 4, default: 2 },
  
  // Calculated metrics
  assignmentsSubmitted: { type: Number, default: 0 },
  totalAssignments: { type: Number, default: 0 },
  assignmentCompletionRate: { type: Number, min: 0, max: 100, default: 0 },
  
  averageMarks: { type: Number, min: 0, max: 100, default: 0 },
  
  lastUpdated: { type: Date, default: Date.now }
}, { timestamps: true });

// Compound index for quick lookups
studentPerformanceSchema.index({ studentId: 1, courseId: 1 }, { unique: true });

module.exports = mongoose.model('StudentPerformance', studentPerformanceSchema);
