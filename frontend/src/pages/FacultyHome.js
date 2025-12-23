import React from "react";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";

export default function FacultyHome() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gray-50 px-8 py-6">
      {/* TOP NAVBAR */}
      <div className="flex justify-between items-center py-3 border-b bg-white shadow-sm rounded-xl px-4 mb-6">
        <h1 className="text-2xl font-bold text-blue-700">ACADEX+ - Faculty</h1>

        <div className="flex items-center gap-4">
          <span className="font-medium text-gray-700">{user?.name}</span>
          <button
            onClick={() => {
              logout();
              navigate("/");
            }}
            className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
          >
            Logout
          </button>
        </div>
      </div>

      {/* MAIN CONTENT */}
      <div className="bg-white p-8 rounded-xl shadow-md">
        <h2 className="text-3xl font-bold text-gray-800 mb-4">Welcome, {user?.name}!</h2>
        <p className="text-lg text-gray-600">This is your Faculty Dashboard.</p>
        
        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="p-6 bg-gradient-to-br from-blue-500 to-blue-600 text-white rounded-lg">
            <h3 className="text-xl font-bold mb-2">📖 My Classes</h3>
            <p>Manage your courses and class sections</p>
          </div>
          <div className="p-6 bg-gradient-to-br from-yellow-500 to-yellow-600 text-white rounded-lg">
            <h3 className="text-xl font-bold mb-2">📝 Assignments</h3>
            <p>Create and grade student assignments</p>
          </div>
          <div className="p-6 bg-gradient-to-br from-red-500 to-red-600 text-white rounded-lg">
            <h3 className="text-xl font-bold mb-2">👥 Students</h3>
            <p>View class enrollment and student details</p>
          </div>
        </div>
      </div>
    </div>
  );
}
