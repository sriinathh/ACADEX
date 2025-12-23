const mongoose = require('mongoose');

const roomSchema = new mongoose.Schema({
  roomCode: { type: String, required: true, unique: true },
  block: { type: String, required: true },
  floor: { type: String },
  rows: { type: Number, required: true, default: 6 },
  cols: { type: Number, required: true, default: 8 },
  capacity: { type: Number, required: true },
  facilities: [String],
  isActive: { type: Boolean, default: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

roomSchema.index({ roomCode: 1 });
roomSchema.index({ block: 1, floor: 1 });

module.exports = mongoose.model('Room', roomSchema);
