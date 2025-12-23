const path = require('path');
const fs = require('fs');
const multer = require('multer');
const Course = require('../models/Course');
const Note = require('../models/Note');
const Assignment = require('../models/Assignment');
const Submission = require('../models/Submission');
const Attendance = require('../models/Attendance');
const Announcement = require('../models/Announcement');
const Notification = require('../models/Notification');
const Certificate = require('../models/Certificate');
const User = require('../models/User');
const LiveClass = require('../models/LiveClass');
const Exam = require('../models/Exam');

// storage for notes/assignments
const notesDir = path.join(__dirname, '..', 'uploads', 'notes');
if (!fs.existsSync(notesDir)) fs.mkdirSync(notesDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, notesDir),
  filename: (req, file, cb) => cb(null, Date.now() + '-' + file.originalname)
});
const upload = multer({ storage });

// GET /api/faculty/courses
exports.getCourses = async (req, res) => {
  try {
    const courses = await Course.find({ faculty: req.user.id }).populate('students', 'name email');
    res.json(courses);
  } catch (err) {
    console.error(err); res.status(500).json({ error: err.message });
  }
};

// GET /api/faculty/students - Get all students for faculty dashboard
exports.getAllStudents = async (req, res) => {
  try {
    // Get query param to optionally fetch all users or just students
    const { all } = req.query;
    
    let query = {};
    if (!all || all !== 'true') {
      // By default, only get users with student role
      query = { roles: { $in: ['student'] } };
    }
    
    const users = await User.find(query).select('-passwordHash').sort({ name: 1 });
    
    // Map to consistent format
    const userData = users.map(s => ({
      _id: s._id,
      name: s.name,
      email: s.email,
      rollNo: s.rollNo || s.studentId,
      branch: s.department || s.branch,
      department: s.department || s.branch,
      semester: s.semester,
      year: s.year || s.class,
      section: s.section,
      profilePic: s.profilePic,
      attendance: s.attendance || 0,
      roles: s.roles || ['student'],
      createdAt: s.createdAt,
      updatedAt: s.updatedAt
    }));
    
    res.json(userData);
  } catch (err) {
    console.error('getAllStudents error:', err);
    res.status(500).json({ error: err.message });
  }
};

// POST /api/faculty/courses
exports.createCourse = async (req, res) => {
  try {
    const { title, branch, year, section, department, semester, credits, description, code } = req.body;
    
    if (!title) {
      return res.status(400).json({ success: false, error: 'Course title is required' });
    }
    
    // Generate unique course code if not provided
    let courseCode = code;
    if (!courseCode) {
      const prefix = title.replace(/[^A-Z]/gi, '').substring(0, 3).toUpperCase() || 'CRS';
      courseCode = `${prefix}${Date.now().toString(36).toUpperCase()}`;
    }
    
    const courseData = {
      title,
      code: courseCode,
      branch: branch || department,
      department: department || branch,
      year,
      section,
      semester,
      credits: credits || 3,
      description,
      faculty: req.user.id,
      facultyId: req.user.id,
      status: 'active'
    };
    
    const course = await Course.create(courseData);
    console.log('Course created:', course._id, course.title);
    res.json({ success: true, course });
  } catch (err) {
    console.error('createCourse error:', err);
    if (err.code === 11000) {
      // Duplicate key error - try with different code
      try {
        const { title, branch, year, section, department, semester, credits, description } = req.body;
        const prefix = title?.replace(/[^A-Z]/gi, '').substring(0, 3).toUpperCase() || 'CRS';
        const uniqueCode = `${prefix}${Date.now().toString(36).toUpperCase()}${Math.random().toString(36).substring(2, 4).toUpperCase()}`;
        
        const course = await Course.create({
          title,
          code: uniqueCode,
          branch: branch || department,
          department: department || branch,
          year,
          section,
          semester,
          credits: credits || 3,
          description,
          faculty: req.user.id,
          facultyId: req.user.id,
          status: 'active'
        });
        return res.json({ success: true, course });
      } catch (retryErr) {
        console.error('createCourse retry error:', retryErr);
        return res.status(500).json({ success: false, error: 'Failed to create course - duplicate code' });
      }
    }
    res.status(500).json({ success: false, error: err.message });
  }
};

// POST /api/faculty/notes (multipart)
// Note: multer middleware is applied at the route level (routes/faculty.js).
exports.uploadNotes = async (req, res) => {
  try {
    const { title, courseId, unit } = req.body;
    const fileUrl = req.file ? `/uploads/notes/${req.file.filename}` : null;
    const note = await Note.create({ title, course: courseId, uploadedBy: req.user.id, fileUrl, unit });

    // notify enrolled students
    const course = await Course.findById(courseId).populate('students');
    if (course && course.students && course.students.length) {
      const notifications = course.students.map(s => ({ userId: s._id, type: 'NOTE_UPLOADED', title: 'New notes', message: `New notes uploaded: ${title}`, meta: { courseId } }));
      await Notification.insertMany(notifications);
      // emit via io if available
      const io = req.app.get('io');
      if (io) {
        course.students.forEach(s => io.to(`user:${s._id}`).emit('notification:new', { type: 'NOTE_UPLOADED', message: `New notes uploaded: ${title}`, meta: { courseId } }));
      }
    }

    res.json(note);
  } catch (err) { console.error(err); res.status(500).json({ error: err.message }); }
};

// POST /api/faculty/assignments
exports.createAssignment = async (req, res) => {
  try {
    const { title, description, courseId, dueDate, totalMarks } = req.body;
    
    if (!title) {
      return res.status(400).json({ error: 'Assignment title is required' });
    }
    
    const assignmentData = {
      title,
      description: description || '',
      course: courseId || null,
      courseId: courseId || null,
      createdBy: req.user.id,
      facultyId: req.user.id,
      dueDate: dueDate ? new Date(dueDate) : null,
      deadline: dueDate ? new Date(dueDate) : null,
      maxMarks: totalMarks || 100,
      status: 'published'
    };
    
    console.log('Creating assignment:', assignmentData);
    
    const a = await Assignment.create(assignmentData);
    
    // notify students if courseId provided
    if (courseId) {
      try {
        const course = await Course.findById(courseId).populate('students');
        if (course && course.students?.length) {
          const notifs = course.students.map(s => ({ 
            userId: s._id, 
            type: 'ASSIGNMENT_CREATED', 
            title: 'New assignment', 
            message: `New assignment: ${title}`, 
            meta: { assignmentId: a._id, courseId } 
          }));
          await Notification.insertMany(notifs);
          const io = req.app.get('io');
          if (io) {
            course.students.forEach(s => io.to(`user:${s._id}`).emit('notification:new', { 
              type: 'ASSIGNMENT_CREATED', 
              message: `New assignment: ${title}`, 
              meta: { assignmentId: a._id } 
            }));
          }
        }
      } catch (notifyErr) {
        console.warn('Failed to notify students:', notifyErr.message);
      }
    }
    
    res.json({ success: true, assignment: a });
  } catch (err) { 
    console.error('createAssignment error:', err); 
    res.status(500).json({ error: err.message }); 
  }
};

// DELETE /api/faculty/assignments/:id
exports.deleteAssignment = async (req, res) => {
  try {
    const { id } = req.params;
    const assignment = await Assignment.findOneAndDelete({
      _id: id,
      $or: [{ createdBy: req.user.id }, { facultyId: req.user.id }]
    });
    
    if (!assignment) {
      return res.status(404).json({ error: 'Assignment not found or not authorized' });
    }
    
    // Delete related submissions
    await Submission.deleteMany({ assignment: id });
    
    res.json({ success: true, message: 'Assignment deleted successfully' });
  } catch (err) {
    console.error('deleteAssignment error:', err);
    res.status(500).json({ error: err.message });
  }
};

// POST /api/faculty/assignments/:id/grade
exports.gradeSubmission = async (req, res) => {
  try {
    const { submissionId } = req.params;
    const { grade, feedback } = req.body;
    const sub = await Submission.findByIdAndUpdate(submissionId, { grade, feedback, gradedBy: req.user.id }, { new: true }).populate('student');
    if (sub) {
      await Notification.create({ userId: sub.student._id, type: 'ASSIGNMENT_GRADED', title: 'Assignment graded', message: `Your assignment was graded: ${grade}`, meta: { submissionId: sub._id } });
      const io = req.app.get('io'); if (io) io.to(`user:${sub.student._id}`).emit('notification:new', { type: 'ASSIGNMENT_GRADED', message: `Your assignment was graded: ${grade}`, meta: { submissionId: sub._id } });
    }
    res.json(sub);
  } catch (err) { console.error(err); res.status(500).json({ error: err.message }); }
};

// POST /api/faculty/announcements
exports.postAnnouncement = async (req, res) => {
  try {
    const { title, message, courseId } = req.body;
    const ann = await Announcement.create({ title, message, postedBy: req.user.id, course: courseId });
    // notify students
    const course = await Course.findById(courseId).populate('students');
    if (course) {
      const notifs = course.students.map(s => ({ userId: s._id, type: 'ANNOUNCEMENT', title, message, meta: { courseId } }));
      await Notification.insertMany(notifs);
      const io = req.app.get('io'); if (io) course.students.forEach(s => io.to(`user:${s._id}`).emit('notification:new', { type: 'ANNOUNCEMENT', title, message, meta: { courseId } }));
    }
    res.json(ann);
  } catch (err) { console.error(err); res.status(500).json({ error: err.message }); }
};

// POST /api/faculty/attendance/mark
exports.markAttendance = async (req, res) => {
  try {
    const { courseId, date, present } = req.body; // present: [studentIds]
    const d = date ? new Date(date) : new Date();
    let att = await Attendance.findOneAndUpdate({ course: courseId, date: d }, { course: courseId, date: d, present, markedBy: req.user.id }, { upsert: true, new: true });

    // notify each student
    const io = req.app.get('io');
    for (const sid of present || []) {
      await Notification.create({ userId: sid, type: 'ATTENDANCE_MARKED', title: 'Attendance', message: `Marked present for ${d.toDateString()}`, meta: { courseId } });
      if (io) io.to(`user:${sid}`).emit('notification:new', { type: 'ATTENDANCE_MARKED', message: `Marked present for ${d.toDateString()}`, meta: { courseId } });
    }

    res.json(att);
  } catch (err) { console.error(err); res.status(500).json({ error: err.message }); }
};

// GET /api/faculty/dashboard
exports.getDashboard = async (req, res) => {
  try {
    const courses = await Course.find({ faculty: req.user.id }).populate('students');
    const notes = await Note.find({ uploadedBy: req.user.id }).limit(20);
    const assignments = await Assignment.find({ createdBy: req.user.id }).limit(20);
    const announcements = await Announcement.find({ postedBy: req.user.id }).limit(10);
    res.json({ courses, notes, assignments, announcements });
  } catch (err) { console.error(err); res.status(500).json({ error: err.message }); }
};

// Simple endpoints placeholders for ML & certificates
exports.performanceSummary = async (req, res) => {
  try {
    // placeholder: return empty summary
    res.json({ avgFinalGrade: 0, atRisk: [], correlations: [] });
  } catch (err) { res.status(500).json({ error: err.message }); }
};

exports.predictStudent = async (req, res) => {
  try {
    const { studentId } = req.params;
    // placeholder risk score
    res.json({ studentId, riskScore: 0.2 });
  } catch (err) { res.status(500).json({ error: err.message }); }
};

// GET /api/faculty/students/performance
exports.studentsPerformance = async (req, res) => {
  try {
    // return demo series for recharts
    const data = [
      { name: 'Math', score: 72 },
      { name: 'Physics', score: 65 },
      { name: 'Chemistry', score: 78 },
      { name: 'CS', score: 82 }
    ];
    res.json(data);
  } catch (err) { res.status(500).json({ error: err.message }); }
};

// GET /api/faculty/analytics/overview
exports.analyticsOverview = async (req, res) => {
  try {
    res.json({ completionRate: 71, avgGpa: 7.2, atRiskCount: 3 });
  } catch (err) { res.status(500).json({ error: err.message }); }
};

// --- Live classes endpoints ---
// GET /api/faculty/live-classes
exports.getLiveClasses = async (req, res) => {
  try {
    const items = await LiveClass.find({ faculty: req.user.id }).sort({ createdAt: -1 });
    res.json(items);
  } catch (err) { console.error(err); res.status(500).json({ error: err.message }); }
};

// POST /api/faculty/live-classes
exports.createLiveClass = async (req, res) => {
  try {
    const { subject, courseCode, section, platform, meetLink, meetingLink, time, startTime, duration, date, scheduledDate } = req.body;
    
    // Determine the scheduled date - accept multiple possible field names from frontend
    const parsedScheduledDate = scheduledDate || date || new Date();
    const parsedTime = startTime || time || new Date().toTimeString().slice(0, 5);
    const parsedMeetLink = meetLink || meetingLink || '';
    
    // Map frontend fields to model fields
    const liveClassData = {
      title: subject || 'Untitled Live Class',
      subject: subject || 'General',
      courseCode: courseCode || '',
      section: section || '',
      platform: (platform || 'Google Meet').toLowerCase().replace(/\s+/g, '-'),
      meetLink: parsedMeetLink,
      meetingLink: parsedMeetLink,
      time: parsedTime,
      startTime: parsedTime,
      scheduledDate: new Date(parsedScheduledDate), // Required field
      duration: duration ? parseInt(duration) : 60,
      faculty: req.user.id,
      facultyName: req.user.name || 'Faculty'
    };
    
    console.log('Creating live class with data:', liveClassData);

    const lc = await LiveClass.create(liveClassData);

    // After creating the live class, notify enrolled students (if we can find the matching course)
    try {
      const course = await Course.findOne({ code: courseCode, section: section, facultyId: req.user.id }).populate('students');
      const recipients = (course && course.students) ? course.students : [];
      if (recipients.length) {
        const notifs = recipients.map(s => ({
          userId: s._id,
          type: 'LIVE_CLASS_CREATED',
          title: 'New live class scheduled',
          message: `Live class scheduled: ${subject}`,
          meta: { liveClassId: lc._id, meetLink: meetLink }
        }));
        await Notification.insertMany(notifs);
        const io = req.app.get('io');
        if (io) {
          recipients.forEach(s => io.to(`user:${s._id}`).emit('notification:new', {
            type: 'LIVE_CLASS_CREATED',
            title: 'New live class scheduled',
            message: `Live class scheduled: ${subject}`,
            meta: { liveClassId: lc._id, meetLink }
          }));
        }
      }
    } catch (e) {
      console.warn('createLiveClass: failed to notify students', e);
    }

    res.json(lc);
  } catch (err) { console.error(err); res.status(500).json({ error: err.message }); }
};

// PUT /api/faculty/live-classes/:id
exports.updateLiveClass = async (req, res) => {
  try {
    const { id } = req.params;
    const { subject, courseCode, section, platform, meetLink, time, duration } = req.body;
    
    // Map frontend fields to model fields
    const updates = {
      title: subject || undefined,
      subject: subject || undefined,
      courseCode: courseCode || undefined,
      section: section || undefined,
      platform: platform ? platform.toLowerCase().replace(/\s+/g, '-') : undefined,
      meetLink: meetLink || undefined,
      meetingLink: meetLink || undefined,
      time: time || undefined,
      startTime: time || undefined,
      duration: duration ? parseInt(duration) : undefined
    };
    
    // Remove undefined values
    Object.keys(updates).forEach(key => updates[key] === undefined && delete updates[key]);
    
    const lc = await LiveClass.findOneAndUpdate({ _id: id, faculty: req.user.id }, updates, { new: true });
    if (!lc) {
      return res.status(404).json({ error: 'Live class not found' });
    }
    res.json(lc);
  } catch (err) { console.error(err); res.status(500).json({ error: err.message }); }
};

// DELETE /api/faculty/live-classes/:id
exports.deleteLiveClass = async (req, res) => {
  try {
    const { id } = req.params;
    await LiveClass.findOneAndDelete({ _id: id, faculty: req.user.id });
    res.json({ success: true });
  } catch (err) { console.error(err); res.status(500).json({ error: err.message }); }
};

// POST /api/faculty/live-classes/:id/share
// Shares the class link with students enrolled in the matching course (by code+section)
exports.shareLiveClass = async (req, res) => {
  try {
    const { id } = req.params;
    const { message } = req.body;
    const lc = await LiveClass.findById(id);
    if (!lc) return res.status(404).json({ error: 'Live class not found' });

    // Try to locate a matching course by code+section and faculty
    const course = await Course.findOne({ code: lc.courseCode, section: lc.section, facultyId: req.user.id }).populate('students');

    const recipients = (course && course.students) ? course.students : [];

    const notifs = recipients.map(s => ({
      userId: s._id,
      type: 'LIVE_CLASS_LINK',
      title: 'Live class link',
      message: message || `Join live class: ${lc.subject}`,
      meta: { liveClassId: lc._id, meetLink: lc.meetLink }
    }));

    if (notifs.length) await Notification.insertMany(notifs);

    const io = req.app.get('io');
    if (io && recipients.length) {
      recipients.forEach(s => io.to(`user:${s._id}`).emit('notification:new', {
        type: 'LIVE_CLASS_LINK',
        title: 'Live class link',
        message: message || `Join live class: ${lc.subject}`,
        meta: { liveClassId: lc._id, meetLink: lc.meetLink }
      }));
    }

    res.json({ success: true, sent: recipients.length });
  } catch (err) { console.error(err); res.status(500).json({ error: err.message }); }
};

// --- Exams CRUD ---
// GET /api/faculty/exams
exports.getExams = async (req, res) => {
  try {
    const items = await Exam.find({ faculty: req.user.id }).sort({ createdAt: -1 });
    res.json(items);
  } catch (err) { console.error(err); res.status(500).json({ error: err.message }); }
};

// POST /api/faculty/exams
exports.createExam = async (req, res) => {
  try {
    const data = { ...req.body, faculty: req.user.id };
    const exam = await Exam.create(data);
    res.json(exam);
  } catch (err) { console.error(err); res.status(500).json({ error: err.message }); }
};

// PUT /api/faculty/exams/:id
exports.updateExam = async (req, res) => {
  try {
    const { id } = req.params;
    const exam = await Exam.findOneAndUpdate({ _id: id, faculty: req.user.id }, req.body, { new: true });
    res.json(exam);
  } catch (err) { console.error(err); res.status(500).json({ error: err.message }); }
};

// DELETE /api/faculty/exams/:id
exports.deleteExam = async (req, res) => {
  try {
    const { id } = req.params;
    await Exam.findOneAndDelete({ _id: id, faculty: req.user.id });
    res.json({ success: true });
  } catch (err) { console.error(err); res.status(500).json({ error: err.message }); }
};

// GET /api/faculty/assignments
exports.getAssignments = async (req, res) => {
  try {
    const assignments = await Assignment.find({ 
      $or: [
        { createdBy: req.user.id },
        { facultyId: req.user.id }
      ]
    }).populate('course courseId', 'title code courseName courseCode').sort({ createdAt: -1 });
    res.json(assignments);
  } catch (err) { console.error(err); res.status(500).json({ error: err.message }); }
};

// GET /api/faculty/live-classes/:id
exports.getLiveClassById = async (req, res) => {
  try {
    const { id } = req.params;
    const lc = await LiveClass.findOne({ _id: id, faculty: req.user.id });
    if (!lc) return res.status(404).json({ error: 'Live class not found' });
    res.json(lc);
  } catch (err) { console.error(err); res.status(500).json({ error: err.message }); }
};

// GET /api/faculty/profile
exports.getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-passwordHash');
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json(user);
  } catch (err) { console.error(err); res.status(500).json({ error: err.message }); }
};

// PUT /api/faculty/profile
exports.updateProfile = async (req, res) => {
  try {
    const updates = req.body;
    delete updates.passwordHash; // don't allow password updates via this endpoint
    delete updates.roles; // don't allow role changes
    const user = await User.findByIdAndUpdate(req.user.id, updates, { new: true }).select('-passwordHash');
    res.json(user);
  } catch (err) { console.error(err); res.status(500).json({ error: err.message }); }
};

// GET /api/faculty/syllabus
exports.getSyllabus = async (req, res) => {
  try {
    const courses = await Course.find({ faculty: req.user.id }).select('title syllabus');
    res.json(courses);
  } catch (err) { console.error(err); res.status(500).json({ error: err.message }); }
};

// GET /api/faculty/coverage
exports.getCoverage = async (req, res) => {
  try {
    // Placeholder: return demo coverage data
    const courses = await Course.find({ faculty: req.user.id }).select('title');
    const coverage = courses.map(c => ({ course: c.title, completed: Math.floor(Math.random() * 100), total: 100 }));
    res.json(coverage);
  } catch (err) { console.error(err); res.status(500).json({ error: err.message }); }
};

// GET /api/faculty/doubts
exports.getDoubts = async (req, res) => {
  try {
    // Placeholder: return empty array (doubt system not fully implemented)
    res.json([]);
  } catch (err) { console.error(err); res.status(500).json({ error: err.message }); }
};

// POST /api/faculty/doubts/:id/resolve
exports.resolveDoubt = async (req, res) => {
  try {
    const { id } = req.params;
    // Placeholder: return success
    res.json({ success: true, message: 'Doubt resolved' });
  } catch (err) { console.error(err); res.status(500).json({ error: err.message }); }
};

// GET /api/faculty/announcements/upcoming (mapped to /api/announcements/upcoming in frontend)
exports.getUpcomingAnnouncements = async (req, res) => {
  try {
    const now = new Date();
    const announcements = await Announcement.find({ postedBy: req.user.id, createdAt: { $gte: new Date(now - 7 * 24 * 60 * 60 * 1000) } }).populate('course', 'title').sort({ createdAt: -1 }).limit(10);
    res.json(announcements);
  } catch (err) { console.error(err); res.status(500).json({ error: err.message }); }
};
