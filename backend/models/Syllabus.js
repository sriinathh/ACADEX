const mongoose = require('mongoose');

const syllabusTopicSchema = new mongoose.Schema({
  unit: { type: Number, required: true },
  unitName: String,
  topic: { type: String, required: true },
  subtopics: [String],
  coverageStatus: {
    type: String,
    enum: ['pending', 'in-progress', 'covered'],
    default: 'pending'
  },
  coveredDate: Date,
  priority: { type: String, enum: ['high', 'medium', 'low'], default: 'medium' },
  examWeight: { type: Number, default: 1 }, // 1-10 importance for exams
  estimatedHours: Number
});

const syllabusSchema = new mongoose.Schema({
  subject: { type: String, required: true },
  subjectCode: String,
  subjectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject' },
  
  faculty: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  semester: String,
  branch: String,
  academicYear: String,
  
  // File data
  pdfUrl: String,
  fileName: String,
  fileSize: Number,
  uploadDate: { type: Date, default: Date.now },
  
  // Parsed structure
  rawText: String,
  topics: [syllabusTopicSchema],
  
  // AI processed data
  aiProcessed: { type: Boolean, default: false },
  mindMapData: mongoose.Schema.Types.Mixed, // JSON structure for mind map
  examFocusAreas: [String],
  
  // Coverage tracking
  totalTopics: { type: Number, default: 0 },
  coveredTopics: { type: Number, default: 0 },
  coveragePercentage: { type: Number, default: 0 },
  
  // Version control
  version: { type: Number, default: 1 },
  previousVersions: [{
    version: Number,
    uploadDate: Date,
    pdfUrl: String
  }],
  
  // Status
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

// Indexes
syllabusSchema.index({ subject: 1, faculty: 1 });
syllabusSchema.index({ subjectId: 1 });
syllabusSchema.index({ branch: 1, semester: 1 });

// Methods
syllabusSchema.methods.updateCoverageStats = function() {
  const covered = this.topics.filter(t => t.coverageStatus === 'covered').length;
  this.totalTopics = this.topics.length;
  this.coveredTopics = covered;
  this.coveragePercentage = this.totalTopics > 0 
    ? Math.round((covered / this.totalTopics) * 100) 
    : 0;
  return this.save();
};

syllabusSchema.methods.markTopicCovered = function(topicId) {
  const topic = this.topics.id(topicId);
  if (topic) {
    topic.coverageStatus = 'covered';
    topic.coveredDate = new Date();
    return this.updateCoverageStats();
  }
  return this.save();
};

syllabusSchema.methods.markTopicInProgress = function(topicId) {
  const topic = this.topics.id(topicId);
  if (topic) {
    topic.coverageStatus = 'in-progress';
    return this.save();
  }
  return this.save();
};

module.exports = mongoose.model('Syllabus', syllabusSchema);
