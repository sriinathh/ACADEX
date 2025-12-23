const Quiz = require('../models/Quiz');
const Certificate = require('../models/Certificate');
const Course = require('../models/Course');
const QRCode = require('qrcode');

// Get all quizzes for a course
exports.getCourseQuizzes = async (req, res) => {
  try {
    const { courseId } = req.params;
    const quizzes = await Quiz.find({ course: courseId, isActive: true })
      .select('-questions.correctAnswer') // Don't send correct answers
      .populate('course', 'name code');
    
    res.json(quizzes);
  } catch (err) {
    res.status(500).json({ message: "Error fetching quizzes", error: err.message });
  }
};

// Get quiz details
exports.getQuiz = async (req, res) => {
  try {
    const { quizId } = req.params;
    const quiz = await Quiz.findById(quizId)
      .select('-questions.correctAnswer')
      .populate('course', 'name code');
    
    if (!quiz) {
      return res.status(404).json({ message: "Quiz not found" });
    }

    // Check if student has already attempted
    const attempt = quiz.attempts.find(a => a.student.toString() === req.user.id);
    
    res.json({
      ...quiz.toObject(),
      hasAttempted: !!attempt,
      lastScore: attempt?.score,
      lastPassed: attempt?.passed
    });
  } catch (err) {
    res.status(500).json({ message: "Error fetching quiz", error: err.message });
  }
};

// Submit quiz attempt
exports.submitQuiz = async (req, res) => {
  try {
    const { quizId } = req.params;
    const { answers } = req.body; // Array of selected option indices

    const quiz = await Quiz.findById(quizId);
    if (!quiz) {
      return res.status(404).json({ message: "Quiz not found" });
    }

    // Calculate score
    let score = 0;
    quiz.questions.forEach((q, index) => {
      if (answers[index] === q.correctAnswer) {
        score += q.marks || 1;
      }
    });

    const passed = score >= quiz.passingMarks;

    // Save attempt
    quiz.attempts.push({
      student: req.user.id,
      answers,
      score,
      passed
    });

    await quiz.save();

    // Generate certificate if passed
    let certificate = null;
    if (passed) {
      const qrData = `https://acadex.edu/verify/${quiz._id}/${req.user.id}`;
      const qrCode = await QRCode.toDataURL(qrData);

      certificate = new Certificate({
        student: req.user.id,
        course: quiz.course,
        quiz: quiz._id,
        certificateType: 'quiz_pass',
        title: `Certificate of Achievement - ${quiz.title}`,
        description: `Successfully completed the quiz with ${score}/${quiz.totalMarks} marks`,
        score,
        grade: score >= quiz.totalMarks * 0.9 ? 'A+' : score >= quiz.totalMarks * 0.75 ? 'A' : 'B',
        qrCode
      });

      await certificate.save();
    }

    res.json({
      score,
      totalMarks: quiz.totalMarks,
      passed,
      percentage: Math.round((score / quiz.totalMarks) * 100),
      certificate: certificate ? {
        id: certificate._id,
        certificateNumber: certificate.certificateNumber,
        title: certificate.title
      } : null
    });
  } catch (err) {
    res.status(500).json({ message: "Error submitting quiz", error: err.message });
  }
};

// Get student certificates
exports.getMyCertificates = async (req, res) => {
  try {
    const certificates = await Certificate.find({ student: req.user.id })
      .populate('course', 'name code')
      .populate('quiz', 'title')
      .sort({ issuedDate: -1 });

    res.json(certificates);
  } catch (err) {
    res.status(500).json({ message: "Error fetching certificates", error: err.message });
  }
};

// Download certificate
exports.downloadCertificate = async (req, res) => {
  try {
    const { certificateId } = req.params;
    const certificate = await Certificate.findById(certificateId)
      .populate('student', 'name rollNo')
      .populate('course', 'name code');

    if (!certificate) {
      return res.status(404).json({ message: "Certificate not found" });
    }

    if (certificate.student._id.toString() !== req.user.id) {
      return res.status(403).json({ message: "Access denied" });
    }

    // In production, generate actual PDF here
    // For now, return certificate data
    res.json({
      certificateNumber: certificate.certificateNumber,
      studentName: certificate.student.name,
      rollNo: certificate.student.rollNo,
      courseName: certificate.course?.name,
      title: certificate.title,
      issuedDate: certificate.issuedDate,
      qrCode: certificate.qrCode,
      grade: certificate.grade,
      score: certificate.score
    });
  } catch (err) {
    res.status(500).json({ message: "Error downloading certificate", error: err.message });
  }
};

module.exports = exports;
