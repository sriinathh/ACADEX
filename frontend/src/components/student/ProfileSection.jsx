import React, { useState } from "react";
import {
  FaUser,
  FaEnvelope,
  FaPhone,
  FaMapMarkerAlt,
  FaCalendar,
  FaIdCard,
  FaEdit,
  FaSave,
  FaTimes,
  FaCamera,
  FaGraduationCap,
  FaBook,
  FaTrophy,
  FaChartLine,
} from "react-icons/fa";
import axios from "axios";

const API_URL = process.env.REACT_APP_API_URL || "http://localhost:5000";

export default function ProfileSection({ user, onUpdate }) {
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    name: user?.name || "",
    email: user?.email || "",
    phone: user?.phone || "",
    rollNo: user?.rollNo || "",
    department: user?.department || "",
    class: user?.class || "",
    dob: user?.dob || "",
    address: user?.address || "",
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSave = async () => {
    setLoading(true);
    setMessage("");
    try {
      const token = localStorage.getItem("token");
      const response = await axios.put(
        `${API_URL}/api/student/profile`,
        formData,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      setMessage("Profile updated successfully!");
      setIsEditing(false);
      
      // Update localStorage
      const updatedUser = { ...user, ...formData };
      localStorage.setItem("user", JSON.stringify(updatedUser));
      
      if (onUpdate) onUpdate(updatedUser);
    } catch (error) {
      setMessage("Failed to update profile. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const stats = [
    { label: "Courses", value: "8", icon: FaBook, color: "blue" },
    { label: "GPA", value: "8.4", icon: FaChartLine, color: "green" },
    { label: "Attendance", value: "87%", icon: FaCalendar, color: "purple" },
    { label: "Achievements", value: "12", icon: FaTrophy, color: "yellow" },
  ];

  return (
    <div className="max-w-6xl mx-auto">
      {/* Header Card */}
      <div className="bg-white rounded-2xl shadow-lg overflow-hidden mb-6">
        <div className="h-32 bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500"></div>
        <div className="px-8 pb-8">
          <div className="flex flex-col md:flex-row items-center md:items-end -mt-16 gap-6">
            {/* Profile Picture */}
            <div className="relative">
              <img
                src={user?.profilePic || "/avatar-placeholder.png"}
                alt="Profile"
                className="w-32 h-32 rounded-full object-cover ring-4 ring-white shadow-xl"
              />
              <button className="absolute bottom-2 right-2 bg-blue-500 text-white p-2 rounded-full shadow-lg hover:bg-blue-600 transition-colors">
                <FaCamera />
              </button>
            </div>

            {/* User Info */}
            <div className="flex-1 text-center md:text-left mt-4">
              <h1 className="text-3xl font-bold text-slate-800">
                {user?.name || "Student Name"}
              </h1>
              <p className="text-slate-600 mt-1">
                {user?.rollNo || "Roll Number"} • {user?.department || "Department"} • {user?.class || "Class"}
              </p>
              <div className="flex items-center justify-center md:justify-start gap-4 mt-3 text-sm text-slate-600">
                <span className="flex items-center gap-1">
                  <FaEnvelope className="text-blue-500" />
                  {user?.email}
                </span>
              </div>
            </div>

            {/* Edit Button */}
            <div className="mt-4 md:mt-0">
              {!isEditing ? (
                <button
                  onClick={() => setIsEditing(true)}
                  className="px-6 py-3 bg-blue-500 text-white rounded-lg font-semibold hover:bg-blue-600 transition-colors shadow-md flex items-center gap-2"
                >
                  <FaEdit /> Edit Profile
                </button>
              ) : (
                <div className="flex gap-2">
                  <button
                    onClick={handleSave}
                    disabled={loading}
                    className="px-6 py-3 bg-green-500 text-white rounded-lg font-semibold hover:bg-green-600 transition-colors shadow-md flex items-center gap-2"
                  >
                    <FaSave /> {loading ? "Saving..." : "Save"}
                  </button>
                  <button
                    onClick={() => setIsEditing(false)}
                    className="px-6 py-3 bg-slate-400 text-white rounded-lg font-semibold hover:bg-slate-500 transition-colors shadow-md flex items-center gap-2"
                  >
                    <FaTimes /> Cancel
                  </button>
                </div>
              )}
            </div>
          </div>

          {message && (
            <div
              className={`mt-4 p-3 rounded-lg ${
                message.includes("success")
                  ? "bg-green-100 text-green-700"
                  : "bg-red-100 text-red-700"
              }`}
            >
              {message}
            </div>
          )}
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {stats.map((stat, idx) => (
          <div
            key={idx}
            className="bg-white rounded-xl p-6 shadow-md hover:shadow-lg transition-shadow"
          >
            <div
              className={`inline-flex p-3 rounded-lg bg-${stat.color}-100 mb-3`}
            >
              <stat.icon className={`text-2xl text-${stat.color}-600`} />
            </div>
            <p className="text-3xl font-bold text-slate-800">{stat.value}</p>
            <p className="text-sm text-slate-600 mt-1">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Profile Details */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Personal Information */}
        <div className="bg-white rounded-2xl p-6 shadow-lg">
          <h2 className="text-xl font-bold text-slate-800 mb-6 flex items-center gap-2">
            <FaUser className="text-blue-500" /> Personal Information
          </h2>

          <div className="space-y-4">
            <div>
              <label className="text-sm text-slate-600 font-medium">Full Name</label>
              {isEditing ? (
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  className="w-full mt-1 px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              ) : (
                <p className="mt-1 text-slate-800 font-semibold">{user?.name || "N/A"}</p>
              )}
            </div>

            <div>
              <label className="text-sm text-slate-600 font-medium">Email</label>
              {isEditing ? (
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  className="w-full mt-1 px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              ) : (
                <p className="mt-1 text-slate-800 font-semibold">{user?.email || "N/A"}</p>
              )}
            </div>

            <div>
              <label className="text-sm text-slate-600 font-medium">Phone Number</label>
              {isEditing ? (
                <input
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  className="w-full mt-1 px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              ) : (
                <p className="mt-1 text-slate-800 font-semibold">
                  {user?.phone || "Not provided"}
                </p>
              )}
            </div>

            <div>
              <label className="text-sm text-slate-600 font-medium">Date of Birth</label>
              {isEditing ? (
                <input
                  type="date"
                  name="dob"
                  value={formData.dob}
                  onChange={handleChange}
                  className="w-full mt-1 px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              ) : (
                <p className="mt-1 text-slate-800 font-semibold">
                  {user?.dob ? new Date(user.dob).toLocaleDateString() : "Not provided"}
                </p>
              )}
            </div>

            <div>
              <label className="text-sm text-slate-600 font-medium">Address</label>
              {isEditing ? (
                <textarea
                  name="address"
                  value={formData.address}
                  onChange={handleChange}
                  rows="2"
                  className="w-full mt-1 px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              ) : (
                <p className="mt-1 text-slate-800 font-semibold">
                  {user?.address || "Not provided"}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Academic Information */}
        <div className="bg-white rounded-2xl p-6 shadow-lg">
          <h2 className="text-xl font-bold text-slate-800 mb-6 flex items-center gap-2">
            <FaGraduationCap className="text-purple-500" /> Academic Information
          </h2>

          <div className="space-y-4">
            <div>
              <label className="text-sm text-slate-600 font-medium">Roll Number</label>
              {isEditing ? (
                <input
                  type="text"
                  name="rollNo"
                  value={formData.rollNo}
                  onChange={handleChange}
                  className="w-full mt-1 px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              ) : (
                <p className="mt-1 text-slate-800 font-semibold">{user?.rollNo || "N/A"}</p>
              )}
            </div>

            <div>
              <label className="text-sm text-slate-600 font-medium">Department</label>
              {isEditing ? (
                <select
                  name="department"
                  value={formData.department}
                  onChange={handleChange}
                  className="w-full mt-1 px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Select Department</option>
                  <option value="CSE">Computer Science</option>
                  <option value="ECE">Electronics</option>
                  <option value="EEE">Electrical</option>
                  <option value="MECH">Mechanical</option>
                  <option value="CIVIL">Civil</option>
                </select>
              ) : (
                <p className="mt-1 text-slate-800 font-semibold">
                  {user?.department || "N/A"}
                </p>
              )}
            </div>

            <div>
              <label className="text-sm text-slate-600 font-medium">Class/Year</label>
              {isEditing ? (
                <select
                  name="class"
                  value={formData.class}
                  onChange={handleChange}
                  className="w-full mt-1 px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Select Year</option>
                  <option value="1st Year">1st Year</option>
                  <option value="2nd Year">2nd Year</option>
                  <option value="3rd Year">3rd Year</option>
                  <option value="4th Year">4th Year</option>
                </select>
              ) : (
                <p className="mt-1 text-slate-800 font-semibold">{user?.class || "N/A"}</p>
              )}
            </div>

            <div>
              <label className="text-sm text-slate-600 font-medium">Current CGPA</label>
              <p className="mt-1 text-slate-800 font-semibold">8.4 / 10.0</p>
            </div>

            <div>
              <label className="text-sm text-slate-600 font-medium">Credits Earned</label>
              <p className="mt-1 text-slate-800 font-semibold">84 / 100</p>
            </div>

            <div>
              <label className="text-sm text-slate-600 font-medium">Semester</label>
              <p className="mt-1 text-slate-800 font-semibold">6th Semester</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
