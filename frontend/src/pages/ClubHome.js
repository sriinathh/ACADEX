import React from "react";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";

export default function ClubHome() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gray-50 px-8 py-6">
      {/* TOP NAVBAR */}
      <div className="flex justify-between items-center py-3 border-b bg-white shadow-sm rounded-xl px-4 mb-6">
        <h1 className="text-2xl font-bold text-indigo-700">ACADEX+ - Club Coordinator</h1>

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
        <p className="text-lg text-gray-600">This is your Club Coordinator Dashboard.</p>
        
        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="p-6 bg-gradient-to-br from-indigo-500 to-indigo-600 text-white rounded-lg">
            <h3 className="text-xl font-bold mb-2">🎭 My Clubs</h3>
            <p>Manage your club details and activities</p>
          </div>
          <div className="p-6 bg-gradient-to-br from-violet-500 to-violet-600 text-white rounded-lg">
            <h3 className="text-xl font-bold mb-2">📅 Events</h3>
            <p>Create and manage club events</p>
          </div>
          <div className="p-6 bg-gradient-to-br from-fuchsia-500 to-fuchsia-600 text-white rounded-lg">
            <h3 className="text-xl font-bold mb-2">👥 Members</h3>
            <p>Manage club members and registrations</p>
          </div>
        </div>
      </div>
    </div>
  );
}
