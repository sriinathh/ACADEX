import React, { useState } from "react";
import axios from "axios";
import { GoogleLogin } from "@react-oauth/google";
import { jwtDecode } from "jwt-decode";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const API = "http://localhost:5000/api/auth";
const OTP_API = "http://localhost:5000";

export default function LoginPage() {
  const navigate = useNavigate();
  const { saveAuth } = useAuth();

  // Get selected role from landing page
  const selectedRole = sessionStorage.getItem("selectedRole") || "student";

  const [mode, setMode] = useState("login"); 
  const [loading, setLoading] = useState(false);

  const [form, setForm] = useState({
    name: "",
    email: "",
    rollno: "",
    password: "",
    otp: "",
    newPassword: "",
    profilePic: null,
  });

  // ------------------------------
  // INPUT HANDLER
  // ------------------------------
  const handleChange = (e) => {
    if (e.target.name === "profilePic") {
      setForm({ ...form, profilePic: e.target.files[0] });
    } else {
      setForm({ ...form, [e.target.name]: e.target.value });
    }
  };

  // ------------------------------
  // SEND OTP FOR REGISTRATION
  // ------------------------------
  const sendRegisterOtp = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      await axios.post(`${OTP_API}/send-register-otp`, {
        email: form.email,
      });

      console.log("OTP sent to your email.");
      setMode("verify-register");
    } catch (err) {
      console.log(err.response?.data?.message || "Failed to send OTP");
    }
    setLoading(false);
  };

  // ------------------------------
  // VERIFY OTP & CREATE USER
  // ------------------------------
  const verifyAndCreateUser = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const fd = new FormData();
      fd.append("name", form.name);
      fd.append("email", form.email);
      fd.append("rollno", form.rollno);
      fd.append("password", form.password);
      fd.append("otp", form.otp);
      if (form.profilePic) fd.append("profilePic", form.profilePic);

      await axios.post(`${API}/register`, fd);

      console.log("Registration successful!");
      setMode("login");
    } catch (err) {
      console.log(err.response?.data?.message || "OTP incorrect");
    }
    setLoading(false);
  };

  // ------------------------------
  // LOGIN
  // ------------------------------
  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const res = await axios.post(`${API}/login`, {
        email: form.email,
        password: form.password,
      });

      const { token, user } = res.data;

      // Save to auth context and localStorage
      saveAuth(user, token);

      // Role-based redirect logic
      if (user.roles && user.roles.length === 1) {
        // Single role - redirect to role dashboard/home
        const role = user.roles[0];
        if (role === 'student') {
          navigate('/student/dashboard');
        } else {
          navigate(`/${role}/home`);
        }
      } else if (user.roles && user.roles.length > 1) {
        // Multiple roles - redirect to role select
        navigate("/role-select");
      } else {
        // No roles - default to home
        navigate("/home");
      }
    } catch (err) {
      console.log(err.response?.data?.message || "Login failed");
    }
    setLoading(false);
  };

  // ------------------------------
  // FORGOT PASSWORD → SEND OTP
  // ------------------------------
  const sendForgotOtp = async () => {
    try {
      await axios.post(`${OTP_API}/send-forgot-otp`, { email: form.email });
      console.log("OTP sent!");
      setMode("forgot-verify");
    } catch (err) {
      console.log(err.response?.data?.message || "Failed to send OTP");
    }
  };

  // ------------------------------
  // VERIFY OTP → RESET PASSWORD
  // ------------------------------
  const resetPassword = async () => {
    try {
      await axios.post(`${OTP_API}/reset-password`, {
        email: form.email,
        otp: form.otp,
        newPassword: form.newPassword,
      });

      console.log("Password updated!");
      setMode("login");
    } catch (err) {
      console.log(err.response?.data?.message || "Failed to update password");
    }
  };

  // ------------------------------
  // GOOGLE LOGIN
  // ------------------------------
  const googleSuccess = async (googleData) => {
    const decoded = jwtDecode(googleData.credential);

    try {
      const res = await axios.post(`${API}/google-login`, {
        name: decoded.name,
        email: decoded.email,
        googleId: decoded.sub,
        picture: decoded.picture,
      });

      const { token, user } = res.data;

      // Save to auth context and localStorage
      saveAuth(user, token);

      // Role-based redirect logic
      if (user.roles && user.roles.length === 1) {
        // Single role - redirect to role dashboard/home
        const role = user.roles[0];
        if (role === 'student') {
          navigate('/student/dashboard');
        } else {
          navigate(`/${role}/home`);
        }
      } else if (user.roles && user.roles.length > 1) {
        // Multiple roles - redirect to role select
        navigate("/role-select");
      } else {
        // No roles - default to home
        navigate("/home");
      }
    } catch (err) {
      console.log("Google login error");
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex justify-center items-center p-4">

      <div className="w-full max-w-md bg-white p-8 rounded-xl shadow-sm border border-gray-200">

        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900 mb-1">
            {selectedRole === "student" && "Student Portal"}
            {selectedRole === "faculty" && "Faculty Portal"}
            {selectedRole === "seating" && "Seating Manager"}
            {selectedRole === "club" && "Events Organizer"}
            {selectedRole === "admin" && "Admin Portal"}
          </h1>
          <p className="text-sm text-gray-500">Login or Register to continue</p>
          <button
            onClick={() => {
              sessionStorage.removeItem("selectedRole");
              navigate("/");
            }}
            className="text-sm text-emerald-600 hover:text-emerald-700 mt-2"
          >
            ← Change Role
          </button>
        </div>

        {/* Mode buttons */}
        <div className="flex gap-2 mb-6 bg-gray-100 p-1 rounded-lg">
          <button onClick={() => setMode("login")}
            className={`flex-1 py-2 rounded-md text-sm font-medium transition ${mode === "login" ? "bg-white shadow-sm text-gray-900" : "text-gray-600"}`}>
            Login
          </button>
          <button onClick={() => setMode("register")}
            className={`flex-1 py-2 rounded-md text-sm font-medium transition ${mode === "register" ? "bg-white shadow-sm text-gray-900" : "text-gray-600"}`}>
            Register
          </button>
        </div>

        {/* REGISTER */}
        {mode === "register" && (
          <form onSubmit={sendRegisterOtp} className="space-y-4">
            <input name="name" placeholder="Full Name" onChange={handleChange} className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent" />
            <input name="email" placeholder="Email" onChange={handleChange} className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent" />
            <input name="rollno" placeholder="Roll No" onChange={handleChange} className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent" />
            <input name="password" type="password" placeholder="Password" onChange={handleChange} className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent" />
            <input type="file" name="profilePic" onChange={handleChange} className="text-sm text-gray-600" />

            <button className="w-full py-2.5 bg-emerald-600 text-white rounded-lg font-medium hover:bg-emerald-700 transition">
              {loading ? "Sending OTP..." : "Send OTP"}
            </button>
          </form>
        )}

        {/* VERIFY REGISTER OTP */}
        {mode === "verify-register" && (
          <form onSubmit={verifyAndCreateUser} className="space-y-4">
            <input name="otp" placeholder="Enter OTP" onChange={handleChange} className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent" />

            <button className="w-full py-2.5 bg-emerald-600 text-white rounded-lg font-medium hover:bg-emerald-700 transition">
              {loading ? "Verifying..." : "Verify & Register"}
            </button>
          </form>
        )}

        {/* LOGIN */}
        {mode === "login" && (
          <form onSubmit={handleLogin} className="space-y-4">
            <input name="email" placeholder="Email" onChange={handleChange} className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent" />
            <input name="password" type="password" placeholder="Password" onChange={handleChange} className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent" />

            <button className="w-full py-2.5 bg-emerald-600 text-white rounded-lg font-medium hover:bg-emerald-700 transition">
              {loading ? "Logging in..." : "Login"}
            </button>

            <p className="text-sm text-emerald-600 cursor-pointer hover:text-emerald-700 text-center" onClick={() => setMode("forgot")}>
              Forgot Password?
            </p>

            <div className="pt-2">
              <GoogleLogin onSuccess={googleSuccess} />
            </div>
          </form>
        )}

        {/* FORGOT PASSWORD */}
        {mode === "forgot" && (
          <div className="space-y-4">
            <input name="email" placeholder="Enter your email" onChange={handleChange} className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent" />
            <button className="w-full py-2.5 bg-emerald-600 text-white rounded-lg font-medium hover:bg-emerald-700 transition" onClick={sendForgotOtp}>Send OTP</button>
          </div>
        )}

        {/* VERIFY FORGOT OTP */}
        {mode === "forgot-verify" && (
          <div className="space-y-4">
            <input name="otp" placeholder="Enter OTP" onChange={handleChange} className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent" />
            <input name="newPassword" placeholder="New Password" onChange={handleChange} className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent" />
            <button className="w-full py-2.5 bg-emerald-600 text-white rounded-lg font-medium hover:bg-emerald-700 transition" onClick={resetPassword}>Update Password</button>
          </div>
        )}

      </div>
    </div>
  );
}
