import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import axios from 'axios';
import { useAuth } from "../context/AuthContext";
import { 
  FaHome, FaBook, FaFileAlt, FaTasks, FaClipboardCheck, 
  FaUserGraduate, FaBullhorn, FaVideo, FaClipboardList,
  FaChair, FaCheckCircle, FaUsers, FaMedal, FaRobot,
  FaTrophy, FaChartLine, FaUser, FaBars, FaTimes,
  FaSearch, FaBell, FaCog, FaSignOutAlt
} from 'react-icons/fa';

const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const SIDEBAR_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: FaHome },
  { id: 'students', label: 'Students', icon: FaUserGraduate },
  { id: 'courses', label: 'My Courses', icon: FaBook },
  { id: 'attendance', label: 'Attendance', icon: FaClipboardCheck },
  { id: 'assignments', label: 'Assignments', icon: FaTasks },
  { id: 'quizzes', label: 'Quizzes', icon: FaClipboardList },
  { id: 'notes', label: 'Course Notes', icon: FaFileAlt },
  { id: 'announcements', label: 'Announcements', icon: FaBullhorn },
  { id: 'exams', label: 'Exam Management', icon: FaClipboardList },
  { id: 'analytics', label: 'Analytics', icon: FaChartLine },
  { id: 'profile', label: 'Profile', icon: FaUser },
];

export default function FacultyDashboard() {
  const { user } = useAuth();
  const [activeSection, setActiveSection] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [loading, setLoading] = useState(true);
  
  // Data states
  const [students, setStudents] = useState([]);
  const [courses, setCourses] = useState([]);
  const [recentActivity, setRecentActivity] = useState([]);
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
      const response = await axios.get(`${API_BASE.replace(/\/\/$/, '')}/admin/users?role=student`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      const studentData = (response.data || []).map(student => {
        // Validate and sanitize profile picture URL
        let profilePic = student.profilePic;
        if (profilePic) {
          if (typeof profilePic === 'string') {
            if (profilePic.startsWith('data:') && !profilePic.includes(',')) {
              profilePic = null;
            } else if (profilePic && !profilePic.startsWith('http') && !profilePic.startsWith('data:')) {
              profilePic = `${API_BASE.replace(/\/\/$/, '')}/${profilePic.replace(/\\/g, '/').replace(/^\//, '')}`;
            }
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
      const response = await axios.get(`${API_BASE.replace(/\/\/$/, '')}/faculty/courses`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setCourses(response.data || []);
      setStats(prev => ({ ...prev, totalCourses: response.data?.length || 0 }));
    } catch (error) {
      console.error('Error fetching courses:', error);
    }
  };

  // Fetch dashboard data
  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      await Promise.all([
        fetchStudents(),
        fetchCourses()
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
                <div className="w-10 h-10 bg-gradient-to-r from-blue-600 to-purple-600 rounded-lg flex items-center justify-center">
                  <FaBook className="text-white text-lg" />
                </div>
                <div className="hidden sm:block">
                  <h1 className="text-xl font-bold text-gray-900">ACADEX</h1>
                  <p className="text-xs text-gray-500">Faculty Portal</p>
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
                        <span className="font-medium">{item.label}</span>
                      </button>
                    );
                  })}
                </nav>

                {/* Logout */}
                <div className="absolute bottom-4 left-0 right-0 px-3">
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-red-600 hover:bg-red-50 transition-all"
                  >
                    <FaSignOutAlt className="text-lg" />
                    <span className="font-medium">Logout</span>
                  </button>
                </div>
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
                  </div>

                  {/* Stats Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
                    <motion.div 
                      whileHover={{ scale: 1.02, y: -4 }}
                      transition={{ type: "spring", stiffness: 300 }}
                      className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100 hover:shadow-xl transition-shadow"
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
                        <span className="inline-flex items-center gap-1 text-green-600 font-semibold">
                          <span className="w-2 h-2 bg-green-600 rounded-full animate-pulse"></span>
                          Active
                        </span>
                      </div>
                    </motion.div>

                    <motion.div 
                      whileHover={{ scale: 1.02, y: -4 }}
                      transition={{ type: "spring", stiffness: 300 }}
                      className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100 hover:shadow-xl transition-shadow"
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
                      </div>
                    </motion.div>

                    <motion.div 
                      whileHover={{ scale: 1.02, y: -4 }}
                      transition={{ type: "spring", stiffness: 300 }}
                      className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100 hover:shadow-xl transition-shadow"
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
                          Good
                        </span>
                      </div>
                    </motion.div>

                    <motion.div 
                      whileHover={{ scale: 1.02, y: -4 }}
                      transition={{ type: "spring", stiffness: 300 }}
                      className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100 hover:shadow-xl transition-shadow"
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

              {/* Other sections placeholder */}
              {!['dashboard', 'students'].includes(activeSection) && (
                <div className="bg-white rounded-xl p-12 shadow-sm border border-gray-200 text-center">
                  <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    {SIDEBAR_ITEMS.find(item => item.id === activeSection)?.icon && 
                      React.createElement(SIDEBAR_ITEMS.find(item => item.id === activeSection).icon, {
                        className: "text-4xl text-gray-400"
                      })
                    }
                  </div>
                  <h3 className="text-xl font-bold text-gray-900 mb-2">
                    {SIDEBAR_ITEMS.find(item => item.id === activeSection)?.label}
                  </h3>
                  <p className="text-gray-600 mb-6">
                    This section is under development. Use the existing components from your faculty dashboard.
                  </p>
                  <button
                    onClick={() => setActiveSection('dashboard')}
                    className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    Back to Dashboard
                  </button>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}

