const User = require('../models/User');
const Event = require('../models/Event');
const Exam = require('../models/Exam');
const Course = require('../models/Course');

// Return pending approvals (events awaiting action)
exports.getApprovals = async (req, res) => {
  try {
    const items = await Event.find({ status: 'Pending' }).sort({ date: -1 }).limit(50).populate('createdBy', 'name email');
    return res.json({ success: true, approvals: items });
  } catch (err) {
    console.error('getApprovals', err);
    return res.status(500).json({ success: false, message: err.message });
  }
};

exports.approveEvent = async (req, res) => {
  try {
    const id = req.params.id;
    const ev = await Event.findById(id);
    if (!ev) return res.status(404).json({ success: false, message: 'Event not found' });
    ev.status = 'Approved';
    ev.approvedBy = req.user.id;
    await ev.save();
    return res.json({ success: true, event: ev });
  } catch (err) {
    console.error('approveEvent', err);
    return res.status(500).json({ success: false, message: err.message });
  }
};

exports.rejectEvent = async (req, res) => {
  try {
    const id = req.params.id;
    const { reason } = req.body || {};
    const ev = await Event.findById(id);
    if (!ev) return res.status(404).json({ success: false, message: 'Event not found' });
    ev.status = 'Rejected';
    ev.rejectionReason = reason || 'Rejected by admin';
    ev.approvedBy = req.user.id;
    await ev.save();
    return res.json({ success: true, event: ev });
  } catch (err) {
    console.error('rejectEvent', err);
    return res.status(500).json({ success: false, message: err.message });
  }
};

// Staff directory: list faculty and admins
exports.getStaffDirectory = async (req, res) => {
  try {
    const users = await User.find({ roles: { $in: ['faculty', 'admin', 'eventManager', 'organizer'] } }).select('name email department profilePic roles').limit(200).lean();
    return res.json({ success: true, staff: users });
  } catch (err) {
    console.error('getStaffDirectory', err);
    return res.status(500).json({ success: false, message: err.message });
  }
};

// Badges: return badge counts and top badge holders
exports.getBadges = async (req, res) => {
  try {
    // Aggregate distinct badges and top users by number of badges
    const agg = await User.aggregate([
      { $project: { name: 1, email: 1, badges: 1 } },
      { $unwind: { path: '$badges', preserveNullAndEmptyArrays: true } },
      { $group: { _id: '$badges', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]).exec();

    const topUsers = await User.find({ badges: { $exists: true, $ne: [] } }).select('name email badges leaderboardPoints').sort({ leaderboardPoints: -1 }).limit(10).lean();

    return res.json({ success: true, badges: agg.filter(a => a._id).map(a => ({ badge: a._id, count: a.count })), topHolders: topUsers });
  } catch (err) {
    console.error('getBadges', err);
    return res.status(500).json({ success: false, message: err.message });
  }
};

// Leaderboard: top students by leaderboardPoints
exports.getLeaderboard = async (req, res) => {
  try {
    const top = await User.find({ roles: { $in: ['student'] } }).select('name email leaderboardPoints badges gpa').sort({ leaderboardPoints: -1 }).limit(50).lean();
    return res.json({ success: true, leaderboard: top });
  } catch (err) {
    console.error('getLeaderboard', err);
    return res.status(500).json({ success: false, message: err.message });
  }
};

// Analytics: simple aggregates
exports.getAnalytics = async (req, res) => {
  try {
    const coursesCount = await Course.countDocuments();
    const studentsCount = await User.countDocuments({ roles: 'student' });
    const avgGpaAgg = await User.aggregate([{ $match: { roles: 'student' } }, { $group: { _id: null, avgGpa: { $avg: '$gpa' } } }]);
    const upcomingExams = await Exam.countDocuments({ date: { $gte: new Date() } });
    return res.json({ success: true, stats: { coursesCount, studentsCount, avgGpa: (avgGpaAgg[0] && avgGpaAgg[0].avgGpa) || 0, upcomingExams } });
  } catch (err) {
    console.error('getAnalytics', err);
    return res.status(500).json({ success: false, message: err.message });
  }
};

// Profile GET/PUT
exports.getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-passwordHash').lean();
    return res.json({ success: true, user });
  } catch (err) {
    console.error('getProfile', err);
    return res.status(500).json({ success: false, message: err.message });
  }
};

exports.updateProfile = async (req, res) => {
  try {
    const updates = {};
    const allowed = ['name', 'department', 'dob', 'class', 'rollNo'];
    allowed.forEach((k) => { if (req.body[k] !== undefined) updates[k] = req.body[k]; });
    const user = await User.findByIdAndUpdate(req.user.id, updates, { new: true }).select('-passwordHash');
    return res.json({ success: true, user });
  } catch (err) {
    console.error('updateProfile', err);
    return res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = exports;
