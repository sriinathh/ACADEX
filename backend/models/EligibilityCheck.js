const mongoose = require('mongoose');

const EligibilityCheckSchema = new mongoose.Schema({
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  examId: { type: mongoose.Schema.Types.ObjectId, ref: 'Exam', required: true, index: true },
  
  isEligible: { type: Boolean, default: false },
  
  checks: {
    paymentStatus: { passed: Boolean, value: String },
    detentionStatus: { passed: Boolean, value: String },
    blockStatus: { passed: Boolean, value: String },
    attendance: { passed: Boolean, value: Number }
  },
  
  exclusionReasons: [String],
  
  checkedAt: { type: Date, default: Date.now },
  checkedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

EligibilityCheckSchema.index({ studentId: 1, examId: 1 }, { unique: true });

module.exports = mongoose.model('EligibilityCheck', EligibilityCheckSchema);
