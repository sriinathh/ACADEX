const mongoose = require('mongoose');

const engagementScoreSchema = new mongoose.Schema({
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  courseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
  
  // Engagement metrics
  overallScore: { type: Number, min: 0, max: 100, default: 50 },
  
  components: {
    attendance: { type: Number, min: 0, max: 100, default: 0 },
    assignmentSubmission: { type: Number, min: 0, max: 100, default: 0 },
    classParticipation: { type: Number, min: 0, max: 100, default: 0 },
    resourceAccess: { type: Number, min: 0, max: 100, default: 0 },
    doubtResolution: { type: Number, min: 0, max: 100, default: 0 }
  },
  
  // Activity tracking
  lastActiveDate: { type: Date },
  consecutiveDaysActive: { type: Number, default: 0 },
  totalInteractions: { type: Number, default: 0 },
  
  // Calculated date
  calculatedAt: { type: Date, default: Date.now },
  
  // Trend
  trend: { 
    type: String, 
    enum: ['INCREASING', 'STABLE', 'DECREASING'],
    default: 'STABLE'
  },
  previousScore: { type: Number }
}, { timestamps: true });

engagementScoreSchema.index({ studentId: 1, courseId: 1 });

module.exports = mongoose.model('EngagementScore', engagementScoreSchema);
