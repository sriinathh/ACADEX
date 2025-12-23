const mongoose = require('mongoose');

const certificateSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course' },
  quiz: { type: mongoose.Schema.Types.ObjectId, ref: 'Quiz' },
  assignment: { type: mongoose.Schema.Types.ObjectId, ref: 'Assignment' },
  event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event' },
  // Issuer info
  issuedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  facultyName: { type: String },
  facultyDesignation: { type: String },
  institution: { type: String, default: 'ACADEX Learning Platform' },
  // Certificate details
  certificateType: { 
    type: String, 
    enum: ['course_completion', 'quiz_pass', 'assignment_excellence', 'event_participation', 'achievement', 'merit', 'participation'],
    default: 'course_completion'
  },
  title: { type: String, required: true },
  description: { type: String },
  // Performance data
  score: { type: Number },
  percentage: { type: Number },
  grade: { type: String },
  rank: { type: Number },
  totalParticipants: { type: Number },
  // Certificate metadata
  certificateNumber: { type: String, unique: true },
  qrCode: { type: String },
  qrCodeUrl: { type: String },
  verificationUrl: { type: String },
  // Files
  pdfUrl: { type: String },
  templateUsed: { type: String, default: 'default' },
  // Dates
  issuedDate: { type: Date, default: Date.now },
  validUntil: { type: Date },
  completionDate: { type: Date },
  // Verification
  isVerified: { type: Boolean, default: true },
  verificationCount: { type: Number, default: 0 },
  lastVerifiedAt: { type: Date },
  // Status
  status: { type: String, enum: ['draft', 'issued', 'revoked'], default: 'issued' },
  revokedAt: { type: Date },
  revokedReason: { type: String }
}, { timestamps: true });

// Generate unique certificate number
certificateSchema.pre('save', async function(next) {
  if (!this.certificateNumber) {
    const year = new Date().getFullYear();
    const typePrefix = {
      'course_completion': 'CC',
      'quiz_pass': 'QP',
      'assignment_excellence': 'AE',
      'event_participation': 'EP',
      'achievement': 'AC',
      'merit': 'MT',
      'participation': 'PT'
    }[this.certificateType] || 'CR';
    
    const count = await mongoose.model('Certificate').countDocuments();
    this.certificateNumber = `ACADEX-${typePrefix}-${year}-${String(count + 1).padStart(6, '0')}`;
  }
  
  // Generate verification URL
  if (!this.verificationUrl && this.certificateNumber) {
    const baseUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
    this.verificationUrl = `${baseUrl}/certificate/verify/${this.certificateNumber}`;
  }
  
  next();
});

// Method to record verification
certificateSchema.methods.recordVerification = async function() {
  this.verificationCount += 1;
  this.lastVerifiedAt = new Date();
  await this.save();
  return this;
};

// Method to revoke certificate
certificateSchema.methods.revoke = async function(reason) {
  this.status = 'revoked';
  this.revokedAt = new Date();
  this.revokedReason = reason;
  await this.save();
  return this;
};

// Static method to verify certificate
certificateSchema.statics.verifyCertificate = async function(certificateNumber) {
  const cert = await this.findOne({ certificateNumber })
    .populate('student', 'name email rollNo')
    .populate('course', 'title code')
    .populate('issuedBy', 'name');
  
  if (!cert) {
    return { valid: false, message: 'Certificate not found' };
  }
  
  if (cert.status === 'revoked') {
    return { 
      valid: false, 
      message: 'Certificate has been revoked',
      revokedAt: cert.revokedAt,
      revokedReason: cert.revokedReason 
    };
  }
  
  if (cert.validUntil && new Date() > new Date(cert.validUntil)) {
    return { valid: false, message: 'Certificate has expired' };
  }
  
  // Record verification
  await cert.recordVerification();
  
  return {
    valid: true,
    certificate: {
      certificateNumber: cert.certificateNumber,
      title: cert.title,
      studentName: cert.student?.name,
      courseName: cert.course?.title,
      issuedDate: cert.issuedDate,
      issuedBy: cert.issuedBy?.name || cert.facultyName,
      score: cert.score,
      grade: cert.grade,
      type: cert.certificateType
    }
  };
};

// Static method to get certificates for a student
certificateSchema.statics.getStudentCertificates = function(studentId) {
  return this.find({ student: studentId, status: 'issued' })
    .populate('course', 'title code')
    .populate('issuedBy', 'name')
    .sort({ issuedDate: -1 });
};

// Index for efficient queries
certificateSchema.index({ student: 1, certificateType: 1 });
certificateSchema.index({ certificateNumber: 1 });
certificateSchema.index({ issuedBy: 1 });

module.exports = mongoose.model('Certificate', certificateSchema);
