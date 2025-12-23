const LiveClass = require('../models/LiveClass');
const Syllabus = require('../models/Syllabus');
const CourseNotes = require('../models/CourseNotes');
const User = require('../models/User');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadPath = path.join(__dirname, '../uploads');
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    const uniqueName = `${Date.now()}-${file.originalname}`;
    cb(null, uniqueName);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB
  fileFilter: (req, file, cb) => {
    const allowed = /pdf|ppt|pptx|doc|docx|txt/;
    const ext = path.extname(file.originalname).toLowerCase().slice(1);
    if (allowed.test(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only PDF, PPT, PPTX, DOC, DOCX, TXT allowed.'));
    }
  }
});

/**
 * CREATE LIVE CLASS
 * POST /api/smart-learning/live-class/create
 */
exports.createLiveClass = async (req, res) => {
  try {
    const {
      title,
      subject,
      subjectId,
      scheduledDate,
      startTime,
      endTime,
      duration,
      platform,
      description,
      topics,
      semester,
      branch,
      section
    } = req.body;

    // Generate meeting link based on platform
    let meetingLink, meetingId, password;
    
    if (platform === 'google-meet') {
      // Placeholder - implement Google Meet API integration
      meetingLink = `https://meet.google.com/${generateRandomString(12)}`;
      meetingId = generateRandomString(12);
    } else if (platform === 'zoom') {
      // Placeholder - implement Zoom API integration
      meetingLink = `https://zoom.us/j/${Math.floor(Math.random() * 1000000000)}`;
      meetingId = String(Math.floor(Math.random() * 1000000000));
      password = generateRandomString(6);
    } else {
      // Generic meeting link
      meetingLink = req.body.meetingLink || 'To be provided';
    }

    const liveClass = new LiveClass({
      title,
      subject,
      subjectId,
      faculty: req.user.id,
      facultyName: req.user.name,
      scheduledDate,
      startTime,
      endTime,
      duration: duration || 60,
      platform,
      meetingLink,
      meetingId,
      password,
      description,
      topics: topics || [],
      semester,
      branch,
      section,
      status: 'scheduled'
    });

    await liveClass.save();

    // Emit Socket.IO event to students
    try {
      const io = req.app.get('io');
      if (io) {
        io.emit('live-class-created', {
          message: `New live class scheduled: ${title}`,
          liveClass: {
            id: liveClass._id,
            title,
            subject,
            scheduledDate,
            startTime,
            faculty: req.user.name
          }
        });
      }
    } catch (ioErr) {
      console.warn('Socket.IO emit failed:', ioErr.message);
    }

    return res.json({
      success: true,
      message: 'Live class created successfully',
      liveClass
    });
  } catch (err) {
    console.error('createLiveClass error:', err);
    return res.status(500).json({
      success: false,
      error: err.message
    });
  }
};

function generateRandomString(length) {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

/**
 * GET ALL LIVE CLASSES FOR FACULTY
 * GET /api/smart-learning/live-class/my-classes
 */
exports.getMyLiveClasses = async (req, res) => {
  try {
    const { status, upcoming } = req.query;
    
    const filter = { faculty: req.user.id };
    if (status) filter.status = status;
    if (upcoming === 'true') {
      filter.scheduledDate = { $gte: new Date() };
    }

    const classes = await LiveClass.find(filter)
      .sort({ scheduledDate: -1, startTime: -1 })
      .populate('subjectId', 'name code')
      .lean();

    return res.json({
      success: true,
      count: classes.length,
      classes
    });
  } catch (err) {
    console.error('getMyLiveClasses error:', err);
    return res.status(500).json({
      success: false,
      error: err.message
    });
  }
};

/**
 * GET LIVE CLASSES FOR STUDENT
 * GET /api/smart-learning/live-class/student
 */
exports.getStudentLiveClasses = async (req, res) => {
  try {
    const { upcoming, status } = req.query;
    const studentUser = req.user;

    // Build filter based on student's semester/branch/section
    const filter = {};
    if (studentUser.semester) filter.semester = studentUser.semester;
    if (studentUser.branch) filter.branch = studentUser.branch;
    if (studentUser.section) filter.section = studentUser.section;
    
    if (status) filter.status = status;
    if (upcoming === 'true') {
      filter.scheduledDate = { $gte: new Date() };
      filter.status = { $in: ['scheduled', 'live'] };
    }

    const classes = await LiveClass.find(filter)
      .sort({ scheduledDate: -1, startTime: -1 })
      .populate('faculty', 'name email')
      .populate('subjectId', 'name code')
      .lean();

    return res.json({
      success: true,
      count: classes.length,
      classes
    });
  } catch (err) {
    console.error('getStudentLiveClasses error:', err);
    return res.status(500).json({
      success: false,
      error: err.message
    });
  }
};

/**
 * DELETE LIVE CLASS
 * DELETE /api/smart-learning/live-class/:classId
 */
exports.deleteLiveClass = async (req, res) => {
  try {
    const { classId } = req.params;

    const liveClass = await LiveClass.findById(classId);
    if (!liveClass) {
      return res.status(404).json({
        success: false,
        message: 'Class not found'
      });
    }

    // Verify ownership
    if (String(liveClass.faculty) !== String(req.user.id)) {
      return res.status(403).json({
        success: false,
        message: 'Unauthorized'
      });
    }

    await LiveClass.findByIdAndDelete(classId);

    // Emit Socket.IO event
    try {
      const io = req.app.get('io');
      if (io) {
        io.emit('live-class-deleted', {
          message: `Live class cancelled: ${liveClass.title}`,
          classId
        });
      }
    } catch (ioErr) {
      console.warn('Socket.IO emit failed:', ioErr.message);
    }

    return res.json({
      success: true,
      message: 'Class deleted successfully'
    });
  } catch (err) {
    console.error('deleteLiveClass error:', err);
    return res.status(500).json({
      success: false,
      error: err.message
    });
  }
};

/**
 * UPDATE LIVE CLASS STATUS
 * PUT /api/smart-learning/live-class/:classId/status
 */
exports.updateClassStatus = async (req, res) => {
  try {
    const { classId } = req.params;
    const { status } = req.body; // 'scheduled', 'live', 'completed', 'cancelled'

    const liveClass = await LiveClass.findById(classId);
    if (!liveClass) {
      return res.status(404).json({
        success: false,
        message: 'Class not found'
      });
    }

    // Verify ownership
    if (String(liveClass.faculty) !== String(req.user.id)) {
      return res.status(403).json({
        success: false,
        message: 'Unauthorized'
      });
    }

    liveClass.status = status;
    if (status === 'live') {
      liveClass.actualStartTime = new Date();
    } else if (status === 'completed') {
      liveClass.actualEndTime = new Date();
    }

    await liveClass.save();

    return res.json({
      success: true,
      message: 'Status updated successfully',
      liveClass
    });
  } catch (err) {
    console.error('updateClassStatus error:', err);
    return res.status(500).json({
      success: false,
      error: err.message
    });
  }
};

/**
 * UPLOAD SYLLABUS
 * POST /api/smart-learning/syllabus/upload
 */
exports.uploadSyllabus = async (req, res) => {
  try {
    const file = req.file;
    if (!file) {
      return res.status(400).json({
        success: false,
        message: 'No file uploaded'
      });
    }

    const {
      subject,
      subjectCode,
      subjectId,
      semester,
      branch,
      academicYear
    } = req.body;

    // Read file content for text extraction
    let rawText = '';
    const fileExt = path.extname(file.originalname).toLowerCase();
    
    if (fileExt === '.pdf') {
      try {
        const pdfParse = require('pdf-parse');
        const dataBuffer = fs.readFileSync(file.path);
        const pdfData = await pdfParse(dataBuffer);
        rawText = pdfData.text;
      } catch (pdfError) {
        console.error('PDF parsing error:', pdfError);
        rawText = 'PDF content extraction in progress...';
      }
    } else {
      rawText = 'File content extraction pending...';
    }

    // Check if syllabus already exists
    let syllabus = await Syllabus.findOne({
      subject,
      faculty: req.user.id,
      isActive: true
    });

    if (syllabus) {
      // Create new version
      syllabus.previousVersions.push({
        version: syllabus.version,
        uploadDate: syllabus.uploadDate,
        pdfUrl: syllabus.pdfUrl
      });
      syllabus.version += 1;
      syllabus.pdfUrl = `/uploads/${file.filename}`;
      syllabus.fileName = file.originalname;
      syllabus.fileSize = file.size;
      syllabus.rawText = rawText;
      syllabus.uploadDate = new Date();
      syllabus.aiProcessed = false;
    } else {
      // Create new syllabus
      syllabus = new Syllabus({
        subject,
        subjectCode,
        subjectId,
        faculty: req.user.id,
        semester,
        branch,
        academicYear,
        pdfUrl: `/uploads/${file.filename}`,
        fileName: file.originalname,
        fileSize: file.size,
        rawText
      });
    }

    await syllabus.save();

    // Trigger AI processing (async)
    processAI(syllabus._id).catch(console.error);

    return res.json({
      success: true,
      message: 'Syllabus uploaded successfully',
      syllabus
    });
  } catch (err) {
    console.error('uploadSyllabus error:', err);
    return res.status(500).json({
      success: false,
      error: err.message
    });
  }
};

/**
 * GET ALL SYLLABI FOR FACULTY
 * GET /api/smart-learning/syllabus/my-syllabi
 */
exports.getMySyllabi = async (req, res) => {
  try {
    const { subject, semester } = req.query;
    
    const filter = { faculty: req.user.id, isActive: true };
    if (subject) filter.subject = subject;
    if (semester) filter.semester = semester;

    const syllabi = await Syllabus.find(filter)
      .sort({ uploadDate: -1 })
      .populate('subjectId', 'name code')
      .lean();

    return res.json({
      success: true,
      count: syllabi.length,
      syllabi
    });
  } catch (err) {
    console.error('getMySyllabi error:', err);
    return res.status(500).json({
      success: false,
      error: err.message
    });
  }
};

/**
 * AI PROCESS SYLLABUS
 * - Parse topics and units
 * - Generate mind map data
 * - Identify exam focus areas
 */
async function processAI(syllabusId) {
  try {
    const syllabus = await Syllabus.findById(syllabusId);
    if (!syllabus || !syllabus.rawText) return;

    // Simple topic extraction (use GPT-4 for production)
    const topics = extractTopicsFromText(syllabus.rawText);
    
    syllabus.topics = topics;
    syllabus.totalTopics = topics.length;
    syllabus.aiProcessed = true;
    
    // Generate mind map structure
    syllabus.mindMapData = generateMindMap(topics);
    
    await syllabus.save();
    console.log(`AI processing completed for syllabus ${syllabusId}`);
  } catch (err) {
    console.error('AI processing error:', err);
  }
}

function extractTopicsFromText(text) {
  // Basic regex-based extraction
  // In production, use GPT-4 API for better results
  const lines = text.split('\n');
  const topics = [];
  let currentUnit = 0;
  
  lines.forEach(line => {
    line = line.trim();
    
    // Detect units
    if (/unit\s+(\d+)/i.test(line)) {
      const match = line.match(/unit\s+(\d+)/i);
      if (match) {
        currentUnit = parseInt(match[1]);
      }
    }
    
    // Detect topics (lines that look like topics)
    if (line.length > 10 && line.length < 150 && !line.includes(':') && !/^\d+$/.test(line)) {
      // Skip very common words or page numbers
      if (!/(page|chapter|introduction|conclusion)/i.test(line)) {
        topics.push({
          unit: currentUnit || 1,
          topic: line,
          subtopics: [],
          coverageStatus: 'pending',
          priority: 'medium',
          examWeight: 5
        });
      }
    }
  });
  
  return topics.slice(0, 50); // Limit to 50 topics
}

function generateMindMap(topics) {
  // Group by units
  const units = {};
  topics.forEach(topic => {
    const unitNum = topic.unit || 1;
    if (!units[unitNum]) {
      units[unitNum] = {
        unit: unitNum,
        name: `Unit ${unitNum}`,
        topics: []
      };
    }
    units[unitNum].topics.push({
      name: topic.topic,
      subtopics: topic.subtopics,
      covered: topic.coverageStatus === 'covered'
    });
  });
  
  return {
    title: 'Course Mind Map',
    units: Object.values(units)
  };
}

/**
 * UPLOAD COURSE NOTES
 * POST /api/smart-learning/notes/upload
 */
exports.uploadNotes = async (req, res) => {
  try {
    const file = req.file;
    if (!file) {
      return res.status(400).json({
        success: false,
        message: 'No file uploaded'
      });
    }

    const {
      title,
      description,
      subject,
      subjectId,
      unit,
      unitName,
      topic,
      semester,
      branch,
      section,
      tags
    } = req.body;

    const fileType = path.extname(file.originalname).toLowerCase().slice(1);

    const notes = new CourseNotes({
      title,
      description,
      subject,
      subjectId,
      unit: unit ? parseInt(unit) : undefined,
      unitName,
      topic,
      faculty: req.user.id,
      facultyName: req.user.name,
      fileUrl: `/uploads/${file.filename}`,
      fileName: file.originalname,
      fileType,
      fileSize: file.size,
      semester,
      branch,
      section,
      tags: tags ? (Array.isArray(tags) ? tags : tags.split(',').map(t => t.trim())) : []
    });

    await notes.save();

    return res.json({
      success: true,
      message: 'Notes uploaded successfully',
      notes
    });
  } catch (err) {
    console.error('uploadNotes error:', err);
    return res.status(500).json({
      success: false,
      error: err.message
    });
  }
};

/**
 * GET ALL NOTES FOR FACULTY
 * GET /api/smart-learning/notes/my-notes
 */
exports.getMyNotes = async (req, res) => {
  try {
    const { subject, unit, semester } = req.query;
    
    const filter = { faculty: req.user.id };
    if (subject) filter.subject = subject;
    if (unit) filter.unit = parseInt(unit);
    if (semester) filter.semester = semester;

    const notes = await CourseNotes.find(filter)
      .sort({ uploadDate: -1 })
      .populate('subjectId', 'name code')
      .lean();

    return res.json({
      success: true,
      count: notes.length,
      notes
    });
  } catch (err) {
    console.error('getMyNotes error:', err);
    return res.status(500).json({
      success: false,
      error: err.message
    });
  }
};

/**
 * GET SYLLABUS COVERAGE
 * GET /api/smart-learning/syllabus/coverage/:syllabusId
 */
exports.getSyllabusCoverage = async (req, res) => {
  try {
    const syllabus = await Syllabus.findById(req.params.syllabusId);
    
    if (!syllabus) {
      return res.status(404).json({
        success: false,
        message: 'Syllabus not found'
      });
    }

    const coverage = {
      totalTopics: syllabus.totalTopics,
      coveredTopics: syllabus.coveredTopics,
      coveragePercentage: syllabus.coveragePercentage,
      topics: syllabus.topics.map(t => ({
        id: t._id,
        unit: t.unit,
        topic: t.topic,
        status: t.coverageStatus,
        coveredDate: t.coveredDate,
        priority: t.priority
      })),
      mindMapData: syllabus.mindMapData
    };

    return res.json({
      success: true,
      coverage,
      syllabus: {
        subject: syllabus.subject,
        semester: syllabus.semester,
        branch: syllabus.branch
      }
    });
  } catch (err) {
    console.error('getSyllabusCoverage error:', err);
    return res.status(500).json({
      success: false,
      error: err.message
    });
  }
};

/**
 * UPDATE TOPIC COVERAGE
 * PUT /api/smart-learning/syllabus/coverage/:syllabusId/:topicId
 */
exports.updateTopicCoverage = async (req, res) => {
  try {
    const { syllabusId, topicId } = req.params;
    const { status } = req.body; // 'pending', 'in-progress', 'covered'

    const syllabus = await Syllabus.findById(syllabusId);
    if (!syllabus) {
      return res.status(404).json({
        success: false,
        message: 'Syllabus not found'
      });
    }

    const topic = syllabus.topics.id(topicId);
    if (!topic) {
      return res.status(404).json({
        success: false,
        message: 'Topic not found'
      });
    }

    topic.coverageStatus = status;
    if (status === 'covered') {
      topic.coveredDate = new Date();
    }

    await syllabus.updateCoverageStats();

    return res.json({
      success: true,
      message: 'Topic coverage updated',
      coveragePercentage: syllabus.coveragePercentage
    });
  } catch (err) {
    console.error('updateTopicCoverage error:', err);
    return res.status(500).json({
      success: false,
      error: err.message
    });
  }
};

/**
 * GENERATE LIVE CLASS SUMMARY (AI)
 * POST /api/smart-learning/live-class/:classId/summary
 */
exports.generateClassSummary = async (req, res) => {
  try {
    const { classId } = req.params;
    const { manualSummary, keyPoints, topicsCovered } = req.body;

    const liveClass = await LiveClass.findById(classId);
    if (!liveClass) {
      return res.status(404).json({
        success: false,
        message: 'Class not found'
      });
    }

    // Use manual input or AI generation
    const summary = manualSummary || generateAISummary(liveClass);
    
    liveClass.summary = summary;
    liveClass.keyPoints = keyPoints || [];
    liveClass.topicsCovered = topicsCovered || liveClass.topics || [];
    liveClass.status = 'completed';
    liveClass.actualEndTime = liveClass.actualEndTime || new Date();

    await liveClass.save();

    // Update syllabus coverage for topics covered
    if (liveClass.topicsCovered && liveClass.topicsCovered.length > 0 && liveClass.subjectId) {
      await updateSyllabusCoverageForTopics(
        liveClass.subjectId,
        liveClass.topicsCovered
      );
    }

    return res.json({
      success: true,
      message: 'Class summary generated',
      summary,
      keyPoints: liveClass.keyPoints,
      topicsCovered: liveClass.topicsCovered
    });
  } catch (err) {
    console.error('generateClassSummary error:', err);
    return res.status(500).json({
      success: false,
      error: err.message
    });
  }
};

function generateAISummary(liveClass) {
  // Use GPT-4 API in production
  return `Summary of ${liveClass.title} conducted on ${new Date(liveClass.scheduledDate).toDateString()}. Topics covered: ${liveClass.topics.join(', ')}.`;
}

async function updateSyllabusCoverageForTopics(subjectId, topicsArray) {
  try {
    const syllabus = await Syllabus.findOne({ subjectId, isActive: true });
    if (!syllabus) return;

    topicsArray.forEach(topicName => {
      const topic = syllabus.topics.find(t => 
        t.topic.toLowerCase().includes(topicName.toLowerCase())
      );
      if (topic && topic.coverageStatus !== 'covered') {
        topic.coverageStatus = 'covered';
        topic.coveredDate = new Date();
      }
    });

    await syllabus.updateCoverageStats();
  } catch (err) {
    console.error('updateSyllabusCoverageForTopics error:', err);
  }
}

/**
 * GET ATTENDANCE ANALYTICS
 * GET /api/smart-learning/analytics/attendance
 */
exports.getAttendanceAnalytics = async (req, res) => {
  try {
    const { subjectId, startDate, endDate } = req.query;

    const filter = {
      faculty: req.user.id,
      status: 'completed'
    };

    if (subjectId) filter.subjectId = subjectId;
    if (startDate) filter.scheduledDate = { $gte: new Date(startDate) };
    if (endDate) filter.scheduledDate = { ...(filter.scheduledDate || {}), $lte: new Date(endDate) };

    const classes = await LiveClass.find(filter).lean();

    // Calculate analytics
    const analytics = {
      totalClasses: classes.length,
      totalStudentsReached: 0,
      averageAttendance: 0,
      attendanceByClass: [],
      studentEngagement: []
    };

    if (classes.length === 0) {
      return res.json({
        success: true,
        analytics
      });
    }

    const studentAttendanceMap = new Map();

    classes.forEach(cls => {
      const classAttendance = {
        classId: cls._id,
        title: cls.title,
        date: cls.scheduledDate,
        totalAttendees: cls.attendees ? cls.attendees.length : 0,
        averageDuration: 0
      };

      let totalDuration = 0;
      if (cls.attendees && cls.attendees.length > 0) {
        cls.attendees.forEach(att => {
          totalDuration += att.duration || 0;
          
          // Track per-student attendance
          const studentId = String(att.studentId);
          if (!studentAttendanceMap.has(studentId)) {
            studentAttendanceMap.set(studentId, {
              classesAttended: 0,
              totalDuration: 0
            });
          }
          const studentData = studentAttendanceMap.get(studentId);
          studentData.classesAttended += 1;
          studentData.totalDuration += att.duration || 0;
        });

        classAttendance.averageDuration = Math.round(totalDuration / cls.attendees.length);
      }

      analytics.attendanceByClass.push(classAttendance);
      analytics.totalStudentsReached += classAttendance.totalAttendees;
    });

    analytics.averageAttendance = Math.round(analytics.totalStudentsReached / classes.length);

    // Convert student map to array
    analytics.studentEngagement = Array.from(studentAttendanceMap.entries()).map(([studentId, data]) => ({
      studentId,
      classesAttended: data.classesAttended,
      attendanceRate: Math.round((data.classesAttended / classes.length) * 100),
      averageDuration: Math.round(data.totalDuration / data.classesAttended)
    })).sort((a, b) => b.attendanceRate - a.attendanceRate);

    return res.json({
      success: true,
      analytics
    });
  } catch (err) {
    console.error('getAttendanceAnalytics error:', err);
    return res.status(500).json({
      success: false,
      error: err.message
    });
  }
};

/**
 * GET SMART LEARNING DASHBOARD STATS
 * GET /api/smart-learning/dashboard/stats
 */
exports.getDashboardStats = async (req, res) => {
  try {
    const facultyId = req.user.id;

    // Get live classes stats
    const totalClasses = await LiveClass.countDocuments({ faculty: facultyId });
    const upcomingClasses = await LiveClass.countDocuments({
      faculty: facultyId,
      scheduledDate: { $gte: new Date() },
      status: { $in: ['scheduled', 'live'] }
    });

    // Get syllabus coverage
    const syllabi = await Syllabus.find({ faculty: facultyId, isActive: true });
    const avgCoverage = syllabi.length > 0
      ? Math.round(syllabi.reduce((sum, s) => sum + s.coveragePercentage, 0) / syllabi.length)
      : 0;

    // Get notes count
    const notesCount = await CourseNotes.countDocuments({ faculty: facultyId });

    // Calculate average attendance
    const completedClasses = await LiveClass.find({
      faculty: facultyId,
      status: 'completed'
    }).lean();

    let avgAttendance = 0;
    if (completedClasses.length > 0) {
      const totalAttendees = completedClasses.reduce((sum, cls) => 
        sum + (cls.attendees ? cls.attendees.length : 0), 0
      );
      avgAttendance = Math.round(totalAttendees / completedClasses.length);
    }

    return res.json({
      success: true,
      stats: {
        totalLiveClasses: totalClasses,
        upcomingClasses,
        syllabusCoverage: avgCoverage,
        notesUploaded: notesCount,
        averageAttendance: avgAttendance
      }
    });
  } catch (err) {
    console.error('getDashboardStats error:', err);
    return res.status(500).json({
      success: false,
      error: err.message
    });
  }
};

// Export multer middleware
exports.upload = upload;
