const mongoose = require('mongoose');

const LiveClassSchema = new mongoose.Schema({
  title: { type: String, required: true },
  subject: { type: String, required: true },
  subjectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Course' },
  courseCode: { type: String },
  faculty: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  facultyName: { type: String },
  scheduledDate: { type: Date, required: true },
  startTime: { type: String, required: true },
  endTime: { type: String },
  time: { type: String }, // Legacy field - keeping for compatibility
  duration: { type: Number, default: 60 }, // in minutes
  platform: { type: String, enum: ['google-meet', 'zoom', 'other'], default: 'google-meet' },
  meetLink: { type: String }, // Legacy field
  meetingLink: { type: String },
  meetingId: { type: String },
  password: { type: String },
  description: { type: String },
  topics: [{ type: String }],
  semester: { type: String },
  branch: { type: String },
  section: { type: String },
  status: { 
    type: String, 
    enum: ['scheduled', 'live', 'completed', 'cancelled'], 
    default: 'scheduled' 
  },
  actualStartTime: { type: Date },
  actualEndTime: { type: Date },
  attendees: [{
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    studentName: { type: String },
    joinTime: { type: Date },
    leaveTime: { type: Date },
    duration: { type: Number } // in minutes
  }],
  summary: { type: String },
  keyPoints: [{ type: String }],
  topicsCovered: [{ type: String }],
  recordingUrl: { type: String },
  materials: [{
    name: { type: String },
    url: { type: String },
    type: { type: String }
  }],
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

// Update timestamp on save
LiveClassSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Method to mark class as completed
LiveClassSchema.methods.markAsCompleted = function(summary, keyPoints, topicsCovered) {
  this.status = 'completed';
  this.actualEndTime = new Date();
  if (summary) this.summary = summary;
  if (keyPoints) this.keyPoints = keyPoints;
  if (topicsCovered) this.topicsCovered = topicsCovered;
  return this.save();
};

module.exports = mongoose.model('LiveClass', LiveClassSchema);
