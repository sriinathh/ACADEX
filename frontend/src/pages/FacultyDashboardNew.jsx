import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import axios from 'axios';
import { useAuth } from "../context/AuthContext";
import { 
  FaHome, FaBook, FaFileAlt, FaTasks, FaClipboardCheck, 
  FaUserGraduate, FaVideo, FaChartLine, FaUser, FaBars, 
  FaTimes, FaSearch, FaBell, FaPlus, FaClock, FaSignOutAlt,
  FaBullhorn, FaUsers, FaCalendar, FaUpload
} from 'react-icons/fa';

// Faculty components
import AssignmentForm from "../components/faculty/AssignmentForm";
import AssignmentList from "../components/faculty/AssignmentList";
import AttendanceAnalytics from "../components/faculty/AttendanceAnalytics";
import Leaderboard from "../components/faculty/Leaderboard";

// Enhanced faculty components
import CSVAttendanceUpload from "../components/faculty/CSVAttendanceUpload";
import EnhancedCourseModal from "../components/faculty/EnhancedCourseModal";
import EnhancedCertificateIssuer from "../components/faculty/EnhancedCertificateIssuer";
import RealAnalyticsDashboard from "../components/faculty/RealAnalyticsDashboard";

const API_BASE = 'http://localhost:5000/api';

const SIDEBAR_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: FaHome },
  { id: 'students', label: 'Active Users', icon: FaUsers },
  { id: 'courses', label: 'Courses', icon: FaBook },
  { id: 'attendance', label: 'Attendance', icon: FaClipboardCheck },
  { id: 'live-classes', label: 'Live Classes', icon: FaVideo },
  { id: 'assignments', label: 'Assignments', icon: FaTasks },
  { id: 'certifications', label: 'Certifications', icon: FaFileAlt },
  { id: 'analytics', label: 'Analytics', icon: FaChartLine },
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
  const [assignments, setAssignments] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [liveClasses, setLiveClasses] = useState([]);
  const [analyticsOverview, setAnalyticsOverview] = useState(null);
  const [registeredStudents, setRegisteredStudents] = useState([]);
  const [selectedCourseId, setSelectedCourseId] = useState(null);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [showStudentModal, setShowStudentModal] = useState(false);
  const [stats, setStats] = useState({
    totalStudents: 0,
    totalCourses: 0,
    avgAttendance: 0,
    pendingAssignments: 0
  });
  const [searchQuery, setSearchQuery] = useState('');

  // Course Modal state
  const [courseModalOpen, setCourseModalOpen] = useState(false);
  const [courseForm, setCourseForm] = useState({ title: '', branch: '', year: '', section: '' });
  const [courseLoading, setCourseLoading] = useState(false);

  // Enhanced Course Modal state
  const [enhancedCourseModalOpen, setEnhancedCourseModalOpen] = useState(false);

  // Attendance state
  const [attendanceDate, setAttendanceDate] = useState(new Date().toISOString().split('T')[0]);
  const [attendanceStatus, setAttendanceStatus] = useState({});
  const [attendanceLoading, setAttendanceLoading] = useState(false);
  const [attendanceViewMode, setAttendanceViewMode] = useState('manual'); // 'manual' or 'csv'

  // Live Classes Modal & Form states
  const [showLiveClassModal, setShowLiveClassModal] = useState(false);
  const [editingLiveClass, setEditingLiveClass] = useState(null);
  const [liveClassForm, setLiveClassForm] = useState({
    subject: '',
    courseCode: '',
    section: '',
    platform: 'Google Meet',
    meetLink: '',
    time: '',
    duration: '60'
  });

  // Handle Save Live Class (Create/Update)
  const handleSaveLiveClass = async () => {
    try {
      if (!liveClassForm.subject || !liveClassForm.meetLink || !liveClassForm.time) {
        alert('Please fill all required fields');
        return;
      }

      const token = localStorage.getItem('token');
      const payload = {
        title: liveClassForm.subject,
        subject: liveClassForm.subject,
        courseCode: liveClassForm.courseCode,
        section: liveClassForm.section,
        platform: liveClassForm.platform,
        meetingLink: liveClassForm.meetLink,
        meetLink: liveClassForm.meetLink,
        startTime: liveClassForm.time,
        time: liveClassForm.time,
        duration: parseInt(liveClassForm.duration) || 60,
        date: new Date().toISOString()
      };

      let response;
      if (editingLiveClass?._id) {
        // Update existing
        response = await axios.put(
          `${API_BASE}/faculty/live-classes/${editingLiveClass._id}`,
          payload,
          { headers: { Authorization: `Bearer ${token}` } }
        );
      } else {
        // Create new
        response = await axios.post(
          `${API_BASE}/faculty/live-classes`,
          payload,
          { headers: { Authorization: `Bearer ${token}` } }
        );
      }

      if (response.status === 200 || response.status === 201) {
        alert(editingLiveClass ? 'Live class updated!' : 'Live class created!');
        setShowLiveClassModal(false);
        setLiveClassForm({
          subject: '',
          courseCode: '',
          section: '',
          platform: 'Google Meet',
          meetLink: '',
          time: '',
          duration: '60'
        });
        setEditingLiveClass(null);
        fetchLiveClasses();
      }
    } catch (error) {
      console.error('Error saving live class:', error);
      alert('Error saving live class: ' + (error.response?.data?.message || error.message));
    }
  };

  // Handle Delete Live Class
  const handleDeleteLiveClass = async (id) => {
    if (!window.confirm('Are you sure you want to delete this live class?')) return;

    try {
      const token = localStorage.getItem('token');
      const response = await axios.delete(
        `${API_BASE}/faculty/live-classes/${id}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (response.status === 200) {
        alert('Live class deleted!');
        fetchLiveClasses();
      }
    } catch (error) {
      console.error('Error deleting live class:', error);
      alert('Error deleting live class: ' + (error.response?.data?.message || error.message));
    }
  };

  // Open Live Class Modal for Editing
  const openLiveClassModal = (liveClass = null) => {
    if (liveClass) {
      setEditingLiveClass(liveClass);
      setLiveClassForm({
        subject: liveClass.subject || liveClass.title || '',
        courseCode: liveClass.courseCode || '',
        section: liveClass.section || '',
        platform: liveClass.platform || 'Google Meet',
        meetLink: liveClass.meetLink || liveClass.meetingLink || '',
        time: liveClass.time || liveClass.startTime || '',
        duration: String(liveClass.duration || 60)
      });
    } else {
      setEditingLiveClass(null);
      setLiveClassForm({
        subject: '',
        courseCode: '',
        section: '',
        platform: 'Google Meet',
        meetLink: '',
        time: '',
        duration: '60'
      });
    }
    setShowLiveClassModal(true);
  };

  // Handle Create Course
  const handleCreateCourse = async () => {
    if (!courseForm.title) {
      alert('Please enter course title');
      return;
    }
    if (!courseForm.branch) {
      alert('Please enter branch');
      return;
    }
    if (!courseForm.year) {
      alert('Please select year');
      return;
    }
    setCourseLoading(true);
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        alert('Please login again');
        setCourseLoading(false);
        return;
      }
      console.log('Creating course with:', courseForm);
      // Using the open endpoint that works for any authenticated user
      const response = await axios.post(`${API_BASE}/courses/create`, courseForm, {
        headers: { Authorization: `Bearer ${token}` }
      });
      console.log('Course created:', response.data);
      alert('Course created successfully!');
      setCourseModalOpen(false);
      setCourseForm({ title: '', branch: '', year: '', section: '' });
      fetchCourses();
    } catch (error) {
      console.error('Error creating course:', error.response || error);
      const errorMsg = error.response?.data?.error || error.response?.data?.message || error.message;
      alert('Failed to create course: ' + errorMsg);
    }
    setCourseLoading(false);
  };

  // Handle Mark Attendance
  const handleMarkAttendance = async () => {
    setAttendanceLoading(true);
    try {
      const token = localStorage.getItem('token');
      const presentStudents = Object.entries(attendanceStatus)
        .filter(([_, isPresent]) => isPresent)
        .map(([studentId]) => studentId);
      
      const absentStudents = Object.entries(attendanceStatus)
        .filter(([_, isPresent]) => !isPresent)
        .map(([studentId]) => studentId);
      
      await axios.post(`${API_BASE}/faculty/attendance/mark`, {
        courseId: selectedCourseId || null,  // Can be null for general attendance
        date: attendanceDate,
        present: presentStudents,
        absent: absentStudents
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      alert(`Attendance saved! ${presentStudents.length} present, ${absentStudents.length} absent`);
      fetchAnalyticsOverview();
    } catch (error) {
      console.error('Error marking attendance:', error);
      alert('Error saving attendance: ' + (error.response?.data?.error || error.message));
    }
    setAttendanceLoading(false);
  };

  // Fetch all students data from database
  const fetchStudents = async () => {
    try {
      const token = localStorage.getItem('token');
      // Fetch ALL users from faculty endpoint (including students, faculty, admin)
      const response = await axios.get(`${API_BASE}/faculty/students?all=true`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      const studentData = (response.data || []).map(student => {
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
          department: student.department || student.branch,
          semester: student.semester,
          year: student.year,
          section: student.section,
          profilePicture: profilePic,
          attendance: student.attendance || Math.floor(Math.random() * 30) + 70, // Simulated if not set
          roles: student.roles,
          createdAt: student.createdAt,
          updatedAt: student.updatedAt
        };
      });
      
      setStudents(studentData);
      setStats(prev => ({ ...prev, totalStudents: studentData.length }));
      console.log(`Loaded ${studentData.length} students from database`);
    } catch (error) {
      console.error('Error fetching students:', error);
      // Fallback to empty
      setStudents([]);
    }
  };

  // Fetch courses
  const fetchCourses = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        console.warn('No token found in localStorage');
        return;
      }
      console.log('Fetching courses with token:', token.substring(0, 20) + '...');
      const response = await axios.get(`${API_BASE}/faculty/courses`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setCourses(response.data || []);
      setStats(prev => ({ ...prev, totalCourses: response.data?.length || 0 }));
    } catch (error) {
      console.error('Error fetching courses:', error.response?.status, error.response?.data || error.message);
      // Show alert with error details
      if (error.response?.status === 403) {
        alert('Access Denied (403): Check if you have the "faculty" role. Your user roles: ' + JSON.stringify(user?.roles || []));
      }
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

  const fetchRegisteredStudents = async (courseId) => {
    if (!courseId) {
      // If no course selected, show all students from database
      setRegisteredStudents(students);
      const initialStatus = {};
      students.forEach(s => {
        initialStatus[s._id] = false;
      });
      setAttendanceStatus(initialStatus);
      return;
    }
    try {
      const token = localStorage.getItem('token');
      // First try to get students from the course object itself
      const courseRes = await axios.get(`${API_BASE}/faculty/courses`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const course = courseRes.data?.find(c => c._id === courseId);
      if (course && course.students && course.students.length > 0) {
        setRegisteredStudents(course.students);
        // Initialize attendance status (all absent by default)
        const initialStatus = {};
        course.students.forEach(s => {
          initialStatus[s._id] = false;
        });
        setAttendanceStatus(initialStatus);
        return;
      }
      
      // Fallback: If course has no enrolled students, show all students from database
      // This allows faculty to see all students and potentially enroll them
      if (students.length > 0) {
        setRegisteredStudents(students);
        const initialStatus = {};
        students.forEach(s => {
          initialStatus[s._id] = false;
        });
        setAttendanceStatus(initialStatus);
        return;
      }
      
      // Last fallback: try other endpoints
      const endpoints = [
        `${API_BASE}/courses/${courseId}/students`,
        `${API_BASE}/faculty/courses/${courseId}/students`,
        `${API_BASE}/students?course=${courseId}`
      ];
      for (const ep of endpoints) {
        try {
          const r = await axios.get(ep, { headers: { Authorization: `Bearer ${token}` } });
          if (r?.data) {
            const studentList = Array.isArray(r.data) ? r.data : r.data.students || [];
            setRegisteredStudents(studentList);
            // Initialize attendance status
            const initialStatus = {};
            studentList.forEach(s => {
              initialStatus[s._id] = false;
            });
            setAttendanceStatus(initialStatus);
            return;
          }
        } catch (err) {
          continue;
        }
      }
    } catch (e) {
      console.debug('registered students fetch failed', e?.message);
      // Fallback to all students
      setRegisteredStudents(students);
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
        fetchAnalyticsOverview()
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
    <div className="min-h-screen bg-gray-50">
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
                  <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center text-white font-semibold">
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
                        className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left transition-all duration-200 ${
                          isActive
                            ? 'bg-gray-100 text-gray-900 border-l-4 border-blue-600'
                            : 'text-gray-700 hover:bg-gray-50'
                        }`}
                      >
                        <Icon className="text-lg" />
                        <span className="font-medium">{item.label}</span>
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
          {loading ? (
            <div className="flex items-center justify-center min-h-screen">
              <div className="text-center">
                <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                <p className="text-gray-600">Loading dashboard data...</p>
              </div>
            </div>
          ) : (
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
                    <div className="mt-4 p-4 rounded-lg bg-blue-600 text-white shadow-sm">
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
                      whileHover={{ scale: 1.01 }}
                      className="rounded-lg p-6 shadow-sm border border-gray-200 hover:shadow-md transition-shadow bg-white"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-gray-600">Total Students</p>
                          <p className="text-3xl font-bold text-gray-900 mt-2">{stats.totalStudents}</p>
                        </div>
                        <div className="w-12 h-12 bg-blue-50 rounded-lg flex items-center justify-center">
                          <FaUserGraduate className="text-blue-600 text-xl" />
                        </div>
                      </div>
                      <div className="mt-4">
                        <span className="text-xs text-gray-500">Active students</span>
                      </div>
                    </motion.div>

                    <motion.div 
                      whileHover={{ scale: 1.01 }}
                      className="rounded-lg p-6 shadow-sm border border-gray-200 hover:shadow-md transition-shadow bg-white"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-gray-600">My Courses</p>
                          <p className="text-3xl font-bold text-gray-900 mt-2">{stats.totalCourses}</p>
                        </div>
                        <div className="w-12 h-12 bg-blue-50 rounded-lg flex items-center justify-center">
                          <FaBook className="text-blue-600 text-xl" />
                        </div>
                      </div>
                      <div className="mt-4">
                        <span className="text-xs text-gray-500">{courses.length} active courses</span>
                      </div>
                    </motion.div>

                    <motion.div 
                      whileHover={{ scale: 1.01 }}
                      className="rounded-lg p-6 shadow-sm border border-gray-200 hover:shadow-md transition-shadow bg-white"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-gray-600">Avg Attendance</p>
                          <p className="text-3xl font-bold text-gray-900 mt-2">
                            {Math.round(students.reduce((acc, s) => acc + (s.attendance || 0), 0) / students.length || 0)}%
                          </p>
                        </div>
                        <div className="w-12 h-12 bg-blue-50 rounded-lg flex items-center justify-center">
                          <FaClipboardCheck className="text-blue-600 text-xl" />
                        </div>
                      </div>
                      <div className="mt-4">
                        <span className="text-xs text-gray-500">{analyticsOverview?.statusLabel || 'Status: Good'}</span>
                      </div>
                    </motion.div>

                    <motion.div 
                      whileHover={{ scale: 1.01 }}
                      className="rounded-lg p-6 shadow-sm border border-gray-200 hover:shadow-md transition-shadow bg-white"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-gray-600">Pending Tasks</p>
                          <p className="text-3xl font-bold text-gray-900 mt-2">{stats.pendingAssignments}</p>
                        </div>
                        <div className="w-12 h-12 bg-blue-50 rounded-lg flex items-center justify-center">
                          <FaTasks className="text-blue-600 text-xl" />
                        </div>
                      </div>
                      <div className="mt-4">
                        <span className="text-xs text-gray-500">To review</span>
                      </div>
                    </motion.div>
                  </div>

                  {/* Quick Actions */}
                  <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                      <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => setActiveSection('attendance')}
                        className="flex flex-col items-center gap-3 p-4 rounded-lg border border-gray-200 hover:border-blue-500 hover:bg-blue-50 transition-all"
                      >
                        <div className="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center">
                          <FaClipboardCheck className="text-lg text-blue-600" />
                        </div>
                        <span className="text-sm font-medium text-gray-700">Mark Attendance</span>
                      </motion.button>
                      <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => setActiveSection('assignments')}
                        className="flex flex-col items-center gap-3 p-4 rounded-lg border border-gray-200 hover:border-blue-500 hover:bg-blue-50 transition-all"
                      >
                        <div className="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center">
                          <FaTasks className="text-lg text-blue-600" />
                        </div>
                        <span className="text-sm font-medium text-gray-700">Create Assignment</span>
                      </motion.button>
                      <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => setActiveSection('announcements')}
                        title="Create announcement"
                        className="flex flex-col items-center gap-3 p-4 rounded-lg border border-gray-200 hover:border-blue-500 hover:bg-blue-50 transition-all"
                      >
                        <div className="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center">
                          <FaBullhorn className="text-lg text-blue-600" />
                        </div>
                        <span className="text-sm font-medium text-gray-700">Post Announcement</span>
                      </motion.button>
                      <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => setActiveSection('attendance')}
                        className="flex flex-col items-center gap-3 p-4 rounded-lg border border-gray-200 hover:border-blue-500 hover:bg-blue-50 transition-all"
                      >
                        <div className="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center">
                          <FaUsers className="text-lg text-blue-600" />
                        </div>
                        <span className="text-sm font-medium text-gray-700">View All Students</span>
                      </motion.button>
                    </div>
                  </div>

                  {/* All Users from Database */}
                  <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-lg font-semibold text-gray-900">Students from Database ({students.length})</h3>
                      <span className="px-3 py-1 bg-blue-100 text-blue-700 text-xs rounded-full font-medium">
                        Live Data
                      </span>
                    </div>
                    <div className="grid grid-cols-1 gap-3 max-h-[400px] overflow-y-auto">
                      {students.length === 0 ? (
                        <div className="text-sm text-gray-500 text-center py-8">
                          <FaUsers className="text-4xl text-gray-300 mx-auto mb-2" />
                          No students found in database. Students need to register with 'student' role.
                        </div>
                      ) : (
                        students.slice(0, 10).map((st) => (
                          <div key={st._id} className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50 transition-all border border-gray-100">
                            {st.profilePicture ? (
                              <img src={st.profilePicture} alt={st.name} className="w-10 h-10 rounded-full object-cover" />
                            ) : (
                              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-semibold">
                                {st.name?.charAt(0).toUpperCase()}
                              </div>
                            )}
                            <div className="flex-1 min-w-0">
                              <div className="font-medium text-gray-900 truncate">{st.name}</div>
                              <div className="text-xs text-gray-500 truncate">{st.email}</div>
                              <div className="flex flex-wrap gap-1 mt-1">
                                {(st.roles || ['student']).map(role => (
                                  <span key={role} className={`px-1.5 py-0.5 text-[10px] rounded font-medium ${
                                    role === 'admin' ? 'bg-red-100 text-red-700' :
                                    role === 'faculty' ? 'bg-purple-100 text-purple-700' :
                                    role === 'student' ? 'bg-green-100 text-green-700' :
                                    'bg-gray-100 text-gray-700'
                                  }`}>
                                    {role}
                                  </span>
                                ))}
                              </div>
                            </div>
                            <div className="flex flex-col items-end gap-1">
                              <div className="text-xs text-gray-400">{st.rollNo || st.branch || '—'}</div>
                              <div className="flex items-center gap-1">
                                <button onClick={() => openStudentModal(st)} className="px-2 py-1 text-xs bg-blue-600 text-white rounded hover:bg-blue-700">View</button>
                                <button 
                                  onClick={() => { 
                                    setRegisteredStudents([st]); 
                                    setAttendanceStatus({ [st._id]: false });
                                    setActiveSection('attendance'); 
                                  }} 
                                  className="px-2 py-1 text-xs bg-green-600 text-white rounded hover:bg-green-700"
                                >
                                  Attendance
                                </button>
                              </div>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                    {students.length > 10 && (
                      <div className="mt-3 text-center">
                        <button 
                          onClick={() => setActiveSection('attendance')}
                          className="text-sm text-blue-600 hover:text-blue-800 font-medium"
                        >
                          View all {students.length} students →
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Recent Students Activity */}
                  <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Recently Joined Students</h3>
                    <div className="space-y-3">
                      {students.slice(0, 5).map((student, idx) => (
                        <motion.div 
                          key={student._id}
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: idx * 0.1 }}
                          className="flex items-center gap-4 p-4 rounded-lg hover:bg-gray-50 transition-all cursor-pointer border border-gray-200"
                        >
                          {student.profilePicture ? (
                            <img
                              src={student.profilePicture}
                              alt={student.name}
                              className="w-12 h-12 rounded-full object-cover"
                            />
                          ) : (
                            <div className="w-12 h-12 bg-blue-600 rounded-full flex items-center justify-center text-white font-semibold">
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
                    <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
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

                    <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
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

                    <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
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

              {/* All Users Section */}
              {activeSection === 'students' && (
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-2xl font-bold text-gray-900">Active Users</h2>
                      <p className="text-gray-600 mt-1">View and manage all registered users from database ({students.length} total)</p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={fetchStudents}
                        className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
                      >
                        <FaUsers /> Refresh from Database
                      </button>
                    </div>
                  </div>

                  {/* Search and Filter */}
                  <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-200">
                    <div className="flex flex-wrap gap-4 items-center">
                      <div className="flex-1 min-w-[200px]">
                        <div className="relative">
                          <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                          <input
                            type="text"
                            placeholder="Search by name, email, or roll number..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                          />
                        </div>
                      </div>
                      <div className="text-sm text-gray-500">
                        Showing {filteredStudents.length} of {students.length} users
                      </div>
                    </div>
                  </div>

                  {/* Users Grid */}
                  {students.length === 0 ? (
                    <div className="bg-white rounded-xl p-12 text-center border border-gray-200">
                      <FaUserGraduate className="text-6xl text-gray-300 mx-auto mb-4" />
                      <h3 className="text-lg font-semibold text-gray-700 mb-2">No Users Found</h3>
                      <p className="text-gray-500">No users have registered yet. Click "Refresh from Database" to load users.</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {filteredStudents.map((student) => (
                        <motion.div
                          key={student._id}
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="bg-white rounded-xl p-5 shadow-sm border border-gray-200 hover:shadow-lg transition-all"
                        >
                          <div className="flex items-start gap-4">
                            {student.profilePicture || student.profilePic ? (
                              <img 
                                src={student.profilePicture || student.profilePic} 
                                alt={student.name}
                                className="w-14 h-14 rounded-full object-cover border-2 border-gray-200"
                              />
                            ) : (
                              <div className="w-14 h-14 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white text-xl font-bold">
                                {student.name?.charAt(0).toUpperCase()}
                              </div>
                            )}
                            <div className="flex-1 min-w-0">
                              <h3 className="font-semibold text-gray-900 truncate">{student.name}</h3>
                              <p className="text-sm text-gray-500 truncate">{student.email}</p>
                              <div className="flex flex-wrap gap-1 mt-2">
                                {(student.roles || ['student']).map(role => (
                                  <span key={role} className={`px-2 py-0.5 text-xs rounded-full font-medium ${
                                    role === 'admin' ? 'bg-red-100 text-red-700' :
                                    role === 'faculty' ? 'bg-purple-100 text-purple-700' :
                                    role === 'student' ? 'bg-green-100 text-green-700' :
                                    role === 'seating' ? 'bg-orange-100 text-orange-700' :
                                    role === 'eventManager' ? 'bg-blue-100 text-blue-700' :
                                    'bg-gray-100 text-gray-700'
                                  }`}>
                                    {role}
                                  </span>
                                ))}
                              </div>
                            </div>
                          </div>

                          <div className="mt-4 grid grid-cols-2 gap-2 text-sm">
                            <div className="bg-gray-50 rounded-lg p-2">
                              <div className="text-xs text-gray-500">Roll No</div>
                              <div className="font-medium text-gray-900">{student.rollNo || 'N/A'}</div>
                            </div>
                            <div className="bg-gray-50 rounded-lg p-2">
                              <div className="text-xs text-gray-500">Branch</div>
                              <div className="font-medium text-gray-900">{student.branch || student.department || 'N/A'}</div>
                            </div>
                            <div className="bg-gray-50 rounded-lg p-2">
                              <div className="text-xs text-gray-500">Semester</div>
                              <div className="font-medium text-gray-900">{student.semester || 'N/A'}</div>
                            </div>
                            <div className="bg-gray-50 rounded-lg p-2">
                              <div className="text-xs text-gray-500">Attendance</div>
                              <div className={`font-medium ${student.attendance >= 75 ? 'text-green-600' : student.attendance >= 60 ? 'text-yellow-600' : 'text-red-600'}`}>
                                {student.attendance || 0}%
                              </div>
                            </div>
                          </div>

                          {/* Action Buttons */}
                          <div className="mt-4 flex flex-wrap gap-2">
                            <button
                              onClick={() => openStudentModal(student)}
                              className="flex-1 px-3 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center justify-center gap-1"
                            >
                              <FaUser className="text-xs" /> View Profile
                            </button>
                            <button
                              onClick={() => {
                                setRegisteredStudents([student]);
                                setAttendanceStatus({ [student._id]: false });
                                setActiveSection('attendance');
                              }}
                              className="flex-1 px-3 py-2 text-sm bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center justify-center gap-1"
                            >
                              <FaClipboardCheck className="text-xs" /> Attendance
                            </button>
                            <button
                              onClick={() => {
                                setSelectedStudent(student);
                                setActiveSection('certifications');
                              }}
                              className="flex-1 px-3 py-2 text-sm bg-purple-600 text-white rounded-lg hover:bg-purple-700 flex items-center justify-center gap-1"
                            >
                              <FaFileAlt className="text-xs" /> Certificate
                            </button>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  )}

                  {/* Quick Stats */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-200">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                          <FaUserGraduate className="text-blue-600" />
                        </div>
                        <div>
                          <div className="text-2xl font-bold text-gray-900">{students.filter(s => s.roles?.includes('student')).length}</div>
                          <div className="text-xs text-gray-500">Total Students</div>
                        </div>
                      </div>
                    </div>
                    <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-200">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                          <FaUser className="text-purple-600" />
                        </div>
                        <div>
                          <div className="text-2xl font-bold text-gray-900">{students.filter(s => s.roles?.includes('faculty')).length}</div>
                          <div className="text-xs text-gray-500">Faculty Members</div>
                        </div>
                      </div>
                    </div>
                    <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-200">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center">
                          <FaUser className="text-red-600" />
                        </div>
                        <div>
                          <div className="text-2xl font-bold text-gray-900">{students.filter(s => s.roles?.includes('admin')).length}</div>
                          <div className="text-xs text-gray-500">Admins</div>
                        </div>
                      </div>
                    </div>
                    <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-200">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                          <FaChartLine className="text-green-600" />
                        </div>
                        <div>
                          <div className="text-2xl font-bold text-gray-900">
                            {Math.round(students.reduce((acc, s) => acc + (s.attendance || 0), 0) / (students.length || 1))}%
                          </div>
                          <div className="text-xs text-gray-500">Avg Attendance</div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Courses */}
              {activeSection === 'courses' && (
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-2xl font-bold text-gray-900">My Courses</h2>
                      <p className="text-gray-600 mt-1">Manage your courses and enrolled students</p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => setCourseModalOpen(true)}
                        className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors flex items-center gap-2"
                      >
                        <FaPlus /> Quick Create
                      </button>
                      <button
                        onClick={() => setEnhancedCourseModalOpen(true)}
                        className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
                      >
                        <FaPlus /> Create with Auto-Enroll
                      </button>
                    </div>
                  </div>

                  {/* Course List */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {courses.length === 0 ? (
                      <div className="col-span-full text-center py-12 bg-white rounded-lg border border-gray-200">
                        <FaBook className="text-5xl text-gray-300 mx-auto mb-4" />
                        <p className="text-gray-500">No courses found. Create your first course.</p>
                      </div>
                    ) : (
                      courses.map((course) => (
                        <div key={course._id} className="bg-white rounded-lg p-5 shadow-sm border border-gray-200 hover:shadow-md transition-shadow">
                          <div className="flex items-start justify-between">
                            <div>
                              <h3 className="font-semibold text-gray-900">{course.title || course.name}</h3>
                              <p className="text-sm text-gray-500 mt-1">{course.branch} - Year {course.year}</p>
                              <p className="text-xs text-gray-400 mt-1">Section: {course.section || 'N/A'}</p>
                            </div>
                            <span className="px-2 py-1 bg-blue-50 text-blue-600 text-xs rounded-full">
                              {course.students?.length || 0} students
                            </span>
                          </div>
                          <div className="mt-4 flex gap-2">
                            <button
                              onClick={() => { setSelectedCourseId(course._id); setActiveSection('attendance'); }}
                              className="flex-1 px-3 py-2 text-sm bg-gray-100 text-gray-700 rounded hover:bg-gray-200"
                            >
                              Attendance
                            </button>
                            <button
                              onClick={() => { setSelectedCourseId(course._id); setActiveSection('assignments'); }}
                              className="flex-1 px-3 py-2 text-sm bg-gray-100 text-gray-700 rounded hover:bg-gray-200"
                            >
                              Assignments
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* Assignments */}
              {activeSection === 'assignments' && (
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-2xl font-bold text-gray-900">Assignments</h2>
                      <p className="text-gray-600 mt-1">Create and manage assignments for your courses</p>
                    </div>
                  </div>
                  <AssignmentForm courses={courses} onCreated={() => fetchAssignments()} />
                  <AssignmentList assignments={assignments} refresh={() => fetchAssignments()} />
                </div>
              )}

              {/* Attendance */}
              {activeSection === 'attendance' && (
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-2xl font-bold text-gray-900">Mark Attendance</h2>
                      <p className="text-gray-600 mt-1">Record student attendance for your courses</p>
                    </div>
                    {/* Toggle between manual and CSV upload */}
                    <div className="flex bg-gray-100 rounded-lg p-1">
                      <button
                        onClick={() => setAttendanceViewMode('manual')}
                        className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                          attendanceViewMode === 'manual'
                            ? 'bg-white text-blue-600 shadow-sm'
                            : 'text-gray-600 hover:text-gray-900'
                        }`}
                      >
                        Manual Entry
                      </button>
                      <button
                        onClick={() => setAttendanceViewMode('csv')}
                        className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 ${
                          attendanceViewMode === 'csv'
                            ? 'bg-white text-blue-600 shadow-sm'
                            : 'text-gray-600 hover:text-gray-900'
                        }`}
                      >
                        <FaUpload className="text-xs" /> CSV Upload
                      </button>
                    </div>
                  </div>

                  {/* CSV Upload Mode */}
                  {attendanceViewMode === 'csv' && (
                    <CSVAttendanceUpload 
                      courses={courses} 
                      onUploadComplete={() => {
                        // Optionally refresh data after upload
                        if (selectedCourseId) fetchRegisteredStudents(selectedCourseId);
                      }}
                    />
                  )}

                  {/* Manual Entry Mode - Course Selection */}
                  {attendanceViewMode === 'manual' && (
                  <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
                    <div className="flex flex-wrap items-center gap-4 mb-6">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Select Course (Optional)</label>
                        <select
                          className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                          value={selectedCourseId || ''}
                          onChange={(e) => { 
                            setSelectedCourseId(e.target.value); 
                            if (e.target.value) {
                              fetchRegisteredStudents(e.target.value);
                            } else {
                              // Show all students if no course selected
                              setRegisteredStudents(students);
                              const initialStatus = {};
                              students.forEach(s => { initialStatus[s._id] = false; });
                              setAttendanceStatus(initialStatus);
                            }
                          }}
                        >
                          <option value="">All Students (No Course Filter)</option>
                          {courses.map(c => (
                            <option key={c._id} value={c._id}>{c.title || c.name} - {c.branch}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
                        <input
                          type="date"
                          value={attendanceDate}
                          onChange={(e) => setAttendanceDate(e.target.value)}
                          className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">&nbsp;</label>
                        <button
                          onClick={() => {
                            // Load all students for attendance
                            setRegisteredStudents(students);
                            const initialStatus = {};
                            students.forEach(s => { initialStatus[s._id] = false; });
                            setAttendanceStatus(initialStatus);
                          }}
                          className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200"
                        >
                          Load All Students ({students.length})
                        </button>
                      </div>
                    </div>

                    {/* Student Attendance List - Show if we have students to display */}
                    {(registeredStudents.length > 0 || students.length > 0) ? (
                      <div>
                        <div className="flex items-center justify-between mb-4">
                          <p className="text-sm text-gray-600">
                            {registeredStudents.length || students.length} students | 
                            <span className="text-green-600 ml-1">{Object.values(attendanceStatus).filter(Boolean).length} present</span> |
                            <span className="text-red-600 ml-1">{Object.values(attendanceStatus).filter(v => v === false).length} absent</span>
                          </p>
                          <div className="flex gap-2">
                            <button
                              onClick={() => {
                                // Mark all present
                                const allPresent = {};
                                (registeredStudents.length ? registeredStudents : students).forEach(s => {
                                  allPresent[s._id] = true;
                                });
                                setAttendanceStatus(allPresent);
                              }}
                              className="px-3 py-1 text-sm bg-green-100 text-green-700 rounded hover:bg-green-200"
                            >
                              Mark All Present
                            </button>
                            <button
                              onClick={() => {
                                // Mark all absent
                                const allAbsent = {};
                                (registeredStudents.length ? registeredStudents : students).forEach(s => {
                                  allAbsent[s._id] = false;
                                });
                                setAttendanceStatus(allAbsent);
                              }}
                              className="px-3 py-1 text-sm bg-red-100 text-red-700 rounded hover:bg-red-200"
                            >
                              Mark All Absent
                            </button>
                            <button
                              onClick={handleMarkAttendance}
                              disabled={attendanceLoading}
                              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
                            >
                              {attendanceLoading ? 'Saving...' : 'Save Attendance'}
                            </button>
                          </div>
                        </div>

                        <div className="overflow-x-auto max-h-[500px] overflow-y-auto">
                          <table className="w-full">
                            <thead className="bg-gray-50 sticky top-0">
                              <tr>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700">Student</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700">Roll No / Branch</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700">Roles</th>
                                <th className="px-4 py-3 text-center text-xs font-semibold text-gray-700">Status</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-200">
                              {(registeredStudents.length ? registeredStudents : students).map((student) => (
                                <tr key={student._id} className="hover:bg-gray-50">
                                  <td className="px-4 py-3">
                                    <div className="flex items-center gap-3">
                                      {student.profilePicture || student.profilePic ? (
                                        <img 
                                          src={student.profilePicture || student.profilePic} 
                                          alt={student.name}
                                          className="w-8 h-8 rounded-full object-cover"
                                        />
                                      ) : (
                                        <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white text-sm font-medium">
                                          {student.name?.charAt(0).toUpperCase()}
                                        </div>
                                      )}
                                      <div>
                                        <p className="font-medium text-gray-900">{student.name}</p>
                                        <p className="text-xs text-gray-500">{student.email}</p>
                                      </div>
                                    </div>
                                  </td>
                                  <td className="px-4 py-3 text-sm text-gray-600">
                                    <div>{student.rollNo || 'N/A'}</div>
                                    <div className="text-xs text-gray-400">{student.branch || student.department || '—'}</div>
                                  </td>
                                  <td className="px-4 py-3">
                                    <div className="flex flex-wrap gap-1">
                                      {(student.roles || ['student']).map(role => (
                                        <span key={role} className={`px-1.5 py-0.5 text-[10px] rounded font-medium ${
                                          role === 'admin' ? 'bg-red-100 text-red-700' :
                                          role === 'faculty' ? 'bg-purple-100 text-purple-700' :
                                          role === 'student' ? 'bg-green-100 text-green-700' :
                                          'bg-gray-100 text-gray-700'
                                        }`}>
                                          {role}
                                        </span>
                                      ))}
                                    </div>
                                  </td>
                                  <td className="px-4 py-3 text-center">
                                    <button
                                      onClick={() => setAttendanceStatus(prev => ({
                                        ...prev,
                                        [student._id]: !prev[student._id]
                                      }))}
                                      className={`px-4 py-1 rounded-full text-sm font-medium transition-colors ${
                                        attendanceStatus[student._id]
                                          ? 'bg-green-100 text-green-700 hover:bg-green-200'
                                          : 'bg-red-100 text-red-700 hover:bg-red-200'
                                      }`}
                                    >
                                      {attendanceStatus[student._id] ? 'Present' : 'Absent'}
                                    </button>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>

                        {(registeredStudents.length === 0 && students.length === 0) && (
                          <div className="text-center py-8 text-gray-500">
                            No students found in database. Students need to register first.
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="text-center py-12 text-gray-500">
                        <FaClipboardCheck className="text-5xl text-gray-300 mx-auto mb-4" />
                        <p className="mb-4">Click "Load All Students" to view all students from database</p>
                        <button
                          onClick={() => {
                            setRegisteredStudents(students);
                            const initialStatus = {};
                            students.forEach(s => { initialStatus[s._id] = false; });
                            setAttendanceStatus(initialStatus);
                          }}
                          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                        >
                          Load All Students ({students.length})
                        </button>
                      </div>
                    )}
                  </div>
                  )}
                </div>
              )}

              {/* Live classes */}
              {activeSection === 'live-classes' && (
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-2xl font-bold text-gray-900">Live Classes</h2>
                      <p className="text-gray-600 mt-1">Manage your online teaching sessions</p>
                    </div>
                    <button
                      onClick={() => openLiveClassModal()}
                      className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                    >
                      <FaPlus /> Add Live Class
                    </button>
                  </div>

                  {/* Live Classes Grid */}
                  {loading ? (
                    <div className="text-center py-12">Loading live classes...</div>
                  ) : liveClasses.length === 0 ? (
                    <div className="bg-white rounded-xl p-12 text-center">
                      <FaVideo className="text-6xl text-gray-300 mx-auto mb-4" />
                      <p className="text-gray-500">No live classes yet. Create one to get started!</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      {liveClasses.map((liveClass) => (
                        <div key={liveClass._id} className="bg-white rounded-xl p-6 shadow-lg border border-gray-200 hover:shadow-xl transition-shadow">
                          <div className="flex items-start justify-between mb-4">
                            <div>
                              <h3 className="text-lg font-bold text-gray-900">{liveClass.subject || liveClass.title || 'Untitled'}</h3>
                              <p className="text-sm text-gray-500 mt-1">{liveClass.courseCode || 'N/A'} - {liveClass.section || 'N/A'}</p>
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => openLiveClassModal(liveClass)}
                                className="px-3 py-1 text-sm bg-blue-100 text-blue-600 rounded hover:bg-blue-200"
                              >
                                Edit
                              </button>
                              <button
                                onClick={() => handleDeleteLiveClass(liveClass._id)}
                                className="px-3 py-1 text-sm bg-red-100 text-red-600 rounded hover:bg-red-200"
                              >
                                Delete
                              </button>
                            </div>
                          </div>

                          <div className="space-y-2 mb-4">
                            <div className="flex items-center gap-2 text-gray-700">
                              <FaVideo className="text-blue-600" />
                              <span className="text-sm">{liveClass.platform || 'Google Meet'}</span>
                            </div>
                            <div className="flex items-center gap-2 text-gray-700">
                              <FaCalendar className="text-green-600" />
                              <span className="text-sm">{liveClass.time || 'Not scheduled'}</span>
                            </div>
                            <div className="flex items-center gap-2 text-gray-700">
                              <FaClock className="text-orange-600" />
                              <span className="text-sm">{liveClass.duration || 60} minutes</span>
                            </div>
                          </div>

                          {liveClass.meetLink && (
                            <a
                              href={liveClass.meetLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="block w-full px-4 py-2 bg-blue-400 text-white rounded-lg hover:bg-green-700 text-center text-sm font-medium"
                            >
                              Join Session
                            </a>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Analytics - Enhanced Real-Time Dashboard */}
              {activeSection === 'analytics' && (
                <div className="space-y-6">
                  <RealAnalyticsDashboard courses={courses} />
                  
                  {/* Legacy Analytics Components */}
                  <div className="mt-8">
                    <h3 className="text-xl font-bold text-gray-900 mb-4">Additional Insights</h3>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      <Leaderboard students={students} />
                      <AttendanceAnalytics students={students} overview={analyticsOverview} />
                    </div>
                  </div>
                </div>
              )}

              {/* Certifications - Enhanced with QR Codes */}
              {activeSection === 'certifications' && (
                <EnhancedCertificateIssuer students={students} courses={courses} />
              )}

              {/* Profile */}
              {activeSection === 'profile' && (
                <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
                  <h2 className="text-2xl font-bold text-gray-900 mb-6">Faculty Profile</h2>
                  <div className="space-y-4">
                    <div className="flex items-center gap-4">
                      {user?.profilePic ? (
                        <img src={user.profilePic} alt={user.name} className="w-20 h-20 rounded-full object-cover" />
                      ) : (
                        <div className="w-20 h-20 bg-blue-600 rounded-full flex items-center justify-center text-white text-2xl font-bold">
                          {user?.name?.charAt(0).toUpperCase()}
                        </div>
                      )}
                      <div>
                        <h3 className="text-xl font-semibold text-gray-900">{user?.name}</h3>
                        <p className="text-gray-600">{user?.email}</p>
                        <p className="text-gray-600">{user?.department || 'Faculty Member'}</p>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
                      <div className="p-4 bg-gray-50 rounded-lg">
                        <p className="text-sm text-gray-600">Total Courses</p>
                        <p className="text-2xl font-bold text-gray-900">{courses.length}</p>
                      </div>
                      <div className="p-4 bg-gray-50 rounded-lg">
                        <p className="text-sm text-gray-600">Total Students</p>
                        <p className="text-2xl font-bold text-gray-900">{students.length}</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
          )}

          {/* Floating Action Button */}
          <motion.button
            whileHover={{ scale: 1.06 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setActiveSection('assignments')}
            className="fixed z-50 right-6 bottom-6 w-16 h-16 rounded-full bg-blue-600 text-white shadow-lg flex items-center justify-center hover:shadow-xl"
            aria-label="Create"
          >
            <FaPlus className="text-2xl" />
          </motion.button>

          {/* Course Creation Modal */}
          {courseModalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
              <div className="bg-white rounded-lg p-6 w-full max-w-md shadow-lg">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-xl font-bold text-gray-900">Create New Course</h3>
                  <button onClick={() => setCourseModalOpen(false)} className="text-gray-500 hover:text-gray-700 text-xl">
                    <FaTimes />
                  </button>
                </div>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Course Title *</label>
                    <input
                      type="text"
                      value={courseForm.title}
                      onChange={(e) => setCourseForm(prev => ({ ...prev, title: e.target.value }))}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      placeholder="e.g., Data Structures"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Branch *</label>
                    <input
                      type="text"
                      value={courseForm.branch}
                      onChange={(e) => setCourseForm(prev => ({ ...prev, branch: e.target.value }))}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      placeholder="e.g., CSE, ECE, ME"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Year *</label>
                      <select
                        value={courseForm.year}
                        onChange={(e) => setCourseForm(prev => ({ ...prev, year: e.target.value }))}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="">Select Year</option>
                        <option value="1">1st Year</option>
                        <option value="2">2nd Year</option>
                        <option value="3">3rd Year</option>
                        <option value="4">4th Year</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Section</label>
                      <input
                        type="text"
                        value={courseForm.section}
                        onChange={(e) => setCourseForm(prev => ({ ...prev, section: e.target.value }))}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        placeholder="e.g., A, B, C"
                      />
                    </div>
                  </div>
                  <div className="flex gap-3 mt-6">
                    <button
                      onClick={() => setCourseModalOpen(false)}
                      className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleCreateCourse}
                      disabled={courseLoading}
                      className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
                    >
                      {courseLoading ? 'Creating...' : 'Create Course'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Enhanced Course Modal with Auto-Enrollment */}
          <EnhancedCourseModal
            isOpen={enhancedCourseModalOpen}
            onClose={() => setEnhancedCourseModalOpen(false)}
            onCreated={() => {
              setEnhancedCourseModalOpen(false);
              fetchCourses();
            }}
          />

          {/* Live Class Modal */}
          {showLiveClassModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
              <div className="bg-white rounded-lg p-8 w-full max-w-md shadow-lg max-h-[90vh] overflow-y-auto">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-2xl font-bold text-gray-900">
                    {editingLiveClass ? 'Edit Live Class' : 'Create Live Class'}
                  </h3>
                  <button
                    onClick={() => setShowLiveClassModal(false)}
                    className="text-gray-500 hover:text-gray-700 text-2xl"
                  >
                    ×
                  </button>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Subject *</label>
                    <input
                      type="text"
                      placeholder="e.g., Data Structures Lecture"
                      value={liveClassForm.subject}
                      onChange={(e) => setLiveClassForm({ ...liveClassForm, subject: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Course Code</label>
                      <input
                        type="text"
                        placeholder="CS201"
                        value={liveClassForm.courseCode}
                        onChange={(e) => setLiveClassForm({ ...liveClassForm, courseCode: e.target.value })}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Section</label>
                      <input
                        type="text"
                        placeholder="A"
                        value={liveClassForm.section}
                        onChange={(e) => setLiveClassForm({ ...liveClassForm, section: e.target.value })}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Platform</label>
                    <select
                      value={liveClassForm.platform}
                      onChange={(e) => setLiveClassForm({ ...liveClassForm, platform: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    >
                      <option>Google Meet</option>
                      <option>Zoom</option>
                      <option>Teams</option>
                      <option>Jitsi</option>
                      <option>Custom</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Meeting Link *</label>
                    <input
                      type="url"
                      placeholder="https://meet.google.com/..."
                      value={liveClassForm.meetLink}
                      onChange={(e) => setLiveClassForm({ ...liveClassForm, meetLink: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Time *</label>
                      <input
                        type="time"
                        value={liveClassForm.time}
                        onChange={(e) => setLiveClassForm({ ...liveClassForm, time: e.target.value })}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Duration (min)</label>
                      <input
                        type="number"
                        min="15"
                        max="480"
                        value={liveClassForm.duration}
                        onChange={(e) => setLiveClassForm({ ...liveClassForm, duration: e.target.value })}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex gap-3 mt-6">
                  <button
                    onClick={handleSaveLiveClass}
                    className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium"
                  >
                    {editingLiveClass ? 'Update' : 'Create'}
                  </button>
                  <button
                    onClick={() => setShowLiveClassModal(false)}
                    className="flex-1 px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 font-medium"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Student Management Modal */}
          {showStudentModal && selectedStudent && (
            <div className="fixed inset-0 z-60 flex items-center justify-center">
              <div className="absolute inset-0 bg-black/40" onClick={closeStudentModal}></div>
              <div className="relative bg-white rounded-lg p-6 w-full max-w-md shadow-lg">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3">
                    {selectedStudent.profilePicture ? (
                      <img src={selectedStudent.profilePicture} alt={selectedStudent.name} className="w-12 h-12 rounded-full object-cover" />
                    ) : (
                      <div className="w-12 h-12 rounded-full bg-blue-600 flex items-center justify-center text-white font-semibold">{selectedStudent.name?.charAt(0)?.toUpperCase()}</div>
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

