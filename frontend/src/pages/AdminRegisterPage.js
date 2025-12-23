import React, { useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { useToast } from '../context/ToastContext';

const API = process.env.REACT_APP_API_URL || 'http://localhost:5000/api/auth';

export default function AdminRegisterPage() {
  const toast = useToast();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '', otp: '' });

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const sendOtp = async () => {
    if (!form.email) return toast.error('Enter an email first');
    try {
      setSendingOtp(true);
      await axios.post(`${API}/send-register-otp`, { email: form.email });
      toast.success('OTP sent to email — check inbox');
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to send OTP';
      toast.error(msg);
    } finally { setSendingOtp(false); }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const payload = { name: form.name, email: form.email, password: form.password, otp: form.otp };
      const res = await axios.post(`${API}/admin/register`, payload);
      toast.success(res.data?.message || 'Admin account created');
      navigate('/admin-login');
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to register';
      toast.error(msg);
    } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-6">
      <div className="w-full max-w-md bg-white p-8 rounded-xl shadow">
        <h2 className="text-2xl font-semibold text-center mb-4">Admin Registration</h2>
        <p className="text-sm text-gray-500 text-center mb-6">Create an admin account using an OTP sent to your email.</p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm mb-1">Name</label>
            <input name="name" value={form.name} onChange={handleChange} required className="w-full px-3 py-2 border rounded" />
          </div>

          <div>
            <label className="block text-sm mb-1">Email</label>
            <input name="email" type="email" value={form.email} onChange={handleChange} required className="w-full px-3 py-2 border rounded" />
            <div className="mt-2 text-right">
                <div className="flex justify-end items-center gap-3">
                  <button type="button" onClick={sendOtp} disabled={sendingOtp} className="text-sm text-blue-600 hover:underline">
                    {sendingOtp ? 'Sending OTP...' : 'Send OTP'}
                  </button>
                  {process.env.NODE_ENV !== 'production' && (
                    <button type="button" onClick={async () => {
                      if (!form.email) return toast.error('Enter email first');
                      try {
                        const res = await axios.get(`${API}/dev/otps`, { params: { email: form.email } });
                        const otp = res.data?.otp;
                        if (otp) {
                          setForm(f => ({ ...f, otp }));
                          toast.info(`Latest OTP: ${otp}`);
                        } else {
                          toast.error('No OTP found');
                        }
                      } catch (e) {
                        toast.error(e.response?.data?.message || 'Failed to fetch OTP');
                      }
                    }} className="text-sm text-gray-600 hover:underline">Get OTP (dev)</button>
                  )}
                </div>
            </div>
          </div>

          <div>
            <label className="block text-sm mb-1">OTP</label>
            <input name="otp" value={form.otp} onChange={handleChange} required className="w-full px-3 py-2 border rounded" />
          </div>

          <div>
            <label className="block text-sm mb-1">Password</label>
            <input name="password" type="password" value={form.password} onChange={handleChange} required className="w-full px-3 py-2 border rounded" />
          </div>

          <button type="submit" disabled={loading} className="w-full bg-cyan-600 text-white py-2 rounded">
            {loading ? 'Creating...' : 'Create Admin Account'}
          </button>
        </form>

        <div className="mt-4 text-center text-sm text-gray-500">
          Already have an admin account? <button onClick={() => navigate('/admin-login')} className="text-blue-600 hover:underline">Login</button>
        </div>
      </div>
    </div>
  );
}
