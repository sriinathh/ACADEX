import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import axios from 'axios';
import { useAuth } from "../context/AuthContext";
import { 
  FaHome, FaBook, FaFileAlt, FaTasks, FaClipboardCheck, 
  FaUserGraduate, FaBullhorn, FaVideo, FaClipboardList,
  FaChartLine, FaUser, FaBars, FaTimes, FaSearch, FaBell,
  FaSignOutAlt, FaUpload, FaCalendar, FaBrain, FaRobot,
  FaCheckCircle, FaChalkboardTeacher, FaFileUpload, FaPlus, FaUsers
} from 'react-icons/fa';

// Faculty components (only existing files imported)
import LiveClasses from "../components/faculty/LiveClasses";
import CourseManager from "../components/faculty/CourseManager";
import UploadNotes from "../components/faculty/UploadNotes";
import AssignmentForm from "../components/faculty/AssignmentForm";
import AssignmentList from "../components/faculty/AssignmentList";
import AttendanceTable from "../components/faculty/AttendanceTable";
import AnnouncementForm from "../components/faculty/AnnouncementForm";
import ExamManager from "../components/faculty/ExamManager";
import AttendanceAnalytics from "../components/faculty/AttendanceAnalytics";
import StudentProgress from "../components/faculty/StudentProgress";
import CourseList from "../components/faculty/CourseList";
import CertificateIssuer from "../components/faculty/CertificateIssuer";
import Leaderboard from "../components/faculty/Leaderboard";
import DoubtSection from "../components/faculty/DoubtSection";
import MindMapViewer from "../components/MindMapViewer";

import SafeImg from "../components/SafeImg";

// ML Components
import { 
  SmartFacultyHeader, 
  TeachingHealthKPIs, 
  AITeachingInsights, 
  StudentRiskMonitor 
} from "../components/ml";

const API_BASE = 'http://localhost:5000/api';

const SIDEBAR_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: FaHome },
  { id: 'ai-dashboard', label: 'AI Dashboard', icon: FaBrain },
  { id: 'live-classes', label: 'Live Classes', icon: FaVideo },
  { id: 'courses', label: 'Courses', icon: FaBook },

  { id: 'assignments', label: 'Assignments', icon: FaTasks },
  { id: 'attendance', label: 'Attendance', icon: FaClipboardCheck },
  { id: 'announcements', label: 'Announcements', icon: FaBullhorn },
  { id: 'exams', label: 'Exam Management', icon: FaClipboardList },
  { id: 'mind-maps', label: 'Mind Maps', icon: FaBrain },
  { id: 'analytics', label: 'Analytics', icon: FaChartLine },
  { id: 'ai-qa', label: 'AI Q&A', icon: FaRobot },
  { id: 'profile', label: 'Profile', icon: FaUser },
];

export default function FacultyDashboardNew() {
  const { user } = useAuth();
  const [activeSection, setActiveSection] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [loading, setLoading] = useState(true);
  
  // Data states
  const [students, setStudents] = useState([]);
  const [courses, setCourses] = useState([]);
  const [recentActivity, setRecentActivity] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [liveClasses, setLiveClasses] = useState([]);
  const [analyticsOverview, setAnalyticsOverview] = useState(null);
  const [coverage, setCoverage] = useState(null);
  const [registeredStudents, setRegisteredStudents] = useState([]);
  const [selectedCourseId, setSelectedCourseId] = useState(null);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [showStudentModal, setShowStudentModal] = useState(false);
  const [facultyProfile, setFacultyProfile] = useState(null);
  const [stats, setStats] = useState({
    totalStudents: 0,
    totalCourses: 0,
    avgAttendance: 0,
    pendingAssignments: 0
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [notifications, setNotifications] = useState([]);

  // Fetch all students data
  const fetchStudents = async () => {
    try {
      const token = localStorage.getItem('token');
      // This endpoint should return all students with their profile data
      const response = await axios.get(`${API_BASE}/admin/users?role=student`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      const studentData = response.data.map(student => {
        // Validate and sanitize profile picture URL
        let profilePic = student.profilePic;
        if (profilePic) {
          // If it's a malformed base64 string, set to null
          if (profilePic.startsWith('data:') && !profilePic.includes(',')) {
            profilePic = null;
          }
          // If it's a file path, convert to full URL
          else if (profilePic && !profilePic.startsWith('http') && !profilePic.startsWith('data:')) {
            profilePic = `http://localhost:5000/${profilePic.replace(/\\/g, '/')}`;
          }
        }
        
        return {
          _id: student._id,
          name: student.name,
          email: student.email,
          rollNo: student.rollNo,
          branch: student.department || student.branch,
          semester: student.semester,
          year: student.class,
          profilePicture: profilePic,
          attendance: student.attendance || 0,
          gpa: student.gpa || 0,
          lastActive: student.updatedAt || student.createdAt
        };
      });
      
      setStudents(studentData);
      setStats(prev => ({ ...prev, totalStudents: studentData.length }));
    } catch (error) {
      console.error('Error fetching students:', error);
      // Fallback: try to get from localStorage or use sample data
      const localData = localStorage.getItem('allStudentsData');
      if (localData) {
        const parsed = JSON.parse(localData);
        setStudents(parsed);
      }
    }
  };

  // Fetch courses
  const fetchCourses = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API_BASE}/faculty/courses`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setCourses(response.data || []);
      setStats(prev => ({ ...prev, totalCourses: response.data?.length || 0 }));
    } catch (error) {
      console.error('Error fetching courses:', error);
    }
  };

  const fetchAssignments = async () => {
    try {
      const token = localStorage.getItem('token');
      const r = await axios.get(`${API_BASE}/faculty/assignments`, { headers: { Authorization: `Bearer ${token}` } });
      setAssignments(r.data || []);
      setStats(prev => ({ ...prev, pendingAssignments: r.data?.length || prev.pendingAssignments }));
    } catch (e) {
      console.debug('no assignments endpoint or empty', e?.message);
    }
  };

  const fetchAnnouncements = async () => {
    try {
      const token = localStorage.getItem('token');
      const r = await axios.get(`${API_BASE}/announcements/upcoming`, { headers: { Authorization: `Bearer ${token}` } });
      setAnnouncements(r.data || []);
    } catch (e) {
      console.debug('announcements fetch failed', e?.message);
    }
  };

  const fetchLiveClasses = async () => {
    try {
      const token = localStorage.getItem('token');
      const r = await axios.get(`${API_BASE}/faculty/live-classes`, { headers: { Authorization: `Bearer ${token}` } });
      setLiveClasses(r.data || []);
    } catch (e) {
      console.debug('live classes fetch failed', e?.message);
    }
  };

  const fetchCoverage = async () => {
    try {
      const token = localStorage.getItem('token');
      const r = await axios.get(`${API_BASE}/faculty/coverage`, { headers: { Authorization: `Bearer ${token}` } });
      setCoverage(r.data || null);
    } catch (e) {
    }
  };

  const fetchRegisteredStudents = async (courseId) => {
    if (!courseId) return setRegisteredStudents([]);
    try {
      const token = localStorage.getItem('token');
      const endpoints = [
        `${API_BASE}/courses/${courseId}/students`,
        `${API_BASE}/faculty/courses/${courseId}/students`,
        `${API_BASE}/students?course=${courseId}`
      ];
      for (const ep of endpoints) {
        try {
          const r = await axios.get(ep, { headers: { Authorization: `Bearer ${token}` } });
          if (r?.data) return setRegisteredStudents(Array.isArray(r.data) ? r.data : r.data.students || []);
        } catch (err) {
          continue;
        }
      }
    } catch (e) {
      console.debug('registered students fetch failed', e?.message);
    }
  };

  const openStudentModal = (st) => {
    setSelectedStudent(st);
    setShowStudentModal(true);
  };

  const closeStudentModal = () => {
    setSelectedStudent(null);
    setShowStudentModal(false);
  };

  const markAttendance = async (studentId, present = true) => {
    try {
      const token = localStorage.getItem('token');
      const payload = { studentId, status: present ? 'present' : 'absent', date: new Date().toISOString() };
      const endpoints = [
        `${API_BASE}/faculty/attendance/mark`,
        `${API_BASE}/attendance/mark`,
        `${API_BASE}/attendance`
      ];
      let ok = false;
      for (const ep of endpoints) {
        try {
          const res = await axios.post(ep, payload, { headers: { Authorization: `Bearer ${token}` } });
          if (res && (res.status === 200 || res.status === 201)) { ok = true; break; }
        } catch (e) { continue; }
      }
      if (ok) {
        // optimistic update: update students list attendance percentage if available
        setStudents(prev => prev.map(s => {
          if (String(s._id) === String(studentId) || String(s.id) === String(studentId)) {
            const curr = Number(s.attendance || 0);
            const updated = present ? Math.min(100, curr + 1) : Math.max(0, curr - 1);
            return { ...s, attendance: updated };
          }
          return s;
        }));
        setRegisteredStudents(prev => prev.map(s => String(s._id) === String(studentId) || String(s.id) === String(studentId) ? { ...s, attendance: (s.attendance||0) + (present?1:-1) } : s));
      }
      return ok;
    } catch (e) {
      console.error('markAttendance error', e);
      return false;
    }
  };

  const fetchFacultyProfile = async () => {
    try {
      const token = localStorage.getItem('token');
      const r = await axios.get(`${API_BASE}/faculty/profile`, { headers: { Authorization: `Bearer ${token}` } });
      setFacultyProfile(r.data || user);
    } catch (e) {
      setFacultyProfile(user);
    }
  };

  const fetchAnalyticsOverview = async () => {
    try {
      const token = localStorage.getItem('token');
      const r = await axios.get(`${API_BASE}/analytics/overview`, { headers: { Authorization: `Bearer ${token}` } });
      setAnalyticsOverview(r.data || r.data?.overview || null);
    } catch (e) {
      // silently fail
    }
  };

  // Fetch dashboard data
  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      await Promise.all([
        fetchStudents(),
        fetchCourses(),
        fetchAssignments(),
        fetchAnnouncements(),
        fetchLiveClasses(),
        fetchAnalyticsOverview(),
        fetchCoverage(),
        fetchFacultyProfile()
      ]);
      setLoading(false);
    };
    loadData();
  }, []);

  // Filter students based on search
  const filteredStudents = students.filter(student =>
    student.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    student.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    student.rollNo?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleLogout = () => {
    localStorage.clear();
    window.location.href = '/';
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-purple-50">
      {/* Top Navbar */}
      <nav className="bg-white/80 backdrop-blur-md border-b border-gray-200 sticky top-0 z-50 shadow-sm">
        <div className="px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Left: Logo & Toggle */}
            <div className="flex items-center gap-4">
              <button
                onClick={() => setSidebarOpen(!sidebarOpen)}
                className="p-2 rounded-lg text-gray-600 hover:bg-gray-100 transition-colors"
              >
                {sidebarOpen ? <FaTimes className="text-xl" /> : <FaBars className="text-xl" />}
              </button>

              <div className="flex items-center gap-3">
                <div className="hidden sm:flex items-center gap-3">
                  <img src="https://res.cloudinary.com/dfeyi8eom/image/upload/acadex_tz3ew5.jpg" alt="ACADEX" className="h-16 w-15 object-cover" />
                  <div className="hidden sm:block">
                    <h1 className="text-xl font-bold text-gray-900">ACADEX</h1>
                    <p className="text-xs text-gray-500">Faculty Portal</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Right: Search, Notifications, Profile */}
            <div className="flex items-center gap-4">
              {/* Search */}
              <div className="hidden md:flex items-center gap-2 bg-gray-100 rounded-lg px-4 py-2">
                <FaSearch className="text-gray-400" />
                <input
                  type="text"
                  placeholder="Search students..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="bg-transparent border-none outline-none text-sm w-64"
                />
              </div>

              {/* Notifications */}
              <button className="relative p-2 rounded-lg text-gray-600 hover:bg-gray-100">
                <FaBell className="text-xl" />
                <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full"></span>
              </button>

              {/* Profile Dropdown */}
              <div className="flex items-center gap-3">
                <div className="hidden sm:block text-right">
                  <p className="text-sm font-semibold text-gray-900">{user?.name || 'Faculty'}</p>
                  <p className="text-xs text-gray-500">{user?.email || ''}</p>
                </div>
                {user?.profilePic ? (
                  <img
                    src={user.profilePic}
                    alt="Profile"
                    className="w-10 h-10 rounded-full object-cover border-2 border-gray-200"
                  />
                ) : (
                  <div className="w-10 h-10 bg-gradient-to-r from-blue-600 to-purple-600 rounded-full flex items-center justify-center text-white font-semibold">
                    {(user?.name || 'F').charAt(0).toUpperCase()}
                  </div>
                )}
              </div>

              {/* Top-right logout button */}
              <button
                onClick={handleLogout}
                title="Logout"
                className="ml-2 inline-flex items-center gap-2 px-3 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors"
              >
                <FaSignOutAlt />
                <span className="hidden sm:inline text-sm">Logout</span>
              </button>
            </div>
          </div>
        </div>
      </nav>

      <div className="flex">
        {/* Sidebar */}
        <AnimatePresence>
          {sidebarOpen && (
            <motion.aside
              initial={{ x: -280, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: -280, opacity: 0 }}
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
              className="fixed lg:static inset-y-0 left-0 z-40 w-64 bg-white/95 backdrop-blur-md border-r border-gray-200 mt-16 lg:mt-0 shadow-lg"
            >
              <div className="h-full overflow-y-auto py-4">
                <nav className="space-y-1 px-3">
                  {SIDEBAR_ITEMS.map((item) => {
                    const Icon = item.icon;
                    const isActive = activeSection === item.id;
                    return (
                      <button
                        key={item.id}
                        onClick={() => {
                          setActiveSection(item.id);
                          if (window.innerWidth < 1024) setSidebarOpen(false);
                        }}
                        className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-left transition-all duration-200 ${
                          isActive
                            ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg scale-105'
                            : 'text-gray-700 hover:bg-gray-100 hover:scale-102'
                        }`}
                      >
                        <Icon className="text-lg" />
                        {!isActive && <span className="font-medium">{item.label}</span>}
                      </button>
                    );
                  })}
                </nav>

                {/* Logout */}
                
              </div>
            </motion.aside>
          )}
        </AnimatePresence>

        {/* Main Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 mt-16 lg:mt-0 max-w-[1600px] mx-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeSection}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.2 }}
            >
              {/* Dashboard Section */}
              {activeSection === 'dashboard' && (
                <div className="space-y-6">
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900">Dashboard Overview</h2>
                    <p className="text-gray-600 mt-1">Welcome back, {user?.name || 'Faculty'}</p>

                    {/* Decorative Hero Banner */}
                    <div className="mt-4 p-4 rounded-2xl bg-gradient-to-r from-blue-600/90 to-purple-600/90 text-white shadow-md">
                      <div className="flex items-center justify-between gap-4">
                        <div>
                          <h3 className="text-lg font-semibold">Your teaching hub</h3>
                          <p className="text-sm opacity-90 mt-1">Manage courses, assignments, and live classes — all in one place.</p>
                        </div>
                        <div className="flex items-center gap-3">
                          <div className="text-right">
                            <div className="text-sm opacity-90">Active courses</div>
                            <div className="text-2xl font-bold">{courses.length}</div>
                          </div>
                          <div className="text-right">
                            <div className="text-sm opacity-90">Students</div>
                            <div className="text-2xl font-bold">{stats.totalStudents}</div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Stats Cards */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
                    <motion.div 
                      whileHover={{ scale: 1.02, y: -4 }}
                      transition={{ type: "spring", stiffness: 300 }}
                      className="rounded-2xl p-6 shadow-lg border border-transparent hover:shadow-xl transition-shadow bg-gradient-to-br from-white/70 to-blue-50/60"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm text-gray-600">Total Students</p>
                          <p className="text-3xl font-bold text-gray-900 mt-2">{stats.totalStudents}</p>
                        </div>
                        <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                          <FaUserGraduate className="text-blue-600 text-xl" />
                        </div>
                      </div>
                      <div className="mt-4 flex items-center text-sm">
                        <span className="inline-flex items-center gap-2 text-indigo-600 font-semibold">
                          <span className="w-2 h-2 bg-indigo-600 rounded-full animate-pulse"></span>
                          Active students
                        </span>
                        <span className="ml-auto text-xs text-gray-400">Updated just now</span>
                      </div>
                    </motion.div>

                    <motion.div 
                      whileHover={{ scale: 1.02, y: -4 }}
                      transition={{ type: "spring", stiffness: 300 }}
                      className="rounded-2xl p-6 shadow-lg border border-transparent hover:shadow-xl transition-shadow bg-gradient-to-br from-white/70 to-purple-50/60"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm text-gray-600">My Courses</p>
                          <p className="text-3xl font-bold text-gray-900 mt-2">{stats.totalCourses}</p>
                        </div>
                        <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                          <FaBook className="text-purple-600 text-xl" />
                        </div>
                      </div>
                      <div className="mt-4 flex items-center text-sm">
                        <span className="text-gray-600 font-medium">Active courses</span>
                        <span className="ml-auto text-xs text-gray-400">{courses.length} listed</span>
                      </div>
                    </motion.div>

                    <motion.div 
                      whileHover={{ scale: 1.02, y: -4 }}
                      transition={{ type: "spring", stiffness: 300 }}
                      className="rounded-2xl p-6 shadow-lg border border-transparent hover:shadow-xl transition-shadow bg-gradient-to-br from-white/70 to-green-50/60"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm text-gray-600">Avg Attendance</p>
                          <p className="text-3xl font-bold text-gray-900 mt-2">
                            {Math.round(students.reduce((acc, s) => acc + (s.attendance || 0), 0) / students.length || 0)}%
                          </p>
                        </div>
                        <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                          <FaClipboardCheck className="text-green-600 text-xl" />
                        </div>
                      </div>
                      <div className="mt-4 flex items-center text-sm">
                        <span className="inline-flex items-center gap-1 text-green-600 font-semibold">
                          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                          </svg>
                          {analyticsOverview?.statusLabel || 'Good'}
                        </span>
                        <span className="ml-auto text-xs text-gray-400">{analyticsOverview ? `${analyticsOverview.avgAbsences ?? '—'} avg abs` : 'No analytics'}</span>
                      </div>
                    </motion.div>

                    <motion.div 
                      whileHover={{ scale: 1.02, y: -4 }}
                      transition={{ type: "spring", stiffness: 300 }}
                      className="rounded-2xl p-6 shadow-lg border border-transparent hover:shadow-xl transition-shadow bg-gradient-to-br from-white/70 to-orange-50/60"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm text-gray-600">Pending Tasks</p>
                          <p className="text-3xl font-bold text-gray-900 mt-2">{stats.pendingAssignments}</p>
                        </div>
                        <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
                          <FaTasks className="text-orange-600 text-xl" />
                        </div>
                      </div>
                      <div className="mt-4 flex items-center text-sm">
                        <span className="text-gray-600 font-medium">To review</span>
                      </div>
                    </motion.div>
                  </div>

                  {/* Quick Actions */}
                  <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100">
                    <div className="flex items-center gap-2 mb-6">
                      <div className="w-1 h-6 bg-gradient-to-b from-blue-600 to-purple-600 rounded-full"></div>
                      <h3 className="text-xl font-bold text-gray-900">Quick Actions</h3>
                    </div>
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                      <motion.button
                        whileHover={{ scale: 1.05, y: -2 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => setActiveSection('attendance')}
                        className="flex flex-col items-center gap-3 p-5 rounded-xl border-2 border-gray-200 hover:border-blue-500 hover:bg-blue-50 transition-all group"
                      >
                        <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center group-hover:bg-blue-600 transition-colors">
                          <FaClipboardCheck className="text-xl text-blue-600 group-hover:text-white transition-colors" />
                        </div>
                        <span className="text-sm font-semibold text-gray-700 group-hover:text-blue-600 transition-colors">Mark Attendance</span>
                      </motion.button>
                      <motion.button
                        whileHover={{ scale: 1.05, y: -2 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => setActiveSection('assignments')}
                        className="flex flex-col items-center gap-3 p-5 rounded-xl border-2 border-gray-200 hover:border-purple-500 hover:bg-purple-50 transition-all group"
                      >
                        <div className="w-12 h-12 rounded-full bg-purple-100 flex items-center justify-center group-hover:bg-purple-600 transition-colors">
                          <FaTasks className="text-xl text-purple-600 group-hover:text-white transition-colors" />
                        </div>
                        <span className="text-sm font-semibold text-gray-700 group-hover:text-purple-600 transition-colors">Create Assignment</span>
                      </motion.button>
                      <motion.button
                        whileHover={{ scale: 1.05, y: -2 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => setActiveSection('announcements')}
                        title="Create announcement"
                        className="flex flex-col items-center gap-3 p-5 rounded-xl border-2 border-gray-200 hover:border-green-500 hover:bg-green-50 transition-all group"
                      >
                        <div className="w-12 h-12 rounded-full bg-green-100 flex items-center justify-center group-hover:bg-green-600 transition-colors">
                          <FaBullhorn className="text-xl text-green-600 group-hover:text-white transition-colors" />
                        </div>
                        <span className="text-sm font-semibold text-gray-700 group-hover:text-green-600 transition-colors">Post Announcement</span>
                      </motion.button>
                      <motion.button
                        whileHover={{ scale: 1.05, y: -2 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => setActiveSection('students')}
                        className="flex flex-col items-center gap-3 p-5 rounded-xl border-2 border-gray-200 hover:border-orange-500 hover:bg-orange-50 transition-all group"
                      >
                        <div className="w-12 h-12 rounded-full bg-orange-100 flex items-center justify-center group-hover:bg-orange-600 transition-colors">
                          <FaUsers className="text-xl text-orange-600 group-hover:text-white transition-colors" />
                        </div>
                        <span className="text-sm font-semibold text-gray-700 group-hover:text-orange-600 transition-colors">View Students</span>
                      </motion.button>
                    </div>
                  </div>

                  {/* Registered Students */}
                  <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100">
                    <div className="flex items-center gap-2 mb-4">
                      <div className="w-1 h-6 bg-gradient-to-b from-blue-600 to-purple-600 rounded-full"></div>
                      <h3 className="text-xl font-bold text-gray-900">Registered Students</h3>
                    </div>
                    <div className="grid grid-cols-1 gap-3">
                      {students.filter(s => !s.roles || s.roles.includes('student') || s.role === 'student').slice(0,6).map((st) => (
                        <div key={st._id} className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50 transition-all">
                          {st.profilePicture ? (
                            <img src={st.profilePicture} alt={st.name} className="w-10 h-10 rounded-full object-cover" />
                          ) : (
                            <div className="w-10 h-10 rounded-full bg-gradient-to-r from-blue-500 to-purple-500 flex items-center justify-center text-white font-semibold">
                              {st.name?.charAt(0).toUpperCase()}
                            </div>
                          )}
                          <div className="flex-1">
                            <div className="font-medium text-gray-900">{st.name}</div>
                            <div className="text-xs text-gray-500">{st.email}</div>
                          </div>
                          <div className="flex items-center gap-2">
                            <div className="text-xs text-gray-400 mr-2">{st.rollNo || '—'}</div>
                            <button onClick={() => openStudentModal(st)} className="px-2 py-1 text-xs bg-blue-600 text-white rounded">Manage</button>
                            <button onClick={() => { setRegisteredStudents([st]); setSelectedCourseId(null); setActiveSection('attendance'); }} className="px-2 py-1 text-xs bg-green-600 text-white rounded">Take Attendance</button>
                          </div>
                        </div>
                      ))}
                      {students.length === 0 && <div className="text-sm text-gray-500">No registered students found.</div>}
                    </div>
                  </div>

                  {/* Recent Students Activity */}
                  <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100">
                    <div className="flex items-center gap-2 mb-6">
                      <div className="w-1 h-6 bg-gradient-to-b from-blue-600 to-purple-600 rounded-full"></div>
                      <h3 className="text-xl font-bold text-gray-900">Recently Active Students</h3>
                    </div>
                    <div className="space-y-3">
                      {students.slice(0, 5).map((student, idx) => (
                        <motion.div 
                          key={student._id}
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: idx * 0.1 }}
                          className="flex items-center gap-4 p-4 rounded-xl hover:bg-gradient-to-r hover:from-blue-50 hover:to-purple-50 transition-all cursor-pointer border border-transparent hover:border-blue-200"
                        >
                          {student.profilePicture ? (
                            <img
                              src={student.profilePicture}
                              alt={student.name}
                              className="w-12 h-12 rounded-full object-cover"
                            />
                          ) : (
                            <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center text-white font-semibold">
                              {student.name?.charAt(0).toUpperCase()}
                            </div>
                          )}
                          <div className="flex-1">
                            <p className="font-semibold text-gray-900">{student.name}</p>
                            <p className="text-sm text-gray-600">{student.email}</p>
                          </div>
                          <div className="text-right">
                            <p className="text-sm font-medium text-gray-900">{student.rollNo || 'N/A'}</p>
                            <p className="text-xs text-gray-500">{student.branch || 'N/A'}</p>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  </div>
              
                  {/* Quick lists */}
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                      <h4 className="text-sm font-semibold text-gray-700 mb-3">Upcoming Live Classes</h4>
                      <ul className="space-y-2 text-sm text-gray-600">
                        {liveClasses.slice(0,5).map((lc, i) => (
                          <li key={lc._id || i} className="flex items-center justify-between">
                            <div>{lc.title || lc.topic || 'Untitled'}</div>
                            <div className="text-xs text-gray-400">{new Date(lc.start || lc.date || Date.now()).toLocaleString()}</div>
                          </li>
                        ))}
                        {liveClasses.length === 0 && <li className="text-gray-400">No upcoming live classes</li>}
                      </ul>
                    </div>

                    <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                      <h4 className="text-sm font-semibold text-gray-700 mb-3">Recent Announcements</h4>
                      <ul className="space-y-2 text-sm text-gray-600">
                        {announcements.slice(0,5).map((a, i) => (
                          <li key={a._id || i} className="flex items-start gap-3">
                            <div className="text-sm font-medium text-gray-900">{a.title || 'Announcement'}</div>
                            <div className="text-xs text-gray-400">{new Date(a.date || a.createdAt || Date.now()).toLocaleDateString()}</div>
                          </li>
                        ))}
                        {announcements.length === 0 && <li className="text-gray-400">No announcements</li>}
                      </ul>
                    </div>

                    <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                      <h4 className="text-sm font-semibold text-gray-700 mb-3">Pending Assignments</h4>
                      <ul className="space-y-2 text-sm text-gray-600">
                        {assignments.slice(0,5).map((as, i) => (
                          <li key={as._id || i} className="flex items-center justify-between">
                            <div>{as.title || as.name || 'Assignment'}</div>
                            <div className="text-xs text-gray-400">Due {as.dueDate ? new Date(as.dueDate).toLocaleDateString() : '—'}</div>
                          </li>
                        ))}
                        {assignments.length === 0 && <li className="text-gray-400">No pending assignments</li>}
                      </ul>
                    </div>
                  </div>
                </div>
              )}

              {/* AI Dashboard Section - NEW ML POWERED */}
              {activeSection === 'ai-dashboard' && (
                <div className="space-y-6">
                  {/* Smart Header with AI Insights */}
                  <SmartFacultyHeader user={user} />

                  {/* Teaching Health KPIs */}
                  <TeachingHealthKPIs />

                  {/* AI Teaching Insights */}
                  <AITeachingInsights />

                  {/* Student Risk Monitor */}
                  <div className="bg-white rounded-2xl p-6 shadow-lg">
                    <h3 className="text-xl font-bold text-gray-900 mb-4">Student Risk Analysis by Course</h3>
                    <div className="mb-4">
                      <label className="block text-sm font-medium text-gray-700 mb-2">Select Course:</label>
                      <select
                        className="w-full md:w-auto px-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        value={selectedCourseId || ''}
                        onChange={(e) => setSelectedCourseId(e.target.value)}
                      >
                        <option value="">Choose a course...</option>
                        {courses.map(c => (
                          <option key={c._id || c.id} value={c._id || c.id}>
                            {c.title || c.name || c.code}
                          </option>
                        ))}
                      </select>
                    </div>
                    {selectedCourseId && <StudentRiskMonitor courseId={selectedCourseId} />}
                    {!selectedCourseId && (
                      <div className="text-center py-12 text-gray-500">
                        <FaBrain className="text-6xl mx-auto mb-4 text-gray-300" />
                        <p>Select a course to view ML-powered student risk predictions</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Students List Section */}
              {activeSection === 'students' && (
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-2xl font-bold text-gray-900">All Students</h2>
                      <p className="text-gray-600 mt-1">{filteredStudents.length} students enrolled</p>
                    </div>
                    <button className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
                      Export Data
                    </button>
                  </div>

                  {/* Students Table */}
                  <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead className="bg-gray-50 border-b border-gray-200">
                          <tr>
                            <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase">Student</th>
                            <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase">Roll No</th>
                            <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase">Branch</th>
                            <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase">Semester</th>
                            <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase">Attendance</th>
                            <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase">GPA</th>
                            <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200">
                          {loading ? (
                            <tr>
                              <td colSpan="7" className="px-6 py-12 text-center text-gray-500">
                                Loading students...
                              </td>
                            </tr>
                          ) : filteredStudents.length === 0 ? (
                            <tr>
                              <td colSpan="7" className="px-6 py-12 text-center text-gray-500">
                                No students found
                              </td>
                            </tr>
                          ) : (
                            filteredStudents.map((student) => (
                              <tr key={student._id} className="hover:bg-gray-50 transition-colors">
                                <td className="px-6 py-4">
                                  <div className="flex items-center gap-3">
                                    {student.profilePicture ? (
                                      <img
                                        src={student.profilePicture}
                                        alt={student.name}
                                        className="w-10 h-10 rounded-full object-cover"
                                      />
                                    ) : (
                                      <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center text-white font-semibold">
                                        {student.name?.charAt(0).toUpperCase()}
                                      </div>
                                    )}
                                    <div>
                                      <p className="font-semibold text-gray-900">{student.name}</p>
                                      <p className="text-sm text-gray-600">{student.email}</p>
                                    </div>
                                  </div>
                                </td>
                                <td className="px-6 py-4 text-sm text-gray-900">{student.rollNo || 'N/A'}</td>
                                <td className="px-6 py-4 text-sm text-gray-900">{student.branch || 'N/A'}</td>
                                <td className="px-6 py-4 text-sm text-gray-900">{student.semester || 'N/A'}</td>
                                <td className="px-6 py-4">
                                  <div className="flex items-center gap-2">
                                    <div className="w-16 bg-gray-200 rounded-full h-2">
                                      <div
                                        className="bg-green-600 h-2 rounded-full"
                                        style={{ width: `${student.attendance || 0}%` }}
                                      ></div>
                                    </div>
                                    <span className="text-sm font-medium text-gray-900">{student.attendance || 0}%</span>
                                  </div>
                                </td>
                                <td className="px-6 py-4">
                                  <span className="px-3 py-1 rounded-full text-sm font-semibold bg-blue-100 text-blue-800">
                                    {student.gpa || 0.0}
                                  </span>
                                </td>
                                <td className="px-6 py-4">
                                  <button className="text-blue-600 hover:text-blue-800 font-medium text-sm">
                                    View Details
                                  </button>
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* Courses */}
              {activeSection === 'courses' && (
                <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-xl font-bold">My Courses</h2>
                    <div className="flex items-center gap-2">
                      <button className="px-3 py-2 bg-indigo-600 text-white rounded-md" onClick={() => setActiveSection('courses')}>Manage</button>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <CourseList courses={courses} onEdit={() => fetchCourses()} />
                    <CourseManager courses={courses} onUpdate={() => fetchCourses()} />
                    <div className="bg-gray-50 p-4 rounded-lg">
                      <h4 className="text-sm font-semibold text-gray-700">Quick Actions</h4>
                      <ul className="mt-3 text-sm text-gray-600 space-y-2">
                        <li><button className="text-indigo-600" onClick={() => setActiveSection('notes')}>Upload Notes</button></li>
                        <li><button className="text-indigo-600" onClick={() => setActiveSection('assignments')}>Create Assignment</button></li>
                        <li><button className="text-indigo-600" onClick={() => setActiveSection('live-classes')}>Schedule Live Class</button></li>
                      </ul>
                    </div>
                  </div>
                </div>
              )}

              {/* Notes */}
              {activeSection === 'notes' && (
                <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
                  <UploadNotes courses={courses} onUploaded={() => { fetchCourses(); }} />
                </div>
              )}

              {/* Assignments */}
              {activeSection === 'assignments' && (
                <div className="space-y-6">
                  <AssignmentForm courses={courses} onCreated={() => fetchAssignments()} />
                  <AssignmentList assignments={assignments} refresh={() => fetchAssignments()} />
                </div>
              )}

              {/* Attendance */}
              {activeSection === 'attendance' && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
                    <div className="flex items-center gap-3 mb-4">
                      <label className="text-sm font-medium">Course:</label>
                      <select
                        className="px-3 py-2 rounded-md border"
                        value={selectedCourseId || ''}
                        onChange={(e) => { setSelectedCourseId(e.target.value); fetchRegisteredStudents(e.target.value); }}
                      >
                        <option value="">All students</option>
                        {courses.map(c => (
                          <option key={c._id || c.id} value={c._id || c.id}>{c.name || c.title || c.code}</option>
                        ))}
                      </select>
                    </div>
                    <AttendanceTable students={selectedCourseId ? registeredStudents : students} onChange={() => { fetchStudents(); fetchAnalyticsOverview(); }} />
                  </div>
                  <AttendanceAnalytics students={selectedCourseId ? registeredStudents : students} overview={analyticsOverview} />
                </div>
              )}

              {/* Live classes */}
              {activeSection === 'live-classes' && (
                <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
                  <LiveClasses classes={liveClasses} onCreate={() => fetchLiveClasses()} />
                </div>
              )}

              {/* Announcements */}
              {activeSection === 'announcements' && (
                <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
                  <AnnouncementForm onCreated={() => fetchAnnouncements()} />
                  <div className="mt-4">
                    <ul className="space-y-2 text-sm text-gray-700">
                      {announcements.map(a => (
                        <li key={a._id}>{a.title || a.message}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}

              {/* Analytics */}
              {activeSection === 'analytics' && (
                <div className="space-y-6">
                  <Leaderboard students={students} />
                  <AttendanceAnalytics students={students} overview={analyticsOverview} />
                </div>
              )}

              {/* Mind maps / AI */}
              {activeSection === 'mind-maps' && (
                <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
                  <MindMapViewer />
                </div>
              )}

              {activeSection === 'ai-qa' && (
                <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
                  <DoubtSection />
                  
                </div>
              )}

              {/* Profile / progress */}
              {activeSection === 'profile' && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <StudentProgress students={students} onRefresh={() => fetchStudents()} />
                  <CertificateIssuer students={students} />
                </div>
              )}

              {/* Exams */}
              {activeSection === 'exams' && (
                <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
                  <ExamManager courses={courses} students={students} />
                </div>
              )}
            </motion.div>
          </AnimatePresence>

          {/* Floating Action Button */}
          <motion.button
            whileHover={{ scale: 1.06 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setActiveSection('assignments')}
            className="fixed z-50 right-6 bottom-6 w-16 h-16 rounded-full bg-gradient-to-br from-blue-600 to-purple-600 text-white shadow-2xl flex items-center justify-center hover:shadow-3xl"
            aria-label="Create"
          >
            <FaPlus className="text-2xl" />
          </motion.button>

          {/* Student Management Modal */}
          {showStudentModal && selectedStudent && (
            <div className="fixed inset-0 z-60 flex items-center justify-center">
              <div className="absolute inset-0 bg-black/40" onClick={closeStudentModal}></div>
              <div className="relative bg-white rounded-2xl p-6 w-full max-w-md shadow-2xl">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3">
                    {selectedStudent.profilePicture ? (
                      <img src={selectedStudent.profilePicture} alt={selectedStudent.name} className="w-12 h-12 rounded-full object-cover" />
                    ) : (
                      <div className="w-12 h-12 rounded-full bg-gradient-to-r from-blue-500 to-purple-500 flex items-center justify-center text-white font-semibold">{selectedStudent.name?.charAt(0)?.toUpperCase()}</div>
                    )}
                    <div>
                      <div className="text-lg font-semibold text-gray-900">{selectedStudent.name}</div>
                      <div className="text-xs text-gray-500">{selectedStudent.email}</div>
                    </div>
                  </div>
                  <button onClick={closeStudentModal} className="text-gray-500 hover:text-gray-700">Close</button>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div className="p-3 bg-gray-50 rounded">
                    <div className="text-xs text-gray-500">Roll No</div>
                    <div className="font-medium">{selectedStudent.rollNo || '—'}</div>
                  </div>
                  <div className="p-3 bg-gray-50 rounded">
                    <div className="text-xs text-gray-500">Branch</div>
                    <div className="font-medium">{selectedStudent.branch || '—'}</div>
                  </div>
                  <div className="p-3 bg-gray-50 rounded">
                    <div className="text-xs text-gray-500">Semester</div>
                    <div className="font-medium">{selectedStudent.semester || '—'}</div>
                  </div>
                  <div className="p-3 bg-gray-50 rounded">
                    <div className="text-xs text-gray-500">Attendance</div>
                    <div className="font-medium">{selectedStudent.attendance || 0}%</div>
                  </div>
                </div>

                <div className="mt-5 flex items-center gap-3">
                  <button
                    onClick={async () => { await markAttendance(selectedStudent._id || selectedStudent.id, true); closeStudentModal(); }}
                    className="px-4 py-2 bg-green-600 text-white rounded-lg"
                  >Mark Present</button>

                  <button
                    onClick={async () => { await markAttendance(selectedStudent._id || selectedStudent.id, false); closeStudentModal(); }}
                    className="px-4 py-2 bg-red-600 text-white rounded-lg"
                  >Mark Absent</button>

                  <button
                    onClick={() => { setRegisteredStudents([selectedStudent]); setSelectedCourseId(null); setShowStudentModal(false); setActiveSection('attendance'); }}
                    className="ml-auto px-4 py-2 bg-blue-600 text-white rounded-lg"
                  >Go to Attendance</button>
                </div>
              </div>
            </div>
          )}

        </main>
      </div>
    </div>
  );
}

