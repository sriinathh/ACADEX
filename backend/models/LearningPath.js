const mongoose = require('mongoose');

const topicSchema = new mongoose.Schema({
  id: { type: String, required: true },
  name: { type: String, required: true },
  title: { type: String },
  description: { type: String },
  level: { 
    type: String, 
    enum: ['beginner', 'intermediate', 'advanced'],
    default: 'beginner'
  },
  estimatedTime: { type: String },
  sequenceOrder: { type: Number, required: true },
  status: {
    type: String,
    enum: ['pending', 'in-progress', 'completed'],
    default: 'pending'
  },
  progress: { type: Number, default: 0, min: 0, max: 100 },
  topics: [{ type: String }],
  resources: [{ type: String }],
  examWeighted: { type: Boolean, default: false },
  completedAt: { type: Date },
  startedAt: { type: Date }
}, { _id: false });

const learningPathSchema = new mongoose.Schema({
  student: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  title: { type: String, required: true },
  description: { type: String },
  sourceType: {
    type: String,
    enum: ['pdf', 'keyword', 'syllabus'],
    required: true
  },
  sourceKeyword: { type: String },
  sourceFileName: { type: String },
  steps: [topicSchema],
  overallProgress: { type: Number, default: 0, min: 0, max: 100 },
  totalEstimatedTime: { type: String },
  status: {
    type: String,
    enum: ['active', 'paused', 'completed', 'archived'],
    default: 'active'
  },
  generatedBy: {
    type: String,
    enum: ['mistral', 'fallback'],
    default: 'mistral'
  },
  lastAccessedAt: { type: Date, default: Date.now },
  completedAt: { type: Date }
}, { timestamps: true });

// Calculate overall progress
learningPathSchema.methods.calculateProgress = function() {
  if (!this.steps || this.steps.length === 0) return 0;
  
  const totalProgress = this.steps.reduce((sum, step) => sum + (step.progress || 0), 0);
  this.overallProgress = Math.round(totalProgress / this.steps.length);
  
  // Check if all steps are completed
  const allCompleted = this.steps.every(step => step.status === 'completed');
  if (allCompleted && this.status !== 'completed') {
    this.status = 'completed';
    this.completedAt = new Date();
  }
  
  return this.overallProgress;
};

// Update step status
learningPathSchema.methods.updateStepProgress = function(stepId, progress, status) {
  const step = this.steps.find(s => s.id === stepId);
  if (!step) return null;
  
  step.progress = progress;
  
  if (status) {
    step.status = status;
  } else if (progress >= 100) {
    step.status = 'completed';
    step.completedAt = new Date();
  } else if (progress > 0) {
    step.status = 'in-progress';
    if (!step.startedAt) {
      step.startedAt = new Date();
    }
  }
  
  this.calculateProgress();
  this.lastAccessedAt = new Date();
  
  return step;
};

// Static method to get active learning paths for a student
learningPathSchema.statics.getActivePathsForStudent = async function(studentId) {
  return this.find({
    student: studentId,
    status: { $in: ['active', 'paused'] }
  }).sort({ lastAccessedAt: -1 });
};

// Static method to get or create a learning path
learningPathSchema.statics.getOrCreatePath = async function(studentId, pathData) {
  // Check if a similar path already exists
  const existingPath = await this.findOne({
    student: studentId,
    title: pathData.title,
    status: { $in: ['active', 'paused'] }
  });
  
  if (existingPath) {
    existingPath.lastAccessedAt = new Date();
    await existingPath.save();
    return { path: existingPath, isNew: false };
  }
  
  // Create new path
  const newPath = await this.create({
    student: studentId,
    ...pathData
  });
  
  return { path: newPath, isNew: true };
};

module.exports = mongoose.model('LearningPath', learningPathSchema);
