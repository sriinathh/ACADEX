const mongoose = require('mongoose');
const crypto = require('crypto');

const hallTicketSchema = new mongoose.Schema({
  ticketId: { 
    type: String, 
    unique: true, 
    default: () => crypto.randomBytes(12).toString('hex') 
  },
  examId: { type: mongoose.Schema.Types.ObjectId, ref: 'Exam', required: true },
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  rollNo: { type: String, required: true },
  studentName: String,
  examTitle: String,
  examDate: Date,
  startTime: String,
  endTime: String,
  roomNumber: String,
  building: String,
  seatNumber: String,
  hallId: String, // Hall/Room ID
  benchNumber: Number, // Bench number
  qrData: String, // QR code data (encoded string)
  qrCodeUrl: String, // QR code image URL (base64)
  pdfUrl: String, // Generated PDF URL
  status: {
    type: String,
    enum: ['generated', 'downloaded', 'verified', 'cancelled'],
    default: 'generated'
  },
  generatedAt: { type: Date, default: Date.now },
  downloadedAt: Date,
  downloadCount: { type: Number, default: 0 },
  verifiedAt: Date,
  verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  examDetails: {
    subject: String,
    session: String,
    duration: String
  }
});

hallTicketSchema.index({ examId: 1, studentId: 1 }, { unique: true });
hallTicketSchema.index({ studentId: 1, examDate: -1 });

// Method to mark hall ticket as downloaded
hallTicketSchema.methods.markDownloaded = function() {
  this.downloadedAt = new Date();
  this.downloadCount += 1;
  if (this.status === 'generated') this.status = 'downloaded';
  return this.save();
};

// Method to mark hall ticket as verified
hallTicketSchema.methods.markVerified = function(verifiedBy) {
  this.verifiedAt = new Date();
  this.verifiedBy = verifiedBy;
  this.status = 'verified';
  return this.save();
};

module.exports = mongoose.model('HallTicket', hallTicketSchema);
