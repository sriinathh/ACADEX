import React, { useState, useEffect } from "react";
import axios from "axios";
import { GoogleLogin } from "@react-oauth/google";
import { jwtDecode } from "jwt-decode";
import { useNavigate, useLocation, useParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const API_BASE = process.env.REACT_APP_API_URL || "http://localhost:5000";
const API = `${API_BASE}/api/auth`;
const OTP_API = `${API_BASE}`;

export default function LoginPage() {
  const navigate = useNavigate();
  const { saveAuth } = useAuth();

  const [mode, setMode] = useState("login");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    name: "",
    email: "",
    rollno: "",
    password: "",
    otp: "",
    newPassword: "",
    profilePic: null,
    role: "student",
    loginAs: "",
  });

  const [roleLocked, setRoleLocked] = useState(false);
  const location = useLocation();
  const params = useParams();

  useEffect(() => {
    // Prefer route param (/login/:role), fallback to query ?role=
    const routeRole = params?.role;
    if (routeRole) {
      setForm(prev => ({ ...prev, role: routeRole, loginAs: routeRole }));
      setRoleLocked(true);
      setMode('login');
      return;
    }

    const q = new URLSearchParams(location.search);
    const r = q.get('role');
    if (r) {
      setForm(prev => ({ ...prev, role: r, loginAs: r }));
      setRoleLocked(true);
      setMode('login');
    }
  }, [location.search, params?.role]);

  // friendly role labels for UI
  const roleLabels = {
    student: 'Student',
    faculty: 'Faculty',
    seating: 'Seating Manager',
    event: 'Events Organizer',
    admin: 'Admin'
  };

  const roleLabel = roleLabels[form.role] || 'Student';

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

      alert("OTP sent to your email.");
      setMode("verify-register");
    } catch (err) {
      alert(err.response?.data?.message || "Failed to send OTP");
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
      fd.append("password", form.password);
      fd.append("otp", form.otp);
      fd.append("role", form.role);
      if (form.role === "student" && form.rollno) fd.append("rollno", form.rollno);
      if (form.profilePic) fd.append("profilePic", form.profilePic);

      const res = await axios.post(`${API}/register`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });

      // If backend returned token and user, save and redirect
      if (res.data?.token && res.data?.user) {
        saveAuth(res.data.user, res.data.token);
        const u = res.data.user;
        if (u.roles && u.roles.length === 1) {
          const r = u.roles[0];
          if (r === 'student') navigate('/student/dashboard'); else navigate(`/${r}/home`);
        } else if (u.roles && u.roles.length > 1) {
          navigate('/role-select');
        } else {
          navigate('/home');
        }
        return;
      }

      alert("Registration successful!");
      setMode("login");
    } catch (err) {
      alert(err.response?.data?.message || "OTP incorrect");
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
      console.log("Attempting login with:", form.email);
      // include requested role if provided (locked or selected)
      const requested = form.loginAs && form.loginAs.trim() !== "" ? form.loginAs : null;

      const res = await axios.post(`${API}/login`, {
        email: form.email,
        password: form.password,
        role: requested || undefined,
      });

      console.log("Login response:", res.data);

      const { token, user } = res.data;

      // Save to auth context and localStorage
      saveAuth(user, token);

      // Role-based redirect logic with optional "loginAs"
      if (requested) {
        // If user has the requested role, go there; otherwise show error
        if (user.roles && user.roles.includes(requested)) {
          if (requested === 'student') navigate('/student/dashboard');
          else navigate(`/${requested}/home`);
          return;
        } else {
          alert(`You don't have the role '${requested}'. Logging in with your default role(s).`);
        }
      }

      if (user.roles && user.roles.length === 1) {
        const role = user.roles[0];
        if (role === 'student') {
          navigate('/student/dashboard');
        } else {
          navigate(`/${role}/home`);
        }
      } else if (user.roles && user.roles.length > 1) {
        navigate("/role-select");
      } else {
        navigate("/home");
      }
    } catch (err) {
      console.error("Login error:", err);
      alert(err.response?.data?.message || "Login failed. Please check your email and password.");
    }
    setLoading(false);
  };

  // ------------------------------
  // FORGOT PASSWORD → SEND OTP
  // ------------------------------
  const sendForgotOtp = async () => {
    try {
      await axios.post(`${OTP_API}/send-forgot-otp`, { email: form.email });
      alert("OTP sent!");
      setMode("forgot-verify");
    } catch (err) {
      alert(err.response?.data?.message || "Failed to send OTP");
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

      alert("Password updated!");
      setMode("login");
    } catch (err) {
      alert(err.response?.data?.message || "Failed to update password");
    }
  };

  // ------------------------------
  // GOOGLE LOGIN
  // ------------------------------
  const googleSuccess = async (googleData) => {
    try {
      const decoded = jwtDecode(googleData.credential);

      const res = await axios.post(`${API}/google-login`, {
        name: decoded.name,
        email: decoded.email,
        googleId: decoded.sub,
        picture: decoded.picture,
        role: roleLocked ? form.role : undefined,
      });

      const { token, user } = res.data;

      // Save to auth context and localStorage
      saveAuth(user, token);

      // Role-based redirect logic
      if (user.roles && user.roles.length === 1) {
        const role = user.roles[0];
        if (role === 'student') {
          navigate('/student/dashboard');
        } else {
          navigate(`/${role}/home`);
        }
      } else if (user.roles && user.roles.length > 1) {
        navigate("/role-select");
      } else {
        navigate("/home");
      }
    } catch (err) {
      console.error("Google login error:", err);
      alert(err.response?.data?.message || "Google login failed. Please try again.");
    }
  };

  const googleError = (error) => {
    console.error("Google OAuth error:", error);
    alert("Google login was cancelled or failed. Please try again.");
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-md">
        {/* Logo and Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-teal-600 mb-4">
            <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-gray-900">ACADEX</h1>
          <p className="text-sm text-gray-500 mt-1">{roleLabel} Portal</p>
        </div>

        {/* Card */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8">
          {/* Tab Buttons */}
          <div className="flex border-b border-gray-200 mb-6">
            <button 
              onClick={() => setMode("login")}
              className={`flex-1 pb-3 text-sm font-medium border-b-2 transition-colors ${
                mode === "login" || mode === "forgot" || mode === "forgot-verify"
                  ? "border-teal-600 text-teal-600" 
                  : "border-transparent text-gray-500 hover:text-gray-700"
              }`}
            >
              Sign In
            </button>
            <button 
              onClick={() => setMode("register")}
              className={`flex-1 pb-3 text-sm font-medium border-b-2 transition-colors ${
                mode === "register" || mode === "verify-register"
                  ? "border-teal-600 text-teal-600" 
                  : "border-transparent text-gray-500 hover:text-gray-700"
              }`}
            >
              Register
            </button>
          </div>

          {/* Error Message */}
          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md">
              <p className="text-sm text-red-600">{error}</p>
            </div>
          )}

          {/* REGISTER FORM */}
          {mode === "register" && (
            <form onSubmit={sendRegisterOtp} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                <input 
                  name="name" 
                  type="text"
                  placeholder="Enter your full name" 
                  onChange={handleChange} 
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent" 
                  required 
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                <input 
                  name="email" 
                  type="email"
                  placeholder="Enter your email" 
                  onChange={handleChange} 
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent" 
                  required 
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
                  <select 
                    name="role" 
                    value={form.role} 
                    onChange={handleChange} 
                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent bg-white" 
                    disabled={roleLocked}
                  >
                    <option value="student">Student</option>
                    <option value="faculty">Faculty</option>
                    <option value="event">Event Organizer</option>
                    <option value="seating">Seating Manager</option>
                  </select>
                </div>
                {form.role === "student" && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Roll No</label>
                    <input 
                      name="rollno" 
                      type="text"
                      placeholder="Roll number" 
                      onChange={handleChange} 
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent" 
                      required 
                    />
                  </div>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
                <input 
                  name="password" 
                  type="password" 
                  placeholder="Create a password" 
                  onChange={handleChange} 
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent" 
                  required 
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Profile Picture (Optional)</label>
                <input 
                  type="file" 
                  name="profilePic" 
                  onChange={handleChange} 
                  className="w-full text-sm text-gray-500 file:mr-3 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-medium file:bg-gray-100 file:text-gray-700 hover:file:bg-gray-200" 
                />
              </div>

              <button 
                type="submit"
                disabled={loading}
                className="w-full py-2.5 bg-teal-600 text-white text-sm font-medium rounded-md hover:bg-teal-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? "Sending OTP..." : "Send OTP"}
              </button>
            </form>
          )}

          {/* VERIFY REGISTER OTP */}
          {mode === "verify-register" && (
            <form onSubmit={verifyAndCreateUser} className="space-y-4">
              <div className="text-center mb-4">
                <p className="text-sm text-gray-600">We've sent a verification code to your email</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Verification Code</label>
                <input 
                  name="otp" 
                  type="text"
                  placeholder="Enter 6-digit code" 
                  onChange={handleChange} 
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent text-center tracking-widest" 
                  required
                />
              </div>

              <button 
                type="submit"
                disabled={loading}
                className="w-full py-2.5 bg-teal-600 text-white text-sm font-medium rounded-md hover:bg-teal-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? "Verifying..." : "Verify & Create Account"}
              </button>

              <button 
                type="button"
                onClick={() => setMode("register")}
                className="w-full text-sm text-gray-500 hover:text-gray-700"
              >
                Back to registration
              </button>
            </form>
          )}

          {/* LOGIN FORM */}
          {mode === "login" && (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                <input 
                  name="email" 
                  type="email"
                  placeholder="Enter your email" 
                  onChange={handleChange} 
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent" 
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
                <input 
                  name="password" 
                  type="password" 
                  placeholder="Enter your password" 
                  onChange={handleChange} 
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent" 
                  required
                />
              </div>

              {!roleLocked && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Login as</label>
                  <select 
                    name="loginAs" 
                    value={form.loginAs} 
                    onChange={handleChange} 
                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent bg-white"
                  >
                    <option value="">Auto-detect role</option>
                    <option value="student">Student</option>
                    <option value="faculty">Faculty</option>
                    <option value="event">Event Organizer</option>
                    <option value="seating">Seating Manager</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
              )}

              <div className="flex items-center justify-between">
                <label className="flex items-center">
                  <input type="checkbox" className="w-4 h-4 text-teal-600 border-gray-300 rounded focus:ring-teal-500" />
                  <span className="ml-2 text-sm text-gray-600">Remember me</span>
                </label>
                <button 
                  type="button"
                  onClick={() => setMode("forgot")}
                  className="text-sm text-teal-600 hover:text-teal-700"
                >
                  Forgot password?
                </button>
              </div>

              <button 
                type="submit"
                disabled={loading}
                className="w-full py-2.5 bg-teal-600 text-white text-sm font-medium rounded-md hover:bg-teal-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? "Signing in..." : "Sign In"}
              </button>

              {/* Divider */}
              <div className="relative my-6">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-gray-200"></div>
                </div>
                <div className="relative flex justify-center text-sm">
                  <span className="px-2 bg-white text-gray-500">or continue with</span>
                </div>
              </div>

              {/* Google Login */}
              <div className="flex justify-center">
                <GoogleLogin 
                  onSuccess={googleSuccess}
                  onError={googleError}
                  useOneTap={false}
                  theme="outline"
                  size="large"
                  text="signin_with"
                  shape="rectangular"
                />
              </div>
            </form>
          )}

          {/* FORGOT PASSWORD */}
          {mode === "forgot" && (
            <div className="space-y-4">
              <div className="text-center mb-2">
                <h2 className="text-lg font-medium text-gray-900">Reset Password</h2>
                <p className="text-sm text-gray-500 mt-1">Enter your email to receive a reset code</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                <input 
                  name="email" 
                  type="email"
                  placeholder="Enter your email" 
                  onChange={handleChange} 
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent" 
                />
              </div>

              <button 
                onClick={sendForgotOtp}
                className="w-full py-2.5 bg-teal-600 text-white text-sm font-medium rounded-md hover:bg-teal-700 transition-colors"
              >
                Send Reset Code
              </button>

              <button 
                type="button"
                onClick={() => setMode("login")}
                className="w-full text-sm text-gray-500 hover:text-gray-700"
              >
                Back to sign in
              </button>
            </div>
          )}

          {/* VERIFY FORGOT OTP & RESET */}
          {mode === "forgot-verify" && (
            <div className="space-y-4">
              <div className="text-center mb-2">
                <h2 className="text-lg font-medium text-gray-900">Enter Reset Code</h2>
                <p className="text-sm text-gray-500 mt-1">Check your email for the verification code</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Verification Code</label>
                <input 
                  name="otp" 
                  type="text"
                  placeholder="Enter code" 
                  onChange={handleChange} 
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent text-center tracking-widest" 
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">New Password</label>
                <input 
                  name="newPassword" 
                  type="password"
                  placeholder="Enter new password" 
                  onChange={handleChange} 
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent" 
                />
              </div>

              <button 
                onClick={resetPassword}
                className="w-full py-2.5 bg-teal-600 text-white text-sm font-medium rounded-md hover:bg-teal-700 transition-colors"
              >
                Update Password
              </button>

              <button 
                type="button"
                onClick={() => setMode("login")}
                className="w-full text-sm text-gray-500 hover:text-gray-700"
              >
                Back to sign in
              </button>
            </div>
          )}
        </div>

        {/* Footer */}
        <p className="text-center text-xs text-gray-400 mt-6">
          By continuing, you agree to ACADEX's Terms of Service and Privacy Policy
        </p>
      </div>
    </div>
  );
}
