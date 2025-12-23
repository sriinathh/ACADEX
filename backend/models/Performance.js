const mongoose = require('mongoose');

const performanceSchema = new mongoose.Schema({
  student: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },
  // UCI Student Performance Dataset features
  studyTime: { type: Number, default: 20 }, // hours per week
  failures: { type: Number, default: 0 },
  absences: { type: Number, default: 0 },
  G1: { type: Number }, // first period grade (0-20)
  G2: { type: Number }, // second period grade (0-20)
  predictedG3: { type: Number }, // final grade prediction (0-20)
  predicted_final_grade: { type: Number }, // alias for predictedG3
  risk_level: {
    type: String,
    enum: ['LOW', 'MEDIUM', 'HIGH'],
    default: 'LOW'
  },
  recommendation: { type: String },
  lastUpdated: { type: Date, default: Date.now }
}, {
  timestamps: true
});

// Virtual for predicted_final_grade
performanceSchema.virtual('finalGrade').get(function() {
  return this.predictedG3 || this.predicted_final_grade;
});

module.exports = mongoose.model('Performance', performanceSchema);
