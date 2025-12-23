import React from "react";
import { motion } from "framer-motion";
import {
  FaBook,
  FaClipboardList,
  FaChartLine,
  FaCalendarCheck,
  FaTrophy,
  FaBullhorn,
  FaClock,
  FaUserGraduate,
  FaMedal,
  FaRocket,
  FaStar,
  FaUsers,
} from "react-icons/fa";
import {
  AreaChart,
  Area,
  XAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  YAxis,
  CartesianGrid,
} from "recharts";
import Sidebar from "./Sidebar";

export default function StudentDashboard() {
  // 📊 Performance
  const performanceData = [
    { month: "Jun", grade: 80 },
    { month: "Jul", grade: 85 },
    { month: "Aug", grade: 89 },
    { month: "Sep", grade: 91 },
    { month: "Oct", grade: 94 },
    { month: "Nov", grade: 96 },
  ];

  // 🎯 Attendance
  const attendanceData = [
    { name: "Present", value: 92 },
    { name: "Absent", value: 8 },
  ];

  // 🎓 Skills
  const skillProgress = [
    { skill: "React.js", progress: 90 },
    { skill: "Machine Learning", progress: 75 },
    { skill: "Python", progress: 95 },
    { skill: "Data Structures", progress: 88 },
  ];

  const COLORS = ["#0284C7", "#E0E7FF"];

  const quickStats = [
    { title: "Courses Enrolled", value: 8, icon: <FaBook />, color: "from-sky-400 to-sky-600" },
    { title: "Assignments Due", value: 2, icon: <FaClipboardList />, color: "from-indigo-400 to-sky-500" },
    { title: "Attendance", value: "95%", icon: <FaCalendarCheck />, color: "from-cyan-400 to-teal-500" },
    { title: "Achievements", value: 5, icon: <FaTrophy />, color: "from-blue-400 to-emerald-500" },
  ];

  const activities = [
    "Submitted AI Project – Neural Networks",
    "Completed React Quiz – 95%",
    "Earned Certificate – ML Fundamentals",
    "Joined HackHub 2025 Workshop",
  ];

  const recommendedCourses = [
    { name: "Advanced React Development", level: "Intermediate", instructor: "John Mathew" },
    { name: "AI for Beginners", level: "Beginner", instructor: "Dr. Priya Sharma" },
    { name: "Cloud Computing Basics", level: "Intermediate", instructor: "Ankit Raj" },
  ];

  const announcements = [
    "CodeSphere 2025 starts next week",
    "Deadline: AI Project — Nov 10",
    "TechFest 2025 registrations open",
  ];

  return (
    <div className="flex bg-gradient-to-br from-sky-50 via-sky-100 to-sky-200 min-h-screen w-screen text-sky-900 overflow-hidden">
      {/* 📚 Sidebar */}
      <Sidebar />

      {/* 🌐 Main Content */}
      <motion.div
        className="flex-1 ml-64 min-h-screen overflow-y-auto py-10 px-10 transition-all duration-500"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.8 }}
      >
        {/* Header */}
        <motion.div
          className="bg-gradient-to-r from-sky-500 via-indigo-500 to-blue-600 text-white rounded-3xl p-10 shadow-2xl flex flex-col md:flex-row justify-between items-center mb-12"
          whileHover={{ scale: 1.01 }}
        >
          <div>
            <h1 className="text-5xl font-extrabold mb-2 drop-shadow-lg">
              Welcome, Srinath 👋
            </h1>
            <p className="text-lg opacity-90">
              Your AI-powered student learning analytics dashboard.
            </p>
          </div>
          <div className="bg-white/25 backdrop-blur-md px-8 py-4 rounded-2xl shadow-lg mt-6 md:mt-0 text-center">
            <FaUserGraduate className="text-white text-5xl mx-auto mb-2" />
            <h3 className="text-lg font-bold">Student</h3>
            <p className="text-sm opacity-90">CSE | MLRIT</p>
          </div>
        </motion.div>

        {/* Quick Stats */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-16">
          {quickStats.map((stat, i) => (
            <motion.div
              key={i}
              whileHover={{ scale: 1.07 }}
              className={`bg-gradient-to-br ${stat.color} text-white rounded-3xl p-8 flex flex-col items-center shadow-lg hover:shadow-2xl`}
            >
              <div className="text-4xl mb-2">{stat.icon}</div>
              <h3 className="text-lg font-semibold">{stat.title}</h3>
              <p className="text-3xl font-extrabold mt-2">{stat.value}</p>
            </motion.div>
          ))}
        </section>

        {/* Charts */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-10 mb-16">
          {/* Performance Chart */}
          <motion.div
            className="bg-white/80 backdrop-blur-xl rounded-3xl p-8 shadow-xl border border-sky-100"
            whileHover={{ scale: 1.02 }}
          >
            <h2 className="text-2xl font-bold text-sky-900 mb-4">
              Performance Overview
            </h2>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={performanceData}>
                  <defs>
                    <linearGradient id="colorGrade" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#0284C7" stopOpacity={0.7} />
                      <stop offset="100%" stopColor="#BAE6FD" stopOpacity={0.1} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="month" />
                  <Tooltip />
                  <Area
                    type="monotone"
                    dataKey="grade"
                    stroke="#0284C7"
                    strokeWidth={3}
                    fill="url(#colorGrade)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </motion.div>

          {/* Attendance Chart */}
          <motion.div
            className="bg-white/80 backdrop-blur-xl rounded-3xl p-8 shadow-xl border border-sky-100"
            whileHover={{ scale: 1.02 }}
          >
            <h2 className="text-2xl font-bold text-sky-900 mb-4">
              📅 Attendance Tracker
            </h2>
            <div className="flex justify-center h-72">
              <ResponsiveContainer width="80%" height="100%">
                <PieChart>
                  <Pie data={attendanceData} cx="50%" cy="50%" outerRadius={90} dataKey="value">
                    {attendanceData.map((entry, index) => (
                      <Cell key={index} fill={COLORS[index]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <p className="text-center text-sky-800 mt-3 font-semibold">
              92% Attendance — Excellent consistency 💪
            </p>
          </motion.div>
        </section>

        {/* Skill Progress */}
        <section className="bg-white/80 backdrop-blur-lg rounded-3xl p-8 shadow-xl border border-sky-100 mb-16">
          <h2 className="text-2xl font-bold text-sky-900 mb-4">🚀 Skill Progress Tracker</h2>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={skillProgress}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="skill" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="progress" fill="#0284C7" radius={[10, 10, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Recommended Courses + Community */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-10 mb-16">
          {/* Recommended */}
          <motion.div
            className="bg-white/80 rounded-3xl p-8 shadow-xl border border-sky-100"
            whileHover={{ scale: 1.01 }}
          >
            <div className="flex items-center gap-3 mb-4">
              <FaRocket className="text-sky-700 text-2xl" />
              <h2 className="text-2xl font-bold text-sky-900">Recommended Courses</h2>
            </div>
            <ul className="space-y-3">
              {recommendedCourses.map((course, i) => (
                <li
                  key={i}
                  className="flex justify-between items-center bg-sky-50 rounded-xl px-4 py-3 hover:bg-sky-100 transition"
                >
                  <div>
                    <h4 className="font-semibold">{course.name}</h4>
                    <p className="text-sm text-sky-700">
                      {course.level} • {course.instructor}
                    </p>
                  </div>
                  <FaStar className="text-sky-500 text-xl" />
                </li>
              ))}
            </ul>
          </motion.div>

          {/* Community */}
          <motion.div
            className="bg-gradient-to-br from-sky-500 to-blue-600 text-white rounded-3xl p-8 shadow-xl"
            whileHover={{ scale: 1.01 }}
          >
            <div className="flex items-center gap-3 mb-3">
              <FaUsers className="text-white text-2xl" />
              <h2 className="text-2xl font-bold">Community Highlights</h2>
            </div>
            <ul className="space-y-2">
              <li>💬 20 new discussions in CSE Community</li>
              <li>🏆 Top contributor: <strong>Srinath</strong> (42 posts)</li>
              <li>📁 Shared 15 new project resources this week!</li>
            </ul>
          </motion.div>
        </section>

        {/* Announcements + Activities */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-10 mb-20">
          <motion.div
            className="bg-white/80 rounded-3xl p-8 shadow-xl border border-sky-100"
            whileHover={{ scale: 1.01 }}
          >
            <div className="flex items-center gap-3 mb-3">
              <FaClock className="text-sky-700 text-2xl" />
              <h2 className="text-2xl font-bold text-sky-900">Recent Activities</h2>
            </div>
            <ul className="space-y-3">
              {activities.map((act, i) => (
                <li
                  key={i}
                  className="flex items-center gap-3 bg-sky-50 rounded-lg px-4 py-2 text-sky-800 hover:bg-sky-100 transition"
                >
                  <span className="text-lg">📘</span> {act}
                </li>
              ))}
            </ul>
          </motion.div>

          <motion.div
            className="bg-gradient-to-br from-sky-400 to-sky-600 text-white rounded-3xl p-8 shadow-xl"
            whileHover={{ scale: 1.02 }}
          >
            <div className="flex items-center gap-3 mb-3">
              <FaBullhorn className="text-white text-2xl" />
              <h2 className="text-2xl font-bold">Announcements</h2>
            </div>
            <ul className="text-sm space-y-2">
              {announcements.map((a, i) => (
                <li key={i}>{a}</li>
              ))}
            </ul>
          </motion.div>
        </section>

        {/* Footer */}
        <footer className="text-center text-sky-800 text-sm pb-4 opacity-80">
          © {new Date().getFullYear()} LearnSphere LMS — Empowering Smart Learning 🌐
        </footer>
      </motion.div>
    </div>
  );
}
