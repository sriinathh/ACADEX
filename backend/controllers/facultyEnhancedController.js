const fs = require('fs');
const path = require('path');
const csv = require('csv-parser');
const QRCode = require('qrcode');
const Course = require('../models/Course');
const Attendance = require('../models/Attendance');
const Assignment = require('../models/Assignment');
const Submission = require('../models/Submission');
const Certificate = require('../models/Certificate');
const User = require('../models/User');
const Notification = require('../models/Notification');

// ============= ENHANCED COURSE MANAGEMENT =============

// POST /api/faculty/courses/create-with-enrollment
exports.createCourseWithAutoEnroll = async (req, res) => {
  try {
    const { title, code, branch, year, semester, section, credits, description, autoEnroll } = req.body;
    
    const course = new Course({
      title,
      code,
      branch,
      department: branch,
      year,
      semester,
      section,
      credits: credits || 3,
      description,
      faculty: req.user.id,
      facultyId: req.user.id,
      autoEnroll: {
        enabled: autoEnroll || false,
        criteria: { branch, year, semester, section }
      }
    });
    
    await course.save();
    
    // Auto-enroll students if enabled
    let enrolledCount = 0;
    if (autoEnroll) {
      enrolledCount = await course.autoEnrollStudents();
    }
    
    await course.populate('students', 'name email rollNo');
    
    res.status(201).json({ 
      success: true, 
      course,
      enrolledCount,
      message: `Course created with ${enrolledCount} students auto-enrolled`
    });
  } catch (err) {
    console.error('createCourseWithAutoEnroll error:', err);
    res.status(500).json({ error: err.message });
  }
};

// POST /api/faculty/courses/:id/enroll-students
exports.enrollStudentsToCourse = async (req, res) => {
  try {
    const { id } = req.params;
    const { studentIds, criteria } = req.body;
    
    const course = await Course.findOne({ _id: id, $or: [{ faculty: req.user.id }, { facultyId: req.user.id }] });
    if (!course) return res.status(404).json({ error: 'Course not found' });
    
    let addedStudents = [];
    
    if (studentIds && studentIds.length > 0) {
      // Manual enrollment
      const existingIds = course.students.map(s => s.toString());
      const newIds = studentIds.filter(id => !existingIds.includes(id));
      course.students.push(...newIds);
      addedStudents = newIds;
    } else if (criteria) {
      // Criteria-based enrollment
      const query = { roles: 'student' };
      if (criteria.branch) query.$or = [{ department: criteria.branch }, { branch: criteria.branch }];
      if (criteria.year) query.class = criteria.year;
      if (criteria.semester) query.semester = criteria.semester;
      
      const students = await User.find(query).select('_id');
      const existingIds = course.students.map(s => s.toString());
      const newIds = students.map(s => s._id).filter(id => !existingIds.includes(id.toString()));
      course.students.push(...newIds);
      addedStudents = newIds;
    }
    
    await course.save();
    await course.populate('students', 'name email rollNo');
    
    // Notify enrolled students
    if (addedStudents.length > 0) {
      const notifications = addedStudents.map(studentId => ({
        userId: studentId,
        type: 'COURSE_ENROLLED',
        title: 'Enrolled in Course',
        message: `You have been enrolled in ${course.title}`,
        meta: { courseId: course._id }
      }));
      await Notification.insertMany(notifications);
    }
    
    res.json({ 
      success: true, 
      course,
      addedCount: addedStudents.length 
    });
  } catch (err) {
    console.error('enrollStudentsToCourse error:', err);
    res.status(500).json({ error: err.message });
  }
};

// GET /api/faculty/courses/:id/students
exports.getCourseStudents = async (req, res) => {
  try {
    const { id } = req.params;
    const course = await Course.findOne({ 
      _id: id, 
      $or: [{ faculty: req.user.id }, { facultyId: req.user.id }] 
    }).populate('students', 'name email rollNo department semester attendance gpa');
    
    if (!course) return res.status(404).json({ error: 'Course not found' });
    
    // Get attendance data for each student
    const studentsWithAttendance = await Promise.all(
      course.students.map(async (student) => {
        const attendance = await Attendance.getStudentAttendance(student._id, id);
        return {
          ...student.toObject(),
          courseAttendance: attendance
        };
      })
    );
    
    res.json(studentsWithAttendance);
  } catch (err) {
    console.error('getCourseStudents error:', err);
    res.status(500).json({ error: err.message });
  }
};

// ============= CSV ATTENDANCE UPLOAD =============

// POST /api/faculty/attendance/upload-csv
exports.uploadAttendanceCSV = async (req, res) => {
  try {
    const { courseId, date } = req.body;
    
    if (!req.file) {
      return res.status(400).json({ error: 'No CSV file uploaded' });
    }
    
    const course = await Course.findOne({ 
      _id: courseId, 
      $or: [{ faculty: req.user.id }, { facultyId: req.user.id }] 
    }).populate('students', 'rollNo _id name');
    
    if (!course) return res.status(404).json({ error: 'Course not found' });
    
    // Create a map of rollNo to studentId
    const rollNoMap = {};
    course.students.forEach(s => {
      if (s.rollNo) rollNoMap[s.rollNo.toLowerCase().trim()] = s._id;
    });
    
    const results = [];
    const errors = [];
    const records = [];
    
    // Parse CSV file
    const csvData = [];
    await new Promise((resolve, reject) => {
      fs.createReadStream(req.file.path)
        .pipe(csv())
        .on('data', (data) => csvData.push(data))
        .on('end', resolve)
        .on('error', reject);
    });
    
    // Process each row
    for (const row of csvData) {
      const rollNo = (row.rollNumber || row.rollNo || row.roll_number || row.Roll || '').toLowerCase().trim();
      const status = (row.status || row.Status || 'absent').toLowerCase().trim();
      const rowDate = row.date || row.Date || date;
      
      if (!rollNo) {
        errors.push({ row, error: 'Missing roll number' });
        continue;
      }
      
      const studentId = rollNoMap[rollNo];
      if (!studentId) {
        errors.push({ rollNo, error: 'Student not found in course' });
        continue;
      }
      
      const normalizedStatus = status.includes('present') ? 'present' : 
                              status.includes('late') ? 'late' :
                              status.includes('excused') ? 'excused' : 'absent';
      
      records.push({
        studentId,
        rollNo,
        status: normalizedStatus,
        markedAt: new Date()
      });
      
      results.push({ rollNo, status: normalizedStatus, studentId });
    }
    
    // Save attendance record
    const attendanceDate = new Date(date || new Date());
    attendanceDate.setHours(0, 0, 0, 0);
    
    let attendance = await Attendance.findOne({ course: courseId, date: attendanceDate });
    
    if (attendance) {
      // Merge records (update existing, add new)
      const existingRecords = attendance.records || [];
      const existingStudentIds = existingRecords.map(r => r.studentId.toString());
      
      records.forEach(newRecord => {
        const existingIndex = existingStudentIds.indexOf(newRecord.studentId.toString());
        if (existingIndex >= 0) {
          existingRecords[existingIndex] = newRecord;
        } else {
          existingRecords.push(newRecord);
        }
      });
      
      attendance.records = existingRecords;
      attendance.uploadSource = 'csv';
      attendance.uploadFileName = req.file.originalname;
    } else {
      attendance = new Attendance({
        course: courseId,
        date: attendanceDate,
        records,
        markedBy: req.user.id,
        uploadSource: 'csv',
        uploadFileName: req.file.originalname,
        totalStudents: course.students.length
      });
    }
    
    await attendance.save();
    
    // Clean up uploaded file
    fs.unlink(req.file.path, () => {});
    
    // Notify students
    const presentStudentIds = records
      .filter(r => r.status === 'present' || r.status === 'late')
      .map(r => r.studentId);
    
    if (presentStudentIds.length > 0) {
      const notifications = presentStudentIds.map(studentId => ({
        userId: studentId,
        type: 'ATTENDANCE_MARKED',
        title: 'Attendance Marked',
        message: `Marked present for ${course.title} on ${attendanceDate.toDateString()}`,
        meta: { courseId, date: attendanceDate }
      }));
      await Notification.insertMany(notifications);
    }
    
    res.json({
      success: true,
      processed: results.length,
      errors: errors.length,
      details: { results, errors },
      attendance: {
        date: attendanceDate,
        presentCount: attendance.presentCount,
        absentCount: attendance.absentCount,
        totalStudents: attendance.totalStudents
      }
    });
  } catch (err) {
    console.error('uploadAttendanceCSV error:', err);
    if (req.file) fs.unlink(req.file.path, () => {});
    res.status(500).json({ error: err.message });
  }
};

// GET /api/faculty/attendance/defaulters/:courseId
exports.getDefaulters = async (req, res) => {
  try {
    const { courseId } = req.params;
    const threshold = parseInt(req.query.threshold) || 75;
    
    const course = await Course.findOne({ 
      _id: courseId, 
      $or: [{ faculty: req.user.id }, { facultyId: req.user.id }] 
    });
    
    if (!course) return res.status(404).json({ error: 'Course not found' });
    
    const defaulters = await Attendance.getDefaulters(courseId, threshold);
    
    res.json({
      courseId,
      courseName: course.title,
      threshold,
      defaultersCount: defaulters.length,
      defaulters
    });
  } catch (err) {
    console.error('getDefaulters error:', err);
    res.status(500).json({ error: err.message });
  }
};

// GET /api/faculty/attendance/summary/:courseId
exports.getAttendanceSummary = async (req, res) => {
  try {
    const { courseId } = req.params;
    const { startDate, endDate } = req.query;
    
    const course = await Course.findOne({ 
      _id: courseId, 
      $or: [{ faculty: req.user.id }, { facultyId: req.user.id }] 
    });
    
    if (!course) return res.status(404).json({ error: 'Course not found' });
    
    const summary = await Attendance.getCourseSummary(courseId, startDate, endDate);
    
    // Get student-wise summary
    const studentSummary = await Promise.all(
      (course.students || []).map(async (studentId) => {
        const student = await User.findById(studentId).select('name email rollNo');
        const attendance = await Attendance.getStudentAttendance(studentId, courseId);
        return {
          student: student ? { _id: student._id, name: student.name, rollNo: student.rollNo } : null,
          ...attendance
        };
      })
    );
    
    res.json({
      courseId,
      courseName: course.title,
      ...summary,
      studentSummary: studentSummary.filter(s => s.student)
    });
  } catch (err) {
    console.error('getAttendanceSummary error:', err);
    res.status(500).json({ error: err.message });
  }
};

// ============= ASSIGNMENT MANAGEMENT =============

// POST /api/faculty/assignments/create
exports.createAssignmentEnhanced = async (req, res) => {
  try {
    const { 
      title, description, instructions, courseId, dueDate, 
      maxMarks, passingMarks, type, allowLateSubmission, 
      latePenaltyPercent, maxLateHours 
    } = req.body;
    
    const course = await Course.findOne({ 
      _id: courseId, 
      $or: [{ faculty: req.user.id }, { facultyId: req.user.id }] 
    }).populate('students', '_id');
    
    if (!course) return res.status(404).json({ error: 'Course not found' });
    
    const assignment = await Assignment.create({
      title,
      description,
      instructions,
      courseId,
      course: courseId,
      facultyId: req.user.id,
      createdBy: req.user.id,
      dueDate,
      deadline: dueDate,
      maxMarks: maxMarks || 100,
      passingMarks: passingMarks || 40,
      type: type || 'assignment',
      allowLateSubmission: allowLateSubmission || false,
      latePenaltyPercent: latePenaltyPercent || 10,
      maxLateHours: maxLateHours || 24,
      attachmentUrl: req.file ? `/uploads/assignments/${req.file.filename}` : null,
      attachmentName: req.file ? req.file.originalname : null
    });
    
    // Update course assignment count
    await Course.findByIdAndUpdate(courseId, { $inc: { totalAssignments: 1 } });
    
    // Notify enrolled students
    if (course.students && course.students.length > 0) {
      const notifications = course.students.map(s => ({
        userId: s._id,
        type: 'ASSIGNMENT_CREATED',
        title: 'New Assignment',
        message: `New assignment: ${title} - Due: ${new Date(dueDate).toLocaleDateString()}`,
        meta: { assignmentId: assignment._id, courseId }
      }));
      await Notification.insertMany(notifications);
      
      const io = req.app.get('io');
      if (io) {
        course.students.forEach(s => {
          io.to(`user:${s._id}`).emit('notification:new', {
            type: 'ASSIGNMENT_CREATED',
            message: `New assignment: ${title}`,
            meta: { assignmentId: assignment._id }
          });
        });
      }
    }
    
    res.status(201).json({ success: true, assignment });
  } catch (err) {
    console.error('createAssignmentEnhanced error:', err);
    res.status(500).json({ error: err.message });
  }
};

// GET /api/faculty/assignments/:id/submissions
exports.getAssignmentSubmissions = async (req, res) => {
  try {
    const { id } = req.params;
    
    const assignment = await Assignment.findById(id);
    if (!assignment) return res.status(404).json({ error: 'Assignment not found' });
    
    // Verify faculty owns this assignment
    if (assignment.facultyId?.toString() !== req.user.id && 
        assignment.createdBy?.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    const submissions = await Submission.getForAssignment(id);
    
    // Get course students to show who hasn't submitted
    const course = await Course.findById(assignment.courseId || assignment.course)
      .populate('students', 'name email rollNo');
    
    const submittedStudentIds = submissions.map(s => s.student?._id?.toString());
    const notSubmitted = (course?.students || []).filter(
      s => !submittedStudentIds.includes(s._id.toString())
    );
    
    res.json({
      assignment: {
        _id: assignment._id,
        title: assignment.title,
        dueDate: assignment.dueDate || assignment.deadline,
        maxMarks: assignment.maxMarks
      },
      submissions,
      notSubmitted,
      stats: {
        totalStudents: course?.students?.length || 0,
        submitted: submissions.length,
        graded: submissions.filter(s => s.grade !== null && s.grade !== undefined).length,
        pending: submissions.filter(s => s.grade === null || s.grade === undefined).length,
        late: submissions.filter(s => s.isLate).length
      }
    });
  } catch (err) {
    console.error('getAssignmentSubmissions error:', err);
    res.status(500).json({ error: err.message });
  }
};

// POST /api/faculty/submissions/:id/grade
exports.gradeSubmission = async (req, res) => {
  try {
    const { id } = req.params;
    const { grade, feedback, requestResubmit } = req.body;
    
    const submission = await Submission.findById(id).populate('student', '_id name email');
    if (!submission) return res.status(404).json({ error: 'Submission not found' });
    
    const assignment = await Assignment.findById(submission.assignment);
    if (!assignment) return res.status(404).json({ error: 'Assignment not found' });
    
    // Verify faculty owns this assignment
    if (assignment.facultyId?.toString() !== req.user.id && 
        assignment.createdBy?.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    if (requestResubmit) {
      submission.status = 'resubmit_requested';
      submission.feedback = feedback;
    } else {
      submission.grade = grade;
      submission.feedback = feedback;
      submission.gradedBy = req.user.id;
      submission.gradedAt = new Date();
      submission.status = 'graded';
      
      // Update assignment graded count
      await Assignment.findByIdAndUpdate(assignment._id, { $inc: { gradedCount: 1 } });
    }
    
    await submission.save();
    
    // Notify student
    const notifMessage = requestResubmit 
      ? `Resubmission requested for: ${assignment.title}`
      : `Your assignment "${assignment.title}" was graded: ${grade}/${assignment.maxMarks}`;
    
    await Notification.create({
      userId: submission.student._id,
      type: requestResubmit ? 'RESUBMIT_REQUESTED' : 'ASSIGNMENT_GRADED',
      title: requestResubmit ? 'Resubmission Requested' : 'Assignment Graded',
      message: notifMessage,
      meta: { submissionId: submission._id, assignmentId: assignment._id }
    });
    
    const io = req.app.get('io');
    if (io) {
      io.to(`user:${submission.student._id}`).emit('notification:new', {
        type: requestResubmit ? 'RESUBMIT_REQUESTED' : 'ASSIGNMENT_GRADED',
        message: notifMessage,
        meta: { submissionId: submission._id }
      });
    }
    
    res.json({ success: true, submission });
  } catch (err) {
    console.error('gradeSubmission error:', err);
    res.status(500).json({ error: err.message });
  }
};

// ============= CERTIFICATE GENERATION =============

// POST /api/faculty/certificates/issue
exports.issueCertificate = async (req, res) => {
  try {
    const { 
      studentId, courseId, certificateType, title, description,
      score, percentage, grade, completionDate 
    } = req.body;
    
    // Verify student exists
    const student = await User.findById(studentId);
    if (!student) return res.status(404).json({ error: 'Student not found' });
    
    // Get faculty info
    const faculty = await User.findById(req.user.id);
    
    // Get course info if provided
    let course = null;
    if (courseId) {
      course = await Course.findOne({ 
        _id: courseId, 
        $or: [{ faculty: req.user.id }, { facultyId: req.user.id }] 
      });
    }
    
    // Create certificate
    const certificate = new Certificate({
      student: studentId,
      course: courseId || null,
      issuedBy: req.user.id,
      facultyName: faculty?.name,
      certificateType: certificateType || 'course_completion',
      title: title || (course ? `Completion of ${course.title}` : 'Certificate of Achievement'),
      description,
      score,
      percentage,
      grade,
      completionDate: completionDate || new Date()
    });
    
    await certificate.save();
    
    // Generate QR code
    const qrData = certificate.verificationUrl;
    const qrCodeDataUrl = await QRCode.toDataURL(qrData, {
      width: 200,
      margin: 2,
      color: { dark: '#000000', light: '#ffffff' }
    });
    
    certificate.qrCode = qrCodeDataUrl;
    certificate.qrCodeUrl = qrCodeDataUrl;
    await certificate.save();
    
    // Notify student
    await Notification.create({
      userId: studentId,
      type: 'CERTIFICATE_ISSUED',
      title: 'Certificate Issued',
      message: `You've been awarded: ${certificate.title}`,
      meta: { certificateId: certificate._id, certificateNumber: certificate.certificateNumber }
    });
    
    const io = req.app.get('io');
    if (io) {
      io.to(`user:${studentId}`).emit('notification:new', {
        type: 'CERTIFICATE_ISSUED',
        message: `You've been awarded: ${certificate.title}`,
        meta: { certificateId: certificate._id }
      });
    }
    
    await certificate.populate('student', 'name email rollNo');
    await certificate.populate('course', 'title code');
    
    res.status(201).json({ success: true, certificate });
  } catch (err) {
    console.error('issueCertificate error:', err);
    res.status(500).json({ error: err.message });
  }
};

// POST /api/faculty/certificates/bulk-issue
exports.bulkIssueCertificates = async (req, res) => {
  try {
    const { courseId, certificateType, studentIds, title, description } = req.body;
    
    const course = await Course.findOne({ 
      _id: courseId, 
      $or: [{ faculty: req.user.id }, { facultyId: req.user.id }] 
    }).populate('students', 'name email rollNo');
    
    if (!course) return res.status(404).json({ error: 'Course not found' });
    
    const faculty = await User.findById(req.user.id);
    const targetStudents = studentIds 
      ? course.students.filter(s => studentIds.includes(s._id.toString()))
      : course.students;
    
    const certificates = [];
    const errors = [];
    
    for (const student of targetStudents) {
      try {
        // Check if certificate already exists
        const existing = await Certificate.findOne({
          student: student._id,
          course: courseId,
          certificateType: certificateType || 'course_completion',
          status: 'issued'
        });
        
        if (existing) {
          errors.push({ student: student.name, error: 'Certificate already issued' });
          continue;
        }
        
        // Get student's attendance and grade
        const attendance = await Attendance.getStudentAttendance(student._id, courseId);
        
        const certificate = new Certificate({
          student: student._id,
          course: courseId,
          issuedBy: req.user.id,
          facultyName: faculty?.name,
          certificateType: certificateType || 'course_completion',
          title: title || `Completion of ${course.title}`,
          description,
          percentage: attendance.percentage
        });
        
        await certificate.save();
        
        // Generate QR code
        const qrCodeDataUrl = await QRCode.toDataURL(certificate.verificationUrl, {
          width: 200, margin: 2
        });
        certificate.qrCode = qrCodeDataUrl;
        await certificate.save();
        
        certificates.push(certificate);
        
        // Notify student
        await Notification.create({
          userId: student._id,
          type: 'CERTIFICATE_ISSUED',
          title: 'Certificate Issued',
          message: `You've been awarded: ${certificate.title}`,
          meta: { certificateId: certificate._id }
        });
      } catch (e) {
        errors.push({ student: student.name, error: e.message });
      }
    }
    
    res.json({
      success: true,
      issued: certificates.length,
      errors: errors.length,
      certificates,
      errorDetails: errors
    });
  } catch (err) {
    console.error('bulkIssueCertificates error:', err);
    res.status(500).json({ error: err.message });
  }
};

// GET /api/faculty/certificates/issued
exports.getIssuedCertificates = async (req, res) => {
  try {
    const { courseId } = req.query;
    
    const query = { issuedBy: req.user.id };
    if (courseId) query.course = courseId;
    
    const certificates = await Certificate.find(query)
      .populate('student', 'name email rollNo')
      .populate('course', 'title code')
      .sort({ issuedDate: -1 });
    
    res.json(certificates);
  } catch (err) {
    console.error('getIssuedCertificates error:', err);
    res.status(500).json({ error: err.message });
  }
};

// ============= REAL ANALYTICS =============

// GET /api/faculty/analytics/dashboard
exports.getAnalyticsDashboard = async (req, res) => {
  try {
    // Get all courses for this faculty
    const courses = await Course.find({ 
      $or: [{ faculty: req.user.id }, { facultyId: req.user.id }],
      status: 'active'
    }).populate('students', '_id');
    
    const courseIds = courses.map(c => c._id);
    const totalStudents = new Set();
    courses.forEach(c => c.students?.forEach(s => totalStudents.add(s._id.toString())));
    
    // Attendance analytics
    const attendanceRecords = await Attendance.find({ course: { $in: courseIds } });
    let totalAttendancePercentage = 0;
    let attendanceCount = 0;
    
    attendanceRecords.forEach(record => {
      if (record.totalStudents > 0) {
        totalAttendancePercentage += (record.presentCount / record.totalStudents) * 100;
        attendanceCount++;
      }
    });
    
    const avgAttendance = attendanceCount > 0 ? Math.round(totalAttendancePercentage / attendanceCount) : 0;
    
    // Assignment analytics
    const assignments = await Assignment.find({
      $or: [
        { courseId: { $in: courseIds } },
        { course: { $in: courseIds } }
      ]
    });
    
    const submissions = await Submission.find({
      assignment: { $in: assignments.map(a => a._id) }
    });
    
    const gradedSubmissions = submissions.filter(s => s.grade !== null && s.grade !== undefined);
    const avgGrade = gradedSubmissions.length > 0
      ? Math.round(gradedSubmissions.reduce((sum, s) => sum + (s.grade || 0), 0) / gradedSubmissions.length)
      : 0;
    
    // Course-wise performance
    const coursePerformance = await Promise.all(courses.map(async (course) => {
      const courseAttendance = await Attendance.getCourseSummary(course._id);
      const courseAssignments = assignments.filter(a => 
        a.courseId?.toString() === course._id.toString() || 
        a.course?.toString() === course._id.toString()
      );
      const courseSubmissions = submissions.filter(s =>
        courseAssignments.some(a => a._id.toString() === s.assignment?.toString())
      );
      
      return {
        courseId: course._id,
        courseName: course.title,
        studentCount: course.students?.length || 0,
        totalClasses: courseAttendance.totalClasses,
        avgAttendance: courseAttendance.records.length > 0
          ? Math.round(courseAttendance.records.reduce((sum, r) => sum + r.percentage, 0) / courseAttendance.records.length)
          : 0,
        totalAssignments: courseAssignments.length,
        submissionRate: courseAssignments.length > 0 && course.students?.length > 0
          ? Math.round((courseSubmissions.length / (courseAssignments.length * course.students.length)) * 100)
          : 0
      };
    }));
    
    // Get at-risk students (low attendance)
    const atRiskStudents = [];
    for (const course of courses) {
      const defaulters = await Attendance.getDefaulters(course._id, 75);
      defaulters.forEach(d => {
        if (!atRiskStudents.find(s => s.student._id.toString() === d.student._id.toString())) {
          atRiskStudents.push({
            ...d,
            courseName: course.title
          });
        }
      });
    }
    
    // Attendance trend (last 7 days)
    const last7Days = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      date.setHours(0, 0, 0, 0);
      
      const nextDate = new Date(date);
      nextDate.setDate(nextDate.getDate() + 1);
      
      const dayRecords = attendanceRecords.filter(r => 
        new Date(r.date) >= date && new Date(r.date) < nextDate
      );
      
      const dayAvg = dayRecords.length > 0
        ? Math.round(dayRecords.reduce((sum, r) => sum + (r.presentCount / (r.totalStudents || 1)) * 100, 0) / dayRecords.length)
        : 0;
      
      last7Days.push({
        date: date.toISOString().split('T')[0],
        day: date.toLocaleDateString('en-US', { weekday: 'short' }),
        attendance: dayAvg
      });
    }
    
    res.json({
      overview: {
        totalCourses: courses.length,
        totalStudents: totalStudents.size,
        avgAttendance,
        totalAssignments: assignments.length,
        pendingGrading: submissions.length - gradedSubmissions.length,
        avgGrade
      },
      coursePerformance,
      atRiskStudents: atRiskStudents.slice(0, 10),
      attendanceTrend: last7Days,
      submissionStats: {
        total: submissions.length,
        graded: gradedSubmissions.length,
        pending: submissions.length - gradedSubmissions.length,
        late: submissions.filter(s => s.isLate).length
      }
    });
  } catch (err) {
    console.error('getAnalyticsDashboard error:', err);
    res.status(500).json({ error: err.message });
  }
};

// GET /api/faculty/analytics/course/:courseId
exports.getCourseAnalytics = async (req, res) => {
  try {
    const { courseId } = req.params;
    
    const course = await Course.findOne({ 
      _id: courseId, 
      $or: [{ faculty: req.user.id }, { facultyId: req.user.id }] 
    }).populate('students', 'name email rollNo attendance gpa');
    
    if (!course) return res.status(404).json({ error: 'Course not found' });
    
    // Attendance summary
    const attendanceSummary = await Attendance.getCourseSummary(courseId);
    
    // Student-wise attendance
    const studentAttendance = await Promise.all(
      (course.students || []).map(async (student) => {
        const attendance = await Attendance.getStudentAttendance(student._id, courseId);
        return {
          _id: student._id,
          name: student.name,
          rollNo: student.rollNo,
          ...attendance
        };
      })
    );
    
    // Assignments
    const assignments = await Assignment.find({
      $or: [{ courseId }, { course: courseId }]
    }).sort({ createdAt: -1 });
    
    const assignmentStats = await Promise.all(assignments.map(async (assignment) => {
      const submissions = await Submission.find({ assignment: assignment._id });
      const grades = submissions.filter(s => s.grade !== null).map(s => s.grade);
      
      return {
        _id: assignment._id,
        title: assignment.title,
        dueDate: assignment.dueDate || assignment.deadline,
        maxMarks: assignment.maxMarks,
        submissionCount: submissions.length,
        gradedCount: grades.length,
        avgGrade: grades.length > 0 ? Math.round(grades.reduce((a, b) => a + b, 0) / grades.length) : 0,
        highestGrade: grades.length > 0 ? Math.max(...grades) : 0,
        lowestGrade: grades.length > 0 ? Math.min(...grades) : 0
      };
    }));
    
    // Top performers
    const topPerformers = studentAttendance
      .sort((a, b) => b.percentage - a.percentage)
      .slice(0, 5);
    
    // Defaulters
    const defaulters = await Attendance.getDefaulters(courseId, 75);
    
    res.json({
      course: {
        _id: course._id,
        title: course.title,
        code: course.code,
        studentCount: course.students?.length || 0
      },
      attendanceSummary,
      studentAttendance: studentAttendance.sort((a, b) => b.percentage - a.percentage),
      assignmentStats,
      topPerformers,
      defaulters,
      overview: {
        avgAttendance: studentAttendance.length > 0
          ? Math.round(studentAttendance.reduce((sum, s) => sum + s.percentage, 0) / studentAttendance.length)
          : 0,
        totalAssignments: assignments.length,
        avgAssignmentGrade: assignmentStats.length > 0
          ? Math.round(assignmentStats.reduce((sum, a) => sum + a.avgGrade, 0) / assignmentStats.length)
          : 0
      }
    });
  } catch (err) {
    console.error('getCourseAnalytics error:', err);
    res.status(500).json({ error: err.message });
  }
};

module.exports = exports;
