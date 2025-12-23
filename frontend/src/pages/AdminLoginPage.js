import React, { useState } from "react";
import axios from "axios";
import { GoogleLogin } from "@react-oauth/google";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";

const API = "http://localhost:5000/api/auth";

export default function AdminLoginPage() {
  const navigate = useNavigate();
  const { saveAuth } = useAuth();
  const toast = useToast();

  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    email: "",
    password: "",
  });

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleAdminLogin = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const res = await axios.post(`${API}/admin/login`, {
        email: form.email,
        password: form.password,
      });

      const { token, user } = res.data;
      saveAuth(user, token);

      navigate("/admin/dashboard");
    } catch (err) {
      alert(err.response?.data?.message || "Admin login failed");
    }
    setLoading(false);
  };

  const [googleLoading, setGoogleLoading] = useState(false);

  const handleGoogleLogin = async (googleResponse) => {
    // googleResponse.credential contains the ID token
    if (!googleResponse || !googleResponse.credential) return toast?.error('Google response missing');
    setGoogleLoading(true);
    try {
      const res = await axios.post(`${API}/admin/google-login`, { credential: googleResponse.credential });
      const { token, user } = res.data;
      if (!token || !user) {
        toast?.error('Invalid server response');
        setGoogleLoading(false);
        return;
      }
      saveAuth(user, token);
      navigate('/admin/dashboard');
    } catch (err) {
      console.error('Admin Google login error', err);
      toast?.error(err.response?.data?.message || 'Google login failed');
    }
    setGoogleLoading(false);
  };

  const handleGoogleError = (err) => {
    console.error('Google login cancelled', err);
    toast?.error('Google login cancelled');
  };

  

  return (
    <div className="min-h-screen bg-white flex justify-center items-center p-5">

      <div className="w-full max-w-md bg-white p-8 rounded-2xl shadow-xl border border-gray-200">

        {/* ADMIN BADGE */}
        <div className="text-center mb-6">
          <span className="px-4 py-2 bg-red-100 text-black-700 font-semibold rounded-full text-xs border border-cyan-200">
            ADMIN PORTAL
          </span>
        </div>

        <h1 className="text-2xl font-bold text-center text-gray-900 mb-1">
          Admin Login
        </h1>
        <p className="text-xs text-gray-500 text-center mb-6">
          Restricted access — Authorized personnel only
        </p>

        <form onSubmit={handleAdminLogin} className="space-y-4">

          {/* Email */}
          <div>
            <label className="block text-sm mb-1 text-gray-700 font-medium">
              Email
            </label>
            <input
              name="email"
              type="email"
              placeholder="admin@example.com"
              value={form.email}
              onChange={handleChange}
              required
              className="w-full px-4 py-3 rounded-lg bg-gray-50 border border-gray-300 
                         focus:ring-2 focus:ring-red-200 focus:border-cyan-400 transition"
            />
          </div>

          {/* Password */}
          <div>
            <label className="block text-sm mb-1 text-gray-700 font-medium">
              Password
            </label>
            <input
              name="password"
              type="password"
              placeholder="••••••••"
              value={form.password}
              onChange={handleChange}
              required
              className="w-full px-4 py-3 rounded-lg bg-gray-50 border border-gray-300 
                         focus:ring-2 focus:ring-red-200 focus:border-red-400 transition"
            />
          </div>

          {/* Login Button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-lg bg-cyan-500 text-white font-semibold 
                       hover:bg-cyan-700 transition disabled:bg-red-400"
          >
            {loading ? "Logging in..." : "Login as Admin"}
          </button>
          {/* Google Login */}
          <div className="mt-3">
            <div className="text-center text-xs text-gray-500 mb-2">or</div>
            <div className="flex justify-center">
              <GoogleLogin
                onSuccess={handleGoogleLogin}
                onError={handleGoogleError}
                useOneTap={false}
                shape="rectangular"
                size="large"
                text="signin_with"
              />
            </div>
            {googleLoading && <div className="text-center text-sm text-gray-600 mt-2">Connecting...</div>}
          </div>
        </form>

        {/* Redirect to Student Login */}
        <div className="mt-6 pt-6 border-t border-gray-200 text-center">
          <p className="text-xs text-gray-500">
            Not an admin?{" "}
            <button
              onClick={() => navigate("/login/student")}
              className="text-emerald-600 font-semibold hover:underline"
            >
              Regular Login
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
