const mongoose = require('mongoose');

const syllabusNodeSchema = new mongoose.Schema({
  title: { type: String, required: true },
  course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course' },
  parent: { type: mongoose.Schema.Types.ObjectId, ref: 'SyllabusNode' },
  resources: [{ type: String }],
  approved: { type: Boolean, default: false }
}, { timestamps: true });

module.exports = mongoose.model('SyllabusNode', syllabusNodeSchema);
