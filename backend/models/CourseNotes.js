const mongoose = require('mongoose');

const courseNotesSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: String,
  
  // Subject mapping
  subject: { type: String, required: true },
  subjectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject' },
  
  // Topic mapping
  unit: Number,
  unitName: String,
  topic: String,
  subtopics: [String],
  
  // Faculty info
  faculty: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  facultyName: String,
  
  // File data
  fileUrl: { type: String, required: true },
  fileName: String,
  fileType: { 
    type: String, 
    enum: ['pdf', 'ppt', 'pptx', 'doc', 'docx', 'txt'], 
    required: true 
  },
  fileSize: Number, // in bytes
  
  // Access control
  semester: String,
  branch: String,
  section: String,
  isPublic: { type: Boolean, default: true },
  
  // Version control
  version: { type: Number, default: 1 },
  previousVersions: [{
    version: Number,
    uploadDate: Date,
    fileUrl: String,
    fileName: String
  }],
  
  // Metadata
  tags: [String],
  keywords: [String],
  
  // Analytics
  downloadCount: { type: Number, default: 0 },
  viewCount: { type: Number, default: 0 },
  lastAccessed: Date,
  
  // Status
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

// Indexes
courseNotesSchema.index({ subject: 1, faculty: 1 });
courseNotesSchema.index({ subjectId: 1 });
courseNotesSchema.index({ branch: 1, semester: 1 });
courseNotesSchema.index({ topic: 1 });
courseNotesSchema.index({ unit: 1 });

// Methods
courseNotesSchema.methods.incrementDownload = function() {
  this.downloadCount += 1;
  this.lastAccessed = new Date();
  return this.save();
};

courseNotesSchema.methods.incrementView = function() {
  this.viewCount += 1;
  this.lastAccessed = new Date();
  return this.save();
};

courseNotesSchema.methods.createNewVersion = function(newFileUrl, newFileName) {
  // Save current version to history
  this.previousVersions.push({
    version: this.version,
    uploadDate: this.updatedAt || this.createdAt,
    fileUrl: this.fileUrl,
    fileName: this.fileName
  });
  
  // Update to new version
  this.version += 1;
  this.fileUrl = newFileUrl;
  this.fileName = newFileName;
  
  return this.save();
};

module.exports = mongoose.model('CourseNotes', courseNotesSchema);
