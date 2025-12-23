import React, { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";

export default function HomePage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [openMenu, setOpenMenu] = useState(false);

  return (
    <div className="min-h-screen bg-gray-50 px-8 py-6">

      {/* TOP NAVBAR */}
      <div className="flex justify-between items-center py-3 border-b bg-white shadow-sm rounded-xl px-4">
        <h1 className="text-2xl font-bold text-green-700">ACADEX+</h1>

        {/* RIGHT PROFILE SECTION */}
        <div className="relative">
          <div
            className="flex items-center gap-3 cursor-pointer"
            onClick={() => setOpenMenu(!openMenu)}
          >
            {/* USERNAME */}
            <span className="font-medium text-gray-700">{user?.name}</span>

            {/* AVATAR */}
            <img
              src={
                user?.profilePic
                  ? `http://localhost:5000${user.profilePic}`
                  : user?.avatar ||
                    "https://cdn-icons-png.flaticon.com/512/149/149071.png"
              }
              alt="avatar"
              className="h-10 w-10 rounded-full border shadow-sm object-cover"
            />
          </div>

          {/* DROPDOWN */}
          {openMenu && (
            <div className="absolute right-0 mt-3 w-44 bg-white shadow-xl rounded-lg border py-2">
              <button
                className="block px-4 py-2 text-left w-full hover:bg-gray-100"
                onClick={() => navigate("/profile")}
              >
                Profile
              </button>

              <button
                className="block px-4 py-2 text-left w-full hover:bg-gray-100"
                onClick={() => navigate("/settings")}
              >
                Settings
              </button>

              <button
                className="block px-4 py-2 text-left text-red-600 w-full hover:bg-red-50"
                onClick={() => {
                  logout();
                  navigate("/");
                }}
              >
                Logout
              </button>
            </div>
          )}
        </div>
      </div>

      {/* MAIN DASHBOARD CONTENT */}
      <div className="mt-20 text-center">
        <h2 className="text-3xl font-bold text-gray-800">
          Welcome, {user?.name || "Student"}
        </h2>

        <p className="text-gray-600 mt-2">
          You are logged in. Start learning and explore your personalized dashboard!
        </p>

        {/* FEATURE CARDS */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto mt-12">

          {/* Card 1 */}
          <div className="p-6 bg-white shadow-lg rounded-xl border hover:scale-[1.03] transition">
            <h3 className="text-xl font-semibold">Courses</h3>
            <p className="text-gray-600 mt-2">View recommended learning paths.</p>
          </div>

          {/* Card 2 */}
          <div className="p-6 bg-white shadow-lg rounded-xl border hover:scale-[1.03] transition">
            <h3 className="text-xl font-semibold">Goals</h3>
            <p className="text-gray-600 mt-2">Track your weekly study goals & progress.</p>
          </div>

          {/* Card 3 */}
          <div className="p-6 bg-white shadow-lg rounded-xl border hover:scale-[1.03] transition">
            <h3 className="text-xl font-semibold">Analytics</h3>
            <p className="text-gray-600 mt-2">Check your performance insights.</p>
          </div>

          {/* ⭐ NEW — EXAM FEE PAYMENT CARD ⭐ */}
          <div
            className="p-6 bg-white shadow-lg rounded-xl border hover:scale-[1.03] transition cursor-pointer"
            onClick={() => navigate("/pay-exam-fee")}
          >
            <h3 className="text-xl font-semibold text-indigo-600">Pay Exam Fee</h3>
            <p className="text-gray-600 mt-2">
              Pay your semester exam fee securely.
            </p>

            <button
              className="mt-4 px-4 py-2 bg-indigo-600 text-white rounded-lg shadow hover:bg-indigo-700 transition"
            >
              Pay Now
            </button>
          </div>

        </div>
      </div>

    </div>
  );
}
