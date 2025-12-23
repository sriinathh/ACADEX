import React, { useContext } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";

import {
  FaHome,
  FaBook,
  FaClipboardList,
  FaChartLine,
  FaCalendarCheck,
  FaCertificate,
  FaTasks,
  FaMedal,
  FaUsers,
  FaBullhorn,
  FaRobot,
  FaVideo,
  FaSignOutAlt,
  FaUserCircle,
} from "react-icons/fa";

// ✅ Correct AuthContext import
import { AuthContext } from "../context/AuthContext";

export default function Sidebar() {
  const navigate = useNavigate();
  const { user, setUser } = useContext(AuthContext);

  const logout = () => {
    localStorage.removeItem("token");
    setUser(null);
    navigate("/student-auth"); // Redirect to login page
  };

  const links = [
    { to: "/home/dashboard", label: "Dashboard", icon: <FaHome /> },
    { to: "/student/courses", label: "My Courses", icon: <FaBook /> },
    { to: "/student/assignments", label: "Assignments", icon: <FaClipboardList /> },
    { to: "/student/performance", label: "Performance", icon: <FaChartLine /> },
    { to: "/student/attendance", label: "Attendance", icon: <FaCalendarCheck /> },
    { to: "/student/certifications", label: "Certifications", icon: <FaCertificate /> },
    { to: "/student/quizzes", label: "Quizzes", icon: <FaTasks /> },
    { to: "/student/activities", label: "Activities", icon: <FaMedal /> },

    // Community
    { to: "/student/community", label: "Community 💬", icon: <FaUsers /> },

    // AI Chatbot
    { to: "/student/chatbot", label: "AI Chatbot 🤖", icon: <FaRobot /> },

    // Resources
    { to: "/student/resources/video-to-pdf", label: "Video → PDF", icon: <FaVideo /> },

    // Announcements
    { to: "/student/announcements", label: "Announcements", icon: <FaBullhorn /> },
  ];

  return (
    <motion.aside
      initial={{ x: -50, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      transition={{ duration: 0.5 }}
      className="fixed left-0 top-0 h-screen w-64 bg-gradient-to-b from-indigo-900 via-sky-900 to-sky-800 text-white shadow-2xl z-50 flex flex-col justify-between border-r border-white/10"
    >
      {/* TOP SECTION */}
      <div>
        <div className="px-6 py-6 border-b border-white/10">
          <motion.h1
            className="text-2xl font-bold tracking-wide"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
          >
            LearnSphere
          </motion.h1>
          <p className="text-sm text-white/70">Smart LMS Platform</p>
        </div>

        {/* NAVIGATION LINKS */}
        <nav className="mt-5 px-3 space-y-2 overflow-y-auto no-scrollbar">
          {links.map((link, index) => (
            <motion.div
              key={index}
              whileHover={{ scale: 1.04, x: 6 }}
              transition={{ type: "spring", stiffness: 300 }}
            >
              <NavLink
                to={link.to}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition ${
                    isActive
                      ? "bg-white/20 text-white shadow-inner ring-1 ring-white/20"
                      : "text-white/80 hover:bg-white/10 hover:text-white"
                  }`
                }
              >
                <span className="text-sky-300 text-lg">{link.icon}</span>
                <span>{link.label}</span>
              </NavLink>
            </motion.div>
          ))}
        </nav>
      </div>

      {/* PROFILE + LOGOUT */}
      <motion.div
        className="px-5 py-5 bg-white/10 backdrop-blur-md border-t border-white/10"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
      >
        {/* Profile Section */}
        <div
          onClick={() => navigate("/home/profile")}
          className="flex items-center gap-3 mb-3 p-2 bg-white/10 rounded-lg hover:bg-white/20 cursor-pointer transition"
        >
          <img
            src={
              user?.avatar ||
              `https://api.dicebear.com/6.x/fun-emoji/svg?seed=${
                user?.name || "student"
              }`
            }
            alt="profile"
            className="w-12 h-12 rounded-full object-cover border-2 border-white/30 shadow"
          />

          <div>
            <h3 className="font-semibold">{user?.name || "Guest User"}</h3>
            <p className="text-xs text-white/70">{user?.role || "student"}</p>
          </div>
        </div>

        {/* Logout */}
        <button
          onClick={logout}
          className="w-full px-4 py-2.5 rounded-lg bg-gradient-to-r from-red-500 to-pink-500 text-white font-semibold flex items-center justify-center gap-2 hover:opacity-95 transition"
        >
          <FaSignOutAlt /> Logout
        </button>
      </motion.div>
    </motion.aside>
  );
}
