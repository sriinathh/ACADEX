const mongoose = require('mongoose');

const analyticsSnapshotSchema = new mongoose.Schema({
  facultyId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  courseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Course' },
  
  snapshotDate: { type: Date, default: Date.now },
  snapshotType: { 
    type: String, 
    enum: ['DAILY', 'WEEKLY', 'MONTHLY', 'SEMESTER'], 
    default: 'DAILY' 
  },
  
  // Aggregate metrics
  metrics: {
    totalStudents: { type: Number, default: 0 },
    averageAttendance: { type: Number, default: 0 },
    averageGrade: { type: Number, default: 0 },
    passRate: { type: Number, default: 0 },
    
    // Risk distribution
    lowRiskCount: { type: Number, default: 0 },
    mediumRiskCount: { type: Number, default: 0 },
    highRiskCount: { type: Number, default: 0 },
    
    // Engagement
    averageStudyTime: { type: Number, default: 0 },
    assignmentCompletionRate: { type: Number, default: 0 },
    activeStudentsCount: { type: Number, default: 0 }
  },
  
  // AI-generated insights
  insights: [{
    type: { type: String, enum: ['WARNING', 'SUGGESTION', 'INSIGHT', 'ACHIEVEMENT'] },
    message: String,
    priority: { type: Number, min: 1, max: 5 },
    affectedStudents: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }]
  }],
  
  // Trends
  trends: {
    attendanceTrend: { type: String, enum: ['IMPROVING', 'DECLINING', 'STABLE'] },
    performanceTrend: { type: String, enum: ['IMPROVING', 'DECLINING', 'STABLE'] },
    engagementTrend: { type: String, enum: ['IMPROVING', 'DECLINING', 'STABLE'] }
  }
}, { timestamps: true });

analyticsSnapshotSchema.index({ facultyId: 1, snapshotDate: -1 });
analyticsSnapshotSchema.index({ courseId: 1, snapshotDate: -1 });

module.exports = mongoose.model('AnalyticsSnapshot', analyticsSnapshotSchema);
