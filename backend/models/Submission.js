const mongoose = require('mongoose');

const submissionSchema = new mongoose.Schema({
  assignment: { type: mongoose.Schema.Types.ObjectId, ref: 'Assignment', required: true },
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  // Submission content
  fileUrl: { type: String },
  fileName: { type: String },
  fileType: { type: String },
  text: { type: String },
  // Grading
  grade: { type: Number },
  maxGrade: { type: Number },
  feedback: { type: String },
  gradedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  gradedAt: { type: Date },
  // Status tracking
  status: { 
    type: String, 
    enum: ['submitted', 'late', 'graded', 'resubmit_requested', 'resubmitted'],
    default: 'submitted'
  },
  isLate: { type: Boolean, default: false },
  latePenaltyApplied: { type: Number, default: 0 },
  // Submission tracking
  submittedAt: { type: Date, default: Date.now },
  resubmissions: { type: Number, default: 0 },
  lastResubmittedAt: { type: Date }
}, { timestamps: true });

// Compound index
submissionSchema.index({ assignment: 1, student: 1 }, { unique: true });

// Pre-save hook to check late submission
submissionSchema.pre('save', async function(next) {
  if (this.isNew || this.isModified('submittedAt')) {
    const Assignment = mongoose.model('Assignment');
    const assignment = await Assignment.findById(this.assignment);
    
    if (assignment) {
      const dueDate = assignment.deadline || assignment.dueDate;
      if (dueDate && new Date(this.submittedAt) > new Date(dueDate)) {
        this.isLate = true;
        this.status = 'late';
        if (assignment.allowLateSubmission && assignment.latePenaltyPercent) {
          this.latePenaltyApplied = assignment.latePenaltyPercent;
        }
      }
    }
  }
  next();
});

// Post-save hook to update assignment submission count
submissionSchema.post('save', async function() {
  const Assignment = mongoose.model('Assignment');
  const count = await mongoose.model('Submission').countDocuments({ assignment: this.assignment });
  await Assignment.findByIdAndUpdate(this.assignment, { submissionCount: count });
});

// Virtual for final grade (after late penalty)
submissionSchema.virtual('finalGrade').get(function() {
  if (this.grade === null || this.grade === undefined) return null;
  if (this.latePenaltyApplied > 0) {
    const penalty = (this.grade * this.latePenaltyApplied) / 100;
    return Math.max(0, this.grade - penalty);
  }
  return this.grade;
});

// Static method to get all submissions for an assignment
submissionSchema.statics.getForAssignment = function(assignmentId) {
  return this.find({ assignment: assignmentId })
    .populate('student', 'name email rollNo')
    .sort({ submittedAt: -1 });
};

// Static method to get student's submission history
submissionSchema.statics.getStudentHistory = function(studentId) {
  return this.find({ student: studentId })
    .populate('assignment', 'title maxMarks deadline')
    .sort({ submittedAt: -1 });
};

submissionSchema.set('toJSON', { virtuals: true });
submissionSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Submission', submissionSchema);
