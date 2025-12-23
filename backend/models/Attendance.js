const mongoose = require('mongoose');

// Individual student attendance record for detailed tracking
const studentAttendanceRecordSchema = new mongoose.Schema({
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  rollNo: { type: String },
  status: { type: String, enum: ['present', 'absent', 'late', 'excused'], default: 'absent' },
  markedAt: { type: Date, default: Date.now },
  remarks: { type: String }
}, { _id: false });

const attendanceSchema = new mongoose.Schema({
  course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
  date: { type: Date, required: true },
  // Legacy field - keeping for backward compatibility
  present: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  // New detailed records
  records: [studentAttendanceRecordSchema],
  markedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  // Upload source tracking
  uploadSource: { type: String, enum: ['manual', 'csv', 'pdf', 'auto'], default: 'manual' },
  uploadFileName: { type: String },
  // Summary stats (computed)
  totalStudents: { type: Number, default: 0 },
  presentCount: { type: Number, default: 0 },
  absentCount: { type: Number, default: 0 },
  lateCount: { type: Number, default: 0 }
}, { timestamps: true });

// Compound index for efficient queries
attendanceSchema.index({ course: 1, date: 1 }, { unique: true });
attendanceSchema.index({ course: 1, 'records.studentId': 1 });

// Pre-save hook to compute summary stats
attendanceSchema.pre('save', function(next) {
  if (this.records && this.records.length > 0) {
    this.totalStudents = this.records.length;
    this.presentCount = this.records.filter(r => r.status === 'present' || r.status === 'late').length;
    this.absentCount = this.records.filter(r => r.status === 'absent').length;
    this.lateCount = this.records.filter(r => r.status === 'late').length;
    
    // Sync with legacy present array
    this.present = this.records
      .filter(r => r.status === 'present' || r.status === 'late')
      .map(r => r.studentId);
  } else if (this.present && this.present.length > 0) {
    // If using legacy format, compute from present array
    this.presentCount = this.present.length;
  }
  next();
});

// Static method to get attendance percentage for a student in a course
attendanceSchema.statics.getStudentAttendance = async function(studentId, courseId) {
  const records = await this.find({ 
    course: courseId,
    $or: [
      { present: studentId },
      { 'records.studentId': studentId }
    ]
  });
  
  if (records.length === 0) return { percentage: 0, present: 0, total: 0 };
  
  let presentCount = 0;
  records.forEach(record => {
    if (record.records && record.records.length > 0) {
      const studentRecord = record.records.find(r => 
        r.studentId.toString() === studentId.toString()
      );
      if (studentRecord && (studentRecord.status === 'present' || studentRecord.status === 'late')) {
        presentCount++;
      }
    } else if (record.present.map(p => p.toString()).includes(studentId.toString())) {
      presentCount++;
    }
  });
  
  return {
    percentage: Math.round((presentCount / records.length) * 100),
    present: presentCount,
    total: records.length
  };
};

// Static method to get defaulters list (students below threshold)
attendanceSchema.statics.getDefaulters = async function(courseId, threshold = 75) {
  const Course = mongoose.model('Course');
  const course = await Course.findById(courseId).populate('students', 'name email rollNo');
  
  if (!course || !course.students) return [];
  
  const defaulters = [];
  
  for (const student of course.students) {
    const attendance = await this.getStudentAttendance(student._id, courseId);
    if (attendance.percentage < threshold) {
      defaulters.push({
        student: {
          _id: student._id,
          name: student.name,
          email: student.email,
          rollNo: student.rollNo
        },
        attendance: attendance.percentage,
        present: attendance.present,
        total: attendance.total,
        shortage: threshold - attendance.percentage
      });
    }
  }
  
  return defaulters.sort((a, b) => a.attendance - b.attendance);
};

// Static method to get course attendance summary
attendanceSchema.statics.getCourseSummary = async function(courseId, startDate, endDate) {
  const query = { course: courseId };
  if (startDate) query.date = { $gte: new Date(startDate) };
  if (endDate) query.date = { ...query.date, $lte: new Date(endDate) };
  
  const records = await this.find(query).sort({ date: 1 });
  
  return {
    totalClasses: records.length,
    records: records.map(r => ({
      date: r.date,
      present: r.presentCount || r.present?.length || 0,
      total: r.totalStudents || 0,
      percentage: r.totalStudents ? Math.round((r.presentCount / r.totalStudents) * 100) : 0
    }))
  };
};

module.exports = mongoose.model('Attendance', attendanceSchema);
