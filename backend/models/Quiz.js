const mongoose = require('mongoose');

const quizSchema = new mongoose.Schema({
  course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
  title: { type: String, required: true },
  description: String,
  questions: [{
    question: { type: String, required: true },
    options: [{ type: String, required: true }],
    correctAnswer: { type: Number, required: true }, // Index of correct option
    marks: { type: Number, default: 1 }
  }],
  duration: { type: Number, default: 30 }, // minutes
  totalMarks: Number,
  passingMarks: Number,
  attempts: [{
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    answers: [Number],
    score: Number,
    passed: Boolean,
    attemptedAt: { type: Date, default: Date.now }
  }],
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

quizSchema.pre('save', function(next) {
  if (this.questions && this.questions.length > 0) {
    this.totalMarks = this.questions.reduce((sum, q) => sum + (q.marks || 1), 0);
    if (!this.passingMarks) {
      this.passingMarks = Math.ceil(this.totalMarks * 0.4); // 40% passing
    }
  }
  next();
});

module.exports = mongoose.model('Quiz', quizSchema);
