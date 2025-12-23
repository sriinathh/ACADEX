const User = require('../models/User');
const Course = require('../models/Course');
const Event = require('../models/Event');
const Exam = require('../models/Exam');
const HallTicket = require('../models/HallTicket');
const Notification = require('../models/Notification');
const SeatingAllocation = require('../models/SeatingAllocation');
const Performance = require('../models/Performance');
const Assignment = require('../models/Assignment');
const CommunityPost = require('../models/CommunityPost');
const Payment = require('../models/Payment');

// Get Student Progress (Gamification: Streak, XP, Level, Badges)
exports.getProgress = async (req, res) => {
  try {
    const student = await User.findById(req.user.id).select('streak xp level badges leaderboardPoints');
    
    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }

    // Calculate level based on XP
    let level = 'Bronze Scholar';
    if (student.xp >= 1000) level = 'Platinum Scholar';
    else if (student.xp >= 500) level = 'Gold Scholar';
    else if (student.xp >= 250) level = 'Silver Scholar';

    res.json({
      streak: student.streak || 0,
      xp: student.xp || 0,
      level: student.level || level,
      badges: student.badges || [],
      points: student.leaderboardPoints || 0
    });
  } catch (err) {
    res.status(500).json({ message: "Error fetching progress", error: err.message });
  }
};

// Get Student Dashboard Summary
exports.getDashboard = async (req, res) => {
  try {
    const student = await User.findById(req.user.id).select('-passwordHash');
    
    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }

    const dashboard = {
      name: student.name,
      rollNo: student.rollNo,
      branch: student.department,
      year: student.class,
      attendance: student.attendance || 0,
      credits: student.credits || 0,
      gpa: student.gpa || 0
    };

    res.json(dashboard);
  } catch (err) {
    res.status(500).json({ message: "Error fetching dashboard", error: err.message });
  }
};

// Get Upcoming Exams
exports.getUpcomingExams = async (req, res) => {
  try {
    const exams = await Exam.find({
      date: { $gte: new Date() }
    })
    .populate('course', 'name code')
    .sort({ date: 1 })
    .limit(5);

    const formattedExams = exams.map(exam => {
      const daysLeft = Math.ceil((new Date(exam.date) - new Date()) / (1000 * 60 * 60 * 24));
      return {
        id: exam._id,
        name: exam.name,
        course: exam.course?.name || 'N/A',
        date: exam.date,
        daysLeft
      };
    });

    res.json(formattedExams);
  } catch (err) {
    res.status(500).json({ message: "Error fetching exams", error: err.message });
  }
};

// Get Assignments
exports.getAssignments = async (req, res) => {
  try {
    const assignments = await Assignment.find({
      dueDate: { $gte: new Date() }
    })
    .populate('course', 'name code')
    .sort({ dueDate: 1 })
    .limit(5);

    const formattedAssignments = assignments.map(assignment => {
      const submission = assignment.submissions.find(s => s.student.toString() === req.user.id);
      return {
        id: assignment._id,
        title: assignment.title,
        subject: assignment.course?.name || 'N/A',
        dueDate: assignment.dueDate,
        submitted: !!submission
      };
    });

    res.json(formattedAssignments);
  } catch (err) {
    res.status(500).json({ message: "Error fetching assignments", error: err.message });
  }
};

// Get Performance with ML Insights
exports.getPerformance = async (req, res) => {
  try {
    const student = await User.findById(req.user.id);
    
    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }

    let performance = await Performance.findOne({ student: req.user.id });

    if (!performance) {
      // Create initial performance record with ML prediction
      const attendance = student.attendance || 75;
      const gpa = student.gpa || 7.0;
      
      // Simple ML prediction: predictedG3 = (attendance/10) + (gpa * 1.5)
      const predictedG3 = (attendance / 10) + (gpa * 1.5);
      
      // Determine risk level
      let risk_level = 'LOW';
      if (attendance < 75 || gpa < 6.0) {
        risk_level = 'HIGH';
      } else if (attendance < 85 || gpa < 7.5) {
        risk_level = 'MEDIUM';
      }

      // Generate recommendation
      let recommendation = '';
      if (risk_level === 'HIGH') {
        recommendation = 'Focus on improving attendance and academic performance. Schedule meetings with faculty advisors.';
      } else if (risk_level === 'MEDIUM') {
        recommendation = 'Maintain current performance. Consider extra study sessions for challenging subjects.';
      } else {
        recommendation = 'Excellent performance! Keep up the good work and consider peer mentoring opportunities.';
      }

      performance = new Performance({
        student: req.user.id,
        studyTime: 0,
        failures: 0,
        absences: Math.round((100 - attendance) * 0.5),
        G1: Math.round(gpa * 2),
        G2: Math.round(gpa * 2),
        predictedG3: Math.round(predictedG3 * 2),
        risk_level,
        recommendation
      });

      await performance.save();
    }

    res.json({
      predictedGrade: performance.predictedG3,
      riskLevel: performance.risk_level,
      recommendation: performance.recommendation
    });
  } catch (err) {
    res.status(500).json({ message: "Error fetching performance", error: err.message });
  }
};

// Get Notifications
exports.getNotifications = async (req, res) => {
  try {
    const notifications = await Notification.find({
      user: req.user.id
    })
    .sort({ createdAt: -1 })
    .limit(10);

    res.json(notifications);
  } catch (err) {
    res.status(500).json({ message: "Error fetching notifications", error: err.message });
  }
};

// Get Hall Ticket - REAL DATA with payment validation
exports.getHallTicket = async (req, res) => {
  try {
    const { examId } = req.query;
    
    // If examId is provided, get specific hall ticket
    if (examId) {
      const hallTicket = await HallTicket.findOne({
        studentId: req.user.id,
        examId
      })
      .populate('examId', 'title examDate startTime endTime duration courseName')
      .populate('studentId', 'name rollNo department semester profilePic');
      
      if (!hallTicket) {
        return res.status(404).json({ 
          success: false,
          message: "Hall ticket not found for this exam" 
        });
      }
      
      // Check payment status
      const payment = await Payment.findOne({ 
        studentId: req.user.id, 
        examId,
        status: 'PAID'
      });
      
      if (!payment) {
        return res.status(403).json({
          success: false,
          message: "Hall ticket not available. Exam fee payment required."
        });
      }
      
      return res.json({
        success: true,
        hallTicket: {
          id: hallTicket._id,
          studentName: hallTicket.studentName,
          rollNo: hallTicket.rollNo,
          examTitle: hallTicket.examTitle,
          examDate: hallTicket.examDate,
          startTime: hallTicket.startTime,
          endTime: hallTicket.endTime,
          hallId: hallTicket.hallId,
          roomNumber: hallTicket.roomNumber,
          building: hallTicket.building,
          benchNumber: hallTicket.benchNumber,
          seatNumber: hallTicket.seatNumber,
          qrCode: hallTicket.qrCodeUrl,
          qrData: hallTicket.qrData,
          status: hallTicket.status,
          generatedAt: hallTicket.generatedAt,
          department: hallTicket.studentId?.department,
          semester: hallTicket.studentId?.semester,
          profilePic: hallTicket.studentId?.profilePic
        }
      });
    }
    
    // Get all hall tickets for student
    const hallTickets = await HallTicket.find({ studentId: req.user.id })
      .populate('examId', 'title examDate startTime endTime')
      .sort({ examDate: -1 });
    
    if (!hallTickets || hallTickets.length === 0) {
      return res.json({ 
        success: true,
        hallTickets: [],
        message: "No hall tickets found" 
      });
    }
    
    res.json({
      success: true,
      hallTickets: hallTickets.map(ticket => ({
        id: ticket._id,
        examTitle: ticket.examTitle,
        examDate: ticket.examDate,
        hallId: ticket.hallId,
        seatNumber: ticket.seatNumber,
        status: ticket.status,
        qrCode: ticket.qrCodeUrl
      }))
    });
  } catch (err) {
    console.error('getHallTicket error:', err);
    res.status(500).json({ 
      success: false,
      message: "Error fetching hall ticket", 
      error: err.message 
    });
  }
};

// Get Seating Allocation - REAL DATA with payment validation
exports.getSeating = async (req, res) => {
  try {
    const { examId } = req.query;
    
    // If examId is provided, get specific seating
    if (examId) {
      const seating = await SeatingAllocation.findOne({
        studentId: req.user.id,
        examId
      })
      .populate('examId', 'title examDate startTime endTime')
      .populate('studentId', 'name rollNo department');
      
      if (!seating) {
        return res.status(404).json({ 
          success: false,
          message: "No seating allocation found for this exam" 
        });
      }
      
      // Check payment status
      const payment = await Payment.findOne({ 
        studentId: req.user.id, 
        examId,
        status: 'PAID'
      });
      
      if (!payment) {
        return res.status(403).json({
          success: false,
          message: "Seating not available. Exam fee payment required."
        });
      }
      
      return res.json({
        success: true,
        seating: {
          examTitle: seating.examId?.title,
          examDate: seating.examId?.examDate,
          roomNumber: seating.roomNumber,
          building: seating.building,
          benchNumber: seating.benchNumber,
          seatNumber: seating.seatNumber,
          floor: seating.floor,
          studentName: seating.studentName,
          rollNo: seating.rollNo
        }
      });
    }
    
    // Get all seatings for student
    const seatings = await SeatingAllocation.find({ studentId: req.user.id })
      .populate('examId', 'title examDate')
      .sort({ createdAt: -1 });
    
    if (!seatings || seatings.length === 0) {
      return res.json({ 
        success: true,
        seatings: [],
        message: "No seating allocations found" 
      });
    }
    
    res.json({
      success: true,
      seatings: seatings.map(seat => ({
        examTitle: seat.examId?.title,
        examDate: seat.examId?.examDate,
        roomNumber: seat.roomNumber,
        benchNumber: seat.benchNumber,
        seatNumber: seat.seatNumber
      }))
    });
  } catch (err) {
    console.error('getSeating error:', err);
    res.status(500).json({ 
      success: false,
      message: "Error fetching seating", 
      error: err.message 
    });
  }
};

// Get Leaderboard
exports.getLeaderboard = async (req, res) => {
  try {
    const currentStudent = await User.findById(req.user.id);
    
    const topStudents = await User.find({
      roles: 'student',
      leaderboardPoints: { $exists: true }
    })
    .select('name rollNo leaderboardPoints badges')
    .sort({ leaderboardPoints: -1 })
    .limit(10);

    const formattedLeaderboard = topStudents.map((student, index) => ({
      rank: index + 1,
      name: student.name,
      rollNo: student.rollNo,
      points: student.leaderboardPoints || 0,
      badges: student.badges || []
    }));

    // Find current student's rank
    const allStudents = await User.find({ roles: 'student' })
      .select('leaderboardPoints')
      .sort({ leaderboardPoints: -1 });
    
    const studentRank = allStudents.findIndex(s => s._id.toString() === req.user.id) + 1;

    res.json({
      leaderboard: formattedLeaderboard,
      myRank: studentRank,
      myPoints: currentStudent.leaderboardPoints || 0,
      myBadges: currentStudent.badges || []
    });
  } catch (err) {
    res.status(500).json({ message: "Error fetching leaderboard", error: err.message });
  }
};

// Get AI Study Plan
exports.getStudyPlan = async (req, res) => {
  try {
    const student = await User.findById(req.user.id);
    const courses = await Course.find({ students: req.user.id });

    // AI-generated study schedule based on performance
    const schedule = {
      Monday: courses[0] ? `${courses[0].name} - 2 hours` : 'Free study',
      Tuesday: courses[1] ? `${courses[1].name} - 2 hours` : 'Free study',
      Wednesday: courses[2] ? `${courses[2].name} - 2 hours` : 'Free study',
      Thursday: 'Revision - 3 hours',
      Friday: 'Practice tests - 2 hours',
      Saturday: 'Project work - 4 hours',
      Sunday: 'Rest & light reading - 1 hour'
    };

    res.json({ schedule });
  } catch (err) {
    res.status(500).json({ message: "Error generating study plan", error: err.message });
  }
};

// Get Student Courses
exports.getMyCourses = async (req, res) => {
  try {
    const courses = await Course.find({
      students: req.user.id
    }).select('name code credits instructor');
    if (!courses || courses.length === 0) {
      // In development, return sample courses so frontend has content
      if (process.env.NODE_ENV !== 'production') {
        const sample = [
          { id: 'c_dev_1', name: 'Intro to Algorithms', code: 'CS101', credits: 4, instructor: 'Prof. Ada', progress: 12, videos: [{title:'Sorting'}, {title:'Searching'}], quizzes: [{_id:'q_dev_1'}] },
          { id: 'c_dev_2', name: 'Database Systems', code: 'CS202', credits: 3, instructor: 'Prof. Edgar', progress: 34, videos: [{title:'SQL Basics'}], quizzes: [{_id:'q_dev_2'}] },
        ];
        return res.json(sample);
      }

      return res.json([]);
    }

    const formattedCourses = courses.map(course => ({
      id: course._id,
      name: course.name,
      code: course.code,
      credits: course.credits,
      instructor: course.instructor,
      progress: Math.floor(Math.random() * 100) // Placeholder for actual progress tracking
    }));

    res.json(formattedCourses);
  } catch (err) {
    res.status(500).json({ message: "Error fetching courses", error: err.message });
  }
};

// Get Student Profile
exports.getProfile = async (req, res) => {
  try {
    console.log('=== BACKEND: Get Profile Request ===');
    console.log('User ID:', req.user.id);
    
    const student = await User.findById(req.user.id).select('-passwordHash');
    
    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }
    
    console.log('=== BACKEND: Profile Retrieved ===');
    console.log('Student:', student.name, student.email);
    
    // Format response to match frontend expectations
    const response = {
      _id: student._id,
      name: student.name,
      email: student.email,
      rollNo: student.rollNo || '',
      branch: student.department || '',
      semester: student.semester || '',
      year: student.class || '',
      class: student.className || '',
      profilePicture: student.profilePic || '',
      profilePic: student.profilePic || '',
      eligibilityStatus: student.eligibilityStatus || 'ELIGIBLE',
      attendance: student.attendance || 75,
      credits: student.credits || 0,
      gpa: student.gpa || 0
    };
    
    res.json(response);
  } catch (err) {
    console.error('=== BACKEND: Get Profile Error ===', err);
    res.status(500).json({ message: "Error fetching profile", error: err.message });
  }
};

// Update Profile
// Get Single Course by ID
exports.getCourseById = async (req, res) => {
  try {
    const course = await Course.findById(req.params.courseId)
      .populate('instructor', 'name email')
      .select('name code credits instructor department semester description');

    if (!course) {
      return res.status(404).json({ message: "Course not found" });
    }

    // Calculate progress (placeholder - you can enhance this)
    const progress = Math.floor(Math.random() * 100);

    res.json({
      _id: course._id,
      name: course.name,
      code: course.code,
      credits: course.credits,
      faculty: course.instructor?.name || 'TBA',
      department: course.department || 'Computer Science',
      semester: course.semester || 'Current',
      description: course.description || 'Course description coming soon.',
      progress
    });
  } catch (err) {
    res.status(500).json({ message: "Error fetching course", error: err.message });
  }
};

exports.updateProfile = async (req, res) => {
  try {
    const { 
      name, 
      email,
      rollNo, 
      branch, 
      semester, 
      year, 
      class: className,
      profilePic,
      profilePicture 
      , attendance, gpa
    } = req.body;
    
    console.log('=== BACKEND: Update Profile Request ===');
    console.log('Request body:', req.body);
    
    const updateData = {};
    
    // Update all provided fields
    if (name) updateData.name = name;
    if (email) updateData.email = email;
    if (rollNo) updateData.rollNo = rollNo;
    if (branch) updateData.department = branch; // Map branch to department field
    if (semester) updateData.semester = semester;
    if (year) updateData.class = year; // Map year to class field
    if (className) updateData.className = className;
    // allow attendance and gpa updates from student profile
    if (typeof attendance !== 'undefined') {
      const attNum = Number(attendance);
      if (!Number.isNaN(attNum) && attNum >= 0 && attNum <= 100) updateData.attendance = attNum;
    }
    if (typeof gpa !== 'undefined') {
      const gpaNum = Number(gpa);
      if (!Number.isNaN(gpaNum) && gpaNum >= 0 && gpaNum <= 10) updateData.gpa = gpaNum;
    }
    
    // Handle profile picture (support both profilePic and profilePicture)
    if (profilePic) updateData.profilePic = profilePic;
    if (profilePicture) updateData.profilePic = profilePicture;
    
    console.log('Update data:', updateData);

    const student = await User.findByIdAndUpdate(
      req.user.id,
      updateData,
      { new: true, runValidators: true }
    ).select('-passwordHash');
    
    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }
    
    console.log('=== BACKEND: Profile Updated Successfully ===');
    console.log('Updated student:', student.name, student.email);

    // Format response to match frontend expectations
    const response = {
      _id: student._id,
      name: student.name,
      email: student.email,
      rollNo: student.rollNo,
      branch: student.department,
      semester: student.semester,
      year: student.class,
      class: student.className,
      profilePicture: student.profilePic,
      profilePic: student.profilePic
    };
    
    res.json(response);
  } catch (err) {
    console.error('=== BACKEND: Profile Update Error ===', err);
    res.status(500).json({ message: "Error updating profile", error: err.message });
  }
};

// Get Payment Status for Student - REAL DATA
exports.getPaymentStatus = async (req, res) => {
  try {
    const { examId } = req.query;
    
    if (!examId) {
      return res.status(400).json({ 
        success: false,
        message: "examId required" 
      });
    }
    
    // Get exam details
    const exam = await Exam.findById(examId);
    
    if (!exam) {
      return res.status(404).json({ 
        success: false,
        message: "Exam not found" 
      });
    }
    
    // Get payment status
    const payment = await Payment.findOne({ 
      studentId: req.user.id, 
      examId 
    }).sort({ createdAt: -1 });
    
    if (!payment) {
      return res.json({
        success: true,
        hasPaid: false,
        status: 'NOT_INITIATED',
        message: 'Payment not initiated',
        exam: {
          title: exam.title,
          examDate: exam.examDate,
          amount: exam.examFeeAmount,
          paymentRequired: exam.paymentRequired
        }
      });
    }
    
    return res.json({
      success: true,
      hasPaid: payment.status === 'PAID',
      status: payment.status,
      payment: {
        id: payment._id,
        amount: payment.amount,
        currency: payment.currency,
        status: payment.status,
        paidAt: payment.paidAt,
        razorpayOrderId: payment.razorpayOrderId,
        razorpayPaymentId: payment.razorpayPaymentId,
        failureReason: payment.failureReason
      },
      exam: {
        title: exam.title,
        examDate: exam.examDate,
        amount: exam.examFeeAmount
      }
    });
    
  } catch (err) {
    console.error('getPaymentStatus error:', err);
    res.status(500).json({ 
      success: false,
      message: "Error fetching payment status", 
      error: err.message 
    });
  }
};

// Get Notes uploaded by faculty
exports.getNotes = async (req, res) => {
  try {
    const Note = require('../models/Note');
    const CourseNotes = require('../models/CourseNotes');
    
    // Get all notes (faculty uploaded)
    const notes = await Note.find({})
      .populate('course', 'title code')
      .populate('uploadedBy', 'name')
      .sort({ createdAt: -1 })
      .limit(50);
    
    // Also check CourseNotes model
    let courseNotes = [];
    try {
      courseNotes = await CourseNotes.find({})
        .populate('courseId', 'title code')
        .populate('uploadedBy', 'name')
        .sort({ createdAt: -1 })
        .limit(50);
    } catch (e) {
      // CourseNotes model may not exist
    }
    
    const formattedNotes = notes.map(note => ({
      _id: note._id,
      title: note.title,
      description: note.description,
      subject: note.course?.title || note.subject || 'General',
      courseCode: note.course?.code,
      fileUrl: note.fileUrl,
      unit: note.unit,
      uploadedBy: note.uploadedBy?.name || 'Faculty',
      createdAt: note.createdAt
    }));
    
    const formattedCourseNotes = courseNotes.map(note => ({
      _id: note._id,
      title: note.title,
      description: note.description,
      subject: note.courseId?.title || note.subject || 'General',
      courseCode: note.courseId?.code,
      fileUrl: note.fileUrl,
      unit: note.unit,
      uploadedBy: note.uploadedBy?.name || 'Faculty',
      createdAt: note.createdAt
    }));
    
    res.json([...formattedNotes, ...formattedCourseNotes]);
  } catch (err) {
    console.error('getNotes error:', err);
    res.status(500).json({ message: "Error fetching notes", error: err.message });
  }
};

// Get Student Attendance
exports.getAttendance = async (req, res) => {
  try {
    const Attendance = require('../models/Attendance');
    
    // Get attendance records for this student
    const attendance = await Attendance.find({ student: req.user.id })
      .populate('course', 'title code')
      .sort({ date: -1 })
      .limit(100);
    
    // Calculate attendance summary
    const summary = {};
    attendance.forEach(record => {
      const courseId = record.course?._id?.toString() || 'unknown';
      if (!summary[courseId]) {
        summary[courseId] = {
          course: record.course?.title || 'Unknown Course',
          courseCode: record.course?.code,
          present: 0,
          absent: 0,
          total: 0
        };
      }
      summary[courseId].total++;
      if (record.status === 'present') {
        summary[courseId].present++;
      } else {
        summary[courseId].absent++;
      }
    });
    
    // Calculate percentages
    const attendanceSummary = Object.values(summary).map(s => ({
      ...s,
      percentage: s.total > 0 ? Math.round((s.present / s.total) * 100) : 0
    }));
    
    // Overall attendance
    const totalPresent = attendanceSummary.reduce((acc, s) => acc + s.present, 0);
    const totalClasses = attendanceSummary.reduce((acc, s) => acc + s.total, 0);
    const overallPercentage = totalClasses > 0 ? Math.round((totalPresent / totalClasses) * 100) : 0;
    
    res.json({
      records: attendance.map(a => ({
        _id: a._id,
        course: a.course?.title,
        courseCode: a.course?.code,
        date: a.date,
        status: a.status
      })),
      summary: attendanceSummary,
      overall: {
        present: totalPresent,
        total: totalClasses,
        percentage: overallPercentage
      }
    });
  } catch (err) {
    console.error('getAttendance error:', err);
    res.status(500).json({ message: "Error fetching attendance", error: err.message });
  }
};

// Get Student Certificates
exports.getCertificates = async (req, res) => {
  try {
    const Certificate = require('../models/Certificate');
    
    const certificates = await Certificate.find({ student: req.user.id })
      .populate('course', 'title code')
      .sort({ issuedAt: -1 });
    
    res.json(certificates.map(cert => ({
      _id: cert._id,
      title: cert.title || cert.course?.title,
      type: cert.type || 'course_completion',
      course: cert.course?.title,
      issuedAt: cert.issuedAt || cert.createdAt,
      certificateNumber: cert.certificateNumber,
      downloadUrl: cert.downloadUrl || `/api/certificates/${cert._id}/download`
    })));
  } catch (err) {
    console.error('getCertificates error:', err);
    res.status(500).json({ message: "Error fetching certificates", error: err.message });
  }
};

// Get Video Lectures
exports.getVideoLectures = async (req, res) => {
  try {
    const LiveClass = require('../models/LiveClass');
    
    // Get completed live classes (recordings) and any video content
    const videos = await LiveClass.find({ 
      $or: [
        { status: 'completed' },
        { recordingUrl: { $exists: true, $ne: null } }
      ]
    })
    .populate('faculty', 'name')
    .sort({ scheduledDate: -1 })
    .limit(50);
    
    // Also include some sample video content if no recordings
    const videoList = videos.map(v => ({
      _id: v._id,
      title: v.title || v.subject,
      subject: v.subject,
      description: v.description,
      faculty: v.faculty?.name || v.facultyName,
      videoUrl: v.recordingUrl || v.meetingLink,
      thumbnailUrl: v.thumbnailUrl,
      duration: v.duration || 60,
      scheduledDate: v.scheduledDate,
      topics: v.topics || [],
      completed: false,
      quiz: v.hasQuiz || false
    }));
    
    // Add some sample educational videos if list is empty
    if (videoList.length === 0) {
      const sampleVideos = [
        {
          _id: 'sample1',
          title: 'Introduction to Data Structures',
          subject: 'Data Structures',
          description: 'Learn the basics of data structures including arrays, linked lists, and stacks.',
          faculty: 'Prof. Smith',
          videoUrl: 'https://www.youtube.com/embed/RBSGKlAvoiM',
          duration: 45,
          topics: ['Arrays', 'Linked Lists', 'Stacks'],
          completed: false,
          quiz: true
        },
        {
          _id: 'sample2',
          title: 'Database Management Systems',
          subject: 'DBMS',
          description: 'Understanding relational databases and SQL fundamentals.',
          faculty: 'Prof. Johnson',
          videoUrl: 'https://www.youtube.com/embed/HXV3zeQKqGY',
          duration: 60,
          topics: ['SQL', 'Normalization', 'ER Diagrams'],
          completed: false,
          quiz: true
        },
        {
          _id: 'sample3',
          title: 'Operating System Concepts',
          subject: 'Operating Systems',
          description: 'Process scheduling, memory management, and file systems.',
          faculty: 'Prof. Davis',
          videoUrl: 'https://www.youtube.com/embed/26QPDBe-NB8',
          duration: 55,
          topics: ['Processes', 'Memory', 'File Systems'],
          completed: false,
          quiz: true
        }
      ];
      return res.json(sampleVideos);
    }
    
    res.json(videoList);
  } catch (err) {
    console.error('getVideoLectures error:', err);
    res.status(500).json({ message: "Error fetching videos", error: err.message });
  }
};

// Mark Video as Complete
exports.markVideoComplete = async (req, res) => {
  try {
    const { videoId } = req.params;
    
    // Update user's completed videos (store in user document or separate collection)
    const user = await User.findById(req.user.id);
    if (!user.completedVideos) user.completedVideos = [];
    
    if (!user.completedVideos.includes(videoId)) {
      user.completedVideos.push(videoId);
      user.xp = (user.xp || 0) + 10; // Award XP for completing video
      await user.save();
    }
    
    res.json({ success: true, message: 'Video marked as complete', xp: user.xp });
  } catch (err) {
    console.error('markVideoComplete error:', err);
    res.status(500).json({ message: "Error marking video complete", error: err.message });
  }
};

// Get Video Quiz
exports.getVideoQuiz = async (req, res) => {
  try {
    const { videoId } = req.params;
    
    // Generate sample quiz questions for video
    const quiz = {
      videoId,
      title: 'Video Quiz',
      questions: [
        {
          _id: 'q1',
          question: 'What is the time complexity of binary search?',
          options: ['O(n)', 'O(log n)', 'O(n²)', 'O(1)'],
          correctAnswer: 1
        },
        {
          _id: 'q2',
          question: 'Which data structure uses LIFO principle?',
          options: ['Queue', 'Stack', 'Array', 'Tree'],
          correctAnswer: 1
        },
        {
          _id: 'q3',
          question: 'What is the purpose of normalization in databases?',
          options: ['Increase redundancy', 'Reduce redundancy', 'Increase speed', 'Add more tables'],
          correctAnswer: 1
        }
      ],
      passingScore: 60,
      duration: 10 // minutes
    };
    
    res.json(quiz);
  } catch (err) {
    console.error('getVideoQuiz error:', err);
    res.status(500).json({ message: "Error fetching quiz", error: err.message });
  }
};

// Submit Video Quiz
exports.submitVideoQuiz = async (req, res) => {
  try {
    const { videoId } = req.params;
    const { answers } = req.body;
    
    // Calculate score (simplified)
    const correctAnswers = { q1: 1, q2: 1, q3: 1 };
    let score = 0;
    let total = Object.keys(correctAnswers).length;
    
    Object.keys(answers || {}).forEach(qId => {
      if (correctAnswers[qId] === answers[qId]) {
        score++;
      }
    });
    
    const percentage = Math.round((score / total) * 100);
    const passed = percentage >= 60;
    
    // Award XP and potentially certificate
    const user = await User.findById(req.user.id);
    if (passed) {
      user.xp = (user.xp || 0) + 25;
      if (!user.quizzesPassed) user.quizzesPassed = [];
      if (!user.quizzesPassed.includes(videoId)) {
        user.quizzesPassed.push(videoId);
      }
      await user.save();
    }
    
    res.json({
      success: true,
      score,
      total,
      percentage,
      passed,
      xp: passed ? 25 : 0,
      message: passed ? 'Congratulations! You passed the quiz!' : 'Keep practicing and try again!'
    });
  } catch (err) {
    console.error('submitVideoQuiz error:', err);
    res.status(500).json({ message: "Error submitting quiz", error: err.message });
  }
};
