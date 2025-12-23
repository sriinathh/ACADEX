const mongoose = require('mongoose');

const interventionSchema = new mongoose.Schema({
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  facultyId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  courseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
  
  // Intervention details
  type: { 
    type: String, 
    enum: ['COUNSELING', 'EXTRA_CLASS', 'MENTORSHIP', 'STUDY_MATERIAL', 'ASSIGNMENT_HELP', 'OTHER'],
    required: true
  },
  
  reason: { type: String, required: true }, // Why intervention was needed
  description: { type: String }, // What was done
  
  // Status
  status: { 
    type: String, 
    enum: ['PLANNED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'],
    default: 'PLANNED'
  },
  
  // Effectiveness tracking
  preInterventionScore: { type: Number },
  postInterventionScore: { type: Number },
  effectiveness: { 
    type: String, 
    enum: ['VERY_EFFECTIVE', 'EFFECTIVE', 'SOMEWHAT_EFFECTIVE', 'NOT_EFFECTIVE', 'NOT_MEASURED'],
    default: 'NOT_MEASURED'
  },
  
  // Dates
  plannedDate: { type: Date },
  completedDate: { type: Date },
  
  // Notes
  notes: { type: String },
  followUpRequired: { type: Boolean, default: false },
  followUpDate: { type: Date }
}, { timestamps: true });

interventionSchema.index({ studentId: 1, createdAt: -1 });
interventionSchema.index({ facultyId: 1, status: 1 });

module.exports = mongoose.model('Intervention', interventionSchema);
