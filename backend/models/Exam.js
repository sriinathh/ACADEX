const mongoose = require('mongoose');

const examSchema = new mongoose.Schema({
  title: { type: String, required: true },
  // general metadata
  course: { type: String },
  courseCode: { type: String },
  courseName: { type: String },
  semester: { type: String },
  department: { type: String },

  // timing
  examDate: { type: Date },
  date: { type: String }, // legacy string date (YYYY-MM-DD)
  startTime: { type: String },
  endTime: { type: String },
  time: { type: String }, // legacy time
  duration: { type: Number }, // duration in minutes

  // rooms / seating
  rooms: [{
    roomNumber: String,
    building: String,
    capacity: Number,
    floor: String
  }],

  totalMarks: { type: Number },
  totalStudents: { type: Number },
  seatingGenerated: { type: Boolean, default: false },
  hallTicketsGenerated: { type: Boolean, default: false },

  // Exam finalization and payment
  isFinalized: { type: Boolean, default: false },
  finalizedAt: Date,
  finalizedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  examFeeAmount: { type: Number, default: 0 },
  paymentDeadline: Date,
  paymentRequired: { type: Boolean, default: true },

  // admin/audit
  section: { type: String },
  faculty: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

examSchema.index({ examDate: -1 });
examSchema.index({ department: 1, semester: 1 });

module.exports = mongoose.model('Exam', examSchema);
