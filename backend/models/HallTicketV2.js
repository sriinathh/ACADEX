/**
 * Hall Ticket V2 Model
 * Production-ready schema for QR-based hall ticket verification
 * QR codes contain public URLs (not raw data) for Google Lens compatibility
 */
const mongoose = require('mongoose');
const crypto = require('crypto');

const hallTicketV2Schema = new mongoose.Schema({
  // Unique public ticket ID (used in QR code URL)
  ticketId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  
  // References
  studentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  examId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Exam',
    required: true
  },
  
  // Student Details (snapshot at generation time)
  studentDetails: {
    name: { type: String, required: true },
    rollNumber: { type: String, required: true },
    email: { type: String },
    department: { type: String },
    year: { type: String },
    semester: { type: String },
    profilePic: { type: String }
  },
  
  // Exam Details (snapshot at generation time)
  examDetails: {
    examName: { type: String, required: true },
    subject: { type: String },
    courseCode: { type: String },
    examDate: { type: Date, required: true },
    examTime: { type: String }, // e.g., "09:00 AM - 12:00 PM"
    startTime: { type: String },
    endTime: { type: String },
    duration: { type: Number }, // in minutes
    totalMarks: { type: Number }
  },
  
  // Venue Details
  venueDetails: {
    examCenter: { type: String, default: 'Main Campus' },
    building: { type: String },
    hallNumber: { type: String },
    roomNumber: { type: String },
    floor: { type: String },
    seatNumber: { type: String },
    benchNumber: { type: Number }
  },
  
  // QR Code
  qrCodeURL: {
    type: String // Base64 data URL of QR code image
  },
  verificationURL: {
    type: String // Public URL encoded in QR: /hallticket/verify/{ticketId}
  },
  
  // Status
  status: {
    type: String,
    enum: ['pending', 'active', 'downloaded', 'verified', 'expired', 'cancelled', 'invalid'],
    default: 'active'
  },
  
  // Payment
  paymentStatus: {
    type: String,
    enum: ['pending', 'paid', 'failed', 'waived', 'refunded'],
    default: 'pending'
  },
  paymentId: { type: String },
  paymentAmount: { type: Number },
  paidAt: { type: Date },
  
  // Timestamps
  generatedAt: { type: Date, default: Date.now },
  downloadedAt: { type: Date },
  downloadCount: { type: Number, default: 0 },
  lastVerifiedAt: { type: Date },
  verificationCount: { type: Number, default: 0 },
  expiresAt: { type: Date },
  
  // Audit
  generatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  lastVerifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  verificationHistory: [{
    verifiedAt: { type: Date, default: Date.now },
    verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    verifierRole: { type: String },
    ipAddress: { type: String },
    userAgent: { type: String }
  }],
  
  // Additional
  notes: { type: String },
  isActive: { type: Boolean, default: true }
}, { 
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for efficient queries
hallTicketV2Schema.index({ studentId: 1, examId: 1 }, { unique: true });
hallTicketV2Schema.index({ 'studentDetails.rollNumber': 1 });
hallTicketV2Schema.index({ 'examDetails.examDate': -1 });
hallTicketV2Schema.index({ status: 1, paymentStatus: 1 });
hallTicketV2Schema.index({ createdAt: -1 });

// Generate unique ticket ID
hallTicketV2Schema.statics.generateTicketId = function() {
  const timestamp = Date.now().toString(36);
  const randomPart = crypto.randomBytes(6).toString('hex');
  return `HT-${timestamp}-${randomPart}`.toUpperCase();
};

// Check if ticket is valid for verification
hallTicketV2Schema.methods.isValidForVerification = function() {
  if (!this.isActive) return { valid: false, reason: 'Ticket is inactive' };
  if (this.status === 'cancelled') return { valid: false, reason: 'Ticket has been cancelled' };
  if (this.status === 'expired') return { valid: false, reason: 'Ticket has expired' };
  if (this.status === 'invalid') return { valid: false, reason: 'Ticket is invalid' };
  if (this.paymentStatus === 'pending') return { valid: false, reason: 'Payment is pending' };
  if (this.paymentStatus === 'failed') return { valid: false, reason: 'Payment failed' };
  if (this.expiresAt && new Date() > this.expiresAt) return { valid: false, reason: 'Ticket has expired' };
  return { valid: true, reason: 'Valid ticket' };
};

// Mark as downloaded
hallTicketV2Schema.methods.markDownloaded = function() {
  this.downloadedAt = this.downloadedAt || new Date();
  this.downloadCount = (this.downloadCount || 0) + 1;
  if (this.status === 'active') this.status = 'downloaded';
  return this.save();
};

// Record verification
hallTicketV2Schema.methods.recordVerification = function(verifierInfo = {}) {
  this.lastVerifiedAt = new Date();
  this.verificationCount = (this.verificationCount || 0) + 1;
  this.verificationHistory = this.verificationHistory || [];
  this.verificationHistory.push({
    verifiedAt: new Date(),
    verifiedBy: verifierInfo.userId,
    verifierRole: verifierInfo.role,
    ipAddress: verifierInfo.ipAddress,
    userAgent: verifierInfo.userAgent
  });
  if (this.status === 'active' || this.status === 'downloaded') {
    this.status = 'verified';
  }
  return this.save();
};

// Virtual for formatted exam date
hallTicketV2Schema.virtual('formattedExamDate').get(function() {
  if (!this.examDetails?.examDate) return 'TBA';
  return new Date(this.examDetails.examDate).toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });
});

// Virtual for exam status
hallTicketV2Schema.virtual('examStatus').get(function() {
  if (!this.examDetails?.examDate) return 'scheduled';
  const examDate = new Date(this.examDetails.examDate);
  const now = new Date();
  const examDateOnly = new Date(examDate.getFullYear(), examDate.getMonth(), examDate.getDate());
  const nowDateOnly = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  
  if (examDateOnly > nowDateOnly) return 'upcoming';
  if (examDateOnly.getTime() === nowDateOnly.getTime()) return 'today';
  return 'completed';
});

module.exports = mongoose.model('HallTicketV2', hallTicketV2Schema);
