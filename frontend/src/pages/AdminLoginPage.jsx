import React, { useState } from "react";
import axios from "axios";
import { GoogleLogin } from "@react-oauth/google";
import { jwtDecode } from "jwt-decode";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";

const API_BASE = process.env.REACT_APP_API_URL || "http://localhost:5000";
const API = `${API_BASE}/api/auth`;

export default function AdminLoginPage() {
  const navigate = useNavigate();
  const { saveAuth } = useAuth();
  const toast = useToast();

  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ email: "", password: "", loginAs: "admin" });

  const handleChange = (e) => {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await axios.post(`${API}/login`, {
        email: form.email,
        password: form.password,
        role: 'admin',
      });
      const { token, user } = res.data;
      if (!token || !user) {
        toast.error('Invalid login response');
        setLoading(false);
        return;
      }
      saveAuth(user, token);
      // Prefer admin dashboard
      if (user.roles && user.roles.includes('admin')) {
        navigate('/admin/dashboard');
      } else if (user.roles && user.roles.length === 1) {
        const role = user.roles[0];
        navigate(role === 'student' ? '/student/dashboard' : `/${role}/home`);
      } else {
        navigate('/home');
      }
    } catch (err) {
      console.error('Admin login error', err);
      toast.error(err.response?.data?.message || 'Login failed');
    }
    setLoading(false);
  };

  const googleSuccess = async (googleData) => {
    try {
      const decoded = jwtDecode(googleData.credential);
      const res = await axios.post(`${API}/google-login`, {
        name: decoded.name,
        email: decoded.email,
        googleId: decoded.sub,
        picture: decoded.picture,
        role: 'admin',
      });
      const { token, user } = res.data;
      if (!token || !user) return toast.error('Invalid server response');
      saveAuth(user, token);
      if (user.roles && user.roles.includes('admin')) navigate('/admin/dashboard');
      else if (user.roles && user.roles.length === 1) {
        const role = user.roles[0];
        navigate(role === 'student' ? '/student/dashboard' : `/${role}/home`);
      } else navigate('/home');
    } catch (err) {
      console.error('Google admin login error', err);
      toast.error(err.response?.data?.message || 'Google login failed');
    }
  };

  const googleError = (err) => {
    console.error('Google OAuth error', err);
    toast.error('Google login failed or cancelled');
  };

  return (
    <div className="min-h-screen bg-white flex justify-center items-center p-5">
      <div className="w-full max-w-md bg-white p-6 rounded-2xl shadow-2xl border border-gray-200">
        <h1 className="text-xl font-bold mb-1 text-gray-900">Admin Portal</h1>
        <p className="text-xs text-gray-600 mb-4">Login to the admin dashboard</p>

        <form onSubmit={handleLogin} className="space-y-3">
          <input name="email" placeholder="Email" value={form.email} onChange={handleChange} className="input-box" required />
          <input name="password" type="password" placeholder="Password" value={form.password} onChange={handleChange} className="input-box" required />

          <button className="btn-primary bg-green-600" disabled={loading}>
            {loading ? 'Logging in...' : 'Login as Admin'}
          </button>

          <div className="mt-4">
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

      </div>
    </div>
  );
}
