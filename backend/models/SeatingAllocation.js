const mongoose = require('mongoose');

const seatingAllocationSchema = new mongoose.Schema({
  examId: { type: mongoose.Schema.Types.ObjectId, ref: 'Exam', required: true },
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  rollNo: { type: String, required: true },
  studentName: String,
  hallId: String, // Hall identifier (e.g., 'Hall-A', 'Hall-B')
  roomNumber: String,
  building: String,
  floor: String,
  benchNumber: Number, // Bench number as Number
  seatNumber: Number, // Seat number as Number
  row: Number,
  column: Number,
  paymentStatus: {
    type: String,
    enum: ['PAID', 'PENDING', 'FAILED'],
    default: 'PENDING'
  },
  paymentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Payment' },
  allocatedAt: { type: Date, default: Date.now },
  createdAt: { type: Date, default: Date.now }
});

seatingAllocationSchema.index({ examId: 1, studentId: 1 }, { unique: true });
seatingAllocationSchema.index({ examId: 1, roomNumber: 1 });

module.exports = mongoose.model('SeatingAllocation', seatingAllocationSchema);
