const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema({
  examId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Exam', 
    required: true,
    index: true 
  },
  studentId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true,
    index: true 
  },
  
  // Payment details
  amount: { 
    type: Number, 
    required: true 
  },
  currency: { 
    type: String, 
    default: 'INR' 
  },
  
  // Razorpay order details
  razorpayOrderId: { 
    type: String, 
    required: true,
    unique: true 
  },
  razorpayPaymentId: String,
  razorpaySignature: String,
  
  // Payment status
  status: {
    type: String,
    enum: ['PENDING', 'PAID', 'FAILED', 'REFUNDED'],
    default: 'PENDING',
    index: true
  },
  
  // Metadata
  paymentMethod: String, // card, netbanking, upi, etc.
  paymentEmail: String,
  paymentPhone: String,
  
  // Transaction details
  paidAt: Date,
  failedAt: Date,
  failureReason: String,
  refundedAt: Date,
  refundAmount: Number,
  
  // Audit fields
  attempts: { type: Number, default: 0 },
  notes: String
}, { timestamps: true });

// Compound index for quick lookups
paymentSchema.index({ studentId: 1, examId: 1 });
paymentSchema.index({ status: 1, examId: 1 });

// Method to mark payment as successful
paymentSchema.methods.markAsPaid = function(paymentId, signature, method) {
  this.status = 'PAID';
  this.razorpayPaymentId = paymentId;
  this.razorpaySignature = signature;
  this.paymentMethod = method;
  this.paidAt = new Date();
  return this.save();
};

// Method to mark payment as failed
paymentSchema.methods.markAsFailed = function(reason) {
  this.status = 'FAILED';
  this.failedAt = new Date();
  this.failureReason = reason;
  this.attempts += 1;
  return this.save();
};

// Static method to check if student has paid for exam
paymentSchema.statics.hasStudentPaid = async function(studentId, examId) {
  const payment = await this.findOne({ 
    studentId, 
    examId, 
    status: 'PAID' 
  });
  return !!payment;
};

// Static method to get payment status for student-exam
paymentSchema.statics.getPaymentStatus = async function(studentId, examId) {
  return await this.findOne({ studentId, examId })
    .sort({ createdAt: -1 })
    .populate('examId', 'title examDate examFeeAmount');
};

module.exports = mongoose.model('Payment', paymentSchema);
