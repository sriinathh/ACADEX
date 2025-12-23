const mongoose = require('mongoose');

const mindMapNodeSchema = new mongoose.Schema({
  id: String,
  name: { type: String, required: true },
  description: String,
  subtopics: [{
    id: String,
    name: String,
    description: String
  }]
});

const mindMapSchema = new mongoose.Schema({
  student: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  title: {
    type: String,
    required: true
  },
  subject: String,
  description: String,
  sourceType: {
    type: String,
    enum: ['keyword', 'pdf', 'syllabus'],
    default: 'keyword'
  },
  sourceKeyword: String,
  sourceFileName: String,
  topics: [mindMapNodeSchema],
  data: mongoose.Schema.Types.Mixed, // Raw data for rendering
  generatedBy: {
    type: String,
    enum: ['mistral', 'fallback'],
    default: 'mistral'
  },
  status: {
    type: String,
    enum: ['active', 'archived'],
    default: 'active'
  },
  lastAccessedAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Index for efficient queries
mindMapSchema.index({ student: 1, status: 1 });
mindMapSchema.index({ student: 1, createdAt: -1 });

// Static method to get student's mind maps
mindMapSchema.statics.getStudentMindMaps = async function(studentId, limit = 10) {
  return this.find({ student: studentId, status: 'active' })
    .sort({ lastAccessedAt: -1 })
    .limit(limit)
    .lean();
};

module.exports = mongoose.model('MindMap', mindMapSchema);
