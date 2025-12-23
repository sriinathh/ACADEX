import React from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function RoleSelectPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  if (!user?.roles || user.roles.length === 0) {
    // If user is not logged in or has no roles, show role chooser (pre-login)
    const roleButtons = [
      { key: 'student', label: 'Student' },
      { key: 'faculty', label: 'Faculty' },
      { key: 'seating', label: 'Seating Manager' },
      { key: 'events', label: 'Events Organizer' },
      { key: 'admin', label: 'Admin' }
    ];

    return (
      <div className="min-h-screen bg-white flex justify-center items-center p-5">
        <div className="w-full max-w-md">
          <div className="bg-white p-8 rounded-2xl shadow-lg border border-gray-200">
            <h1 className="text-2xl font-bold mb-4 text-gray-900">Choose Role</h1>
            <p className="text-gray-600 mb-6">Select a role to continue to its login page</p>

            <div className="space-y-3">
              {roleButtons.map((r) => (
                <button
                  key={r.key}
                  onClick={() => navigate(`/login/${r.key}`)}
                  className="w-full py-3 px-4 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 rounded-lg font-semibold text-white transition duration-200 capitalize shadow-md"
                >
                  {r.label}
                </button>
              ))}
            </div>

            <div className="mt-6 text-center">
              <button onClick={() => navigate('/')} className="text-sm text-blue-600 hover:underline">Go to home</button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const handleRoleSelect = (role) => {
    if (role === 'student') {
      navigate('/student/dashboard');
    } else {
      navigate(`/${role}/home`);
    }
  };

  return (
    <div className="min-h-screen bg-white flex justify-center items-center p-5">
      <div className="w-full max-w-md">
        <div className="bg-white p-8 rounded-2xl shadow-lg border border-gray-200">
          <h1 className="text-2xl font-bold mb-2 text-gray-900">Welcome, {user?.name}!</h1>
          <p className="text-gray-600 mb-8">You have multiple roles. Please select one:</p>

          <div className="space-y-3">
            {user.roles.map((role) => (
              <button
                key={role}
                onClick={() => handleRoleSelect(role)}
                className="w-full py-3 px-4 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 rounded-lg font-semibold text-white transition duration-200 capitalize shadow-md"
              >
                Continue as <span className="font-bold ml-2">{role}</span>
              </button>
            ))}
          </div>

          <button
            onClick={() => {
              logout();
              navigate("/");
            }}
            className="w-full mt-6 py-2 px-4 bg-gray-100 hover:bg-gray-200 rounded-lg text-gray-700 transition duration-200"
          >
            Logout
          </button>
        </div>
      </div>
    </div>
  );
}
