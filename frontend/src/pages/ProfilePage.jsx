import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { FaRegCopy, FaSyncAlt } from 'react-icons/fa';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

export default function ProfilePage() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiSummary, setAiSummary] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    try {
      const u = localStorage.getItem('user');
      if (u) setUser(JSON.parse(u));
    } catch (err) {
      setUser(null);
    }
  }, []);

  const generatePrompt = (user) => {
    // Compose a concise prompt for Gemini using available profile fields
    const lines = [];
    lines.push('You are an expert study coach. Provide a short personalized profile summary, study-plan (weekly), and 3 actionable recommendations to improve academic performance.');
    if (user?.name) lines.push(`Name: ${user.name}`);
    if (user?.email) lines.push(`Email: ${user.email}`);
    if (user?.branch) lines.push(`Branch: ${user.branch}`);
    if (user?.year) lines.push(`Year: ${user.year}`);
    if (user?.rollNo) lines.push(`RollNo: ${user.rollNo}`);
    if (user?.gpa) lines.push(`GPA: ${user.gpa}`);
    if (user?.credits) lines.push(`Credits: ${user.credits}`);
    lines.push('\nKeep the entire response under 300 words and format with headings.');
    return lines.join('\n');
  };

  const askAi = async () => {
    if (!user) return setError('No user found.');
    setError('');
    setAiLoading(true);
    setAiSummary('');

    try {
      const token = localStorage.getItem('token');
      const url = token ? `${API_URL}/chatbot/chat` : `${API_URL}/chatbot/chat-unprotected`;
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const prompt = generatePrompt(user);

      const res = await axios.post(url, { message: prompt }, { headers, timeout: 20000 });
      const msg = res.data?.message || res.data?.outputText || JSON.stringify(res.data);
      setAiSummary(msg);
    } catch (err) {
      console.error('AI summary error:', err.response || err.message || err);
      const serverMsg = err.response?.data?.message || err.response?.data?.error || err.message;
      setError(serverMsg || 'Failed to get AI summary');
    } finally {
      setAiLoading(false);
    }
  };

  const copyToClipboard = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      // quick visual feedback could be added later
    } catch (err) {
      console.warn('copy failed', err);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-3xl mx-auto px-4">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Profile</h1>
          <div className="flex gap-2">
            <button onClick={() => navigate('/student/dashboard')} className="px-4 py-2 bg-gray-100 rounded-lg">Back</button>
            <button onClick={() => window.location.reload()} className="px-4 py-2 bg-gray-100 rounded-lg">Refresh</button>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-md mb-6">
          <div className="flex items-center gap-4">
            <div className="w-20 h-20 rounded-full bg-gradient-to-br from-blue-600 to-purple-600 flex items-center justify-center text-white font-bold text-2xl">
              {user?.name?.charAt(0)?.toUpperCase() || 'U'}
            </div>
            <div>
              <h2 className="text-xl font-semibold">{user?.name || 'User'}</h2>
              <p className="text-sm text-gray-600">{user?.email}</p>
              <p className="text-sm text-gray-600">{user?.branch} • Year {user?.year}</p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-4 text-sm text-gray-700">
            <div className="p-3 bg-gray-50 rounded-lg border">Roll No<br/><span className="font-semibold">{user?.rollNo || 'N/A'}</span></div>
            <div className="p-3 bg-gray-50 rounded-lg border">Credits<br/><span className="font-semibold">{user?.credits ?? 'N/A'}</span></div>
            <div className="p-3 bg-gray-50 rounded-lg border">GPA<br/><span className="font-semibold">{user?.gpa ?? 'N/A'}</span></div>
            <div className="p-3 bg-gray-50 rounded-lg border">Level<br/><span className="font-semibold">{user?.level || '-'}</span></div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-md">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold">AI Profile Summary</h3>
            <div className="flex items-center gap-2">
              <button onClick={askAi} className="px-3 py-2 bg-gradient-to-r from-purple-600 to-blue-600 text-white rounded-lg text-sm flex items-center gap-2">
                {aiLoading ? <FaSyncAlt className="animate-spin" /> : 'Generate'}
              </button>
            </div>
          </div>

          {aiLoading && <p className="text-sm text-gray-500">Generating summary...</p>}
          {error && <p className="text-sm text-red-500 mb-2">{error}</p>}

          {aiSummary ? (
            <div className="space-y-3">
              <pre className="whitespace-pre-wrap text-sm bg-gray-50 p-4 rounded-lg border text-gray-900">{aiSummary}</pre>
              <div className="flex gap-2">
                <button onClick={() => copyToClipboard(aiSummary)} className="px-3 py-2 bg-gray-100 rounded-lg text-sm flex items-center gap-2"><FaRegCopy /> Copy</button>
                <button onClick={askAi} className="px-3 py-2 bg-gray-100 rounded-lg text-sm flex items-center gap-2"><FaSyncAlt /> Regenerate</button>
              </div>
            </div>
          ) : (
            <p className="text-sm text-gray-600">No AI summary yet — click Generate to create one using Gemini.</p>
          )}
        </div>
      </div>
    </div>
  );
}
import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { userAPI } from '../api/client';
import { useToast } from '../context/ToastContext';
import SafeImg from '../components/SafeImg';

const ProfilePage = () => {
  const { user, saveAuth } = useAuth();
  const toast = useToast();
  const [editing, setEditing] = useState(false);
  const [formData, setFormData] = useState({
    name: user?.name || '',
    email: user?.email || '',
    rollNo: user?.rollno || user?.rollNo || '',
    dob: user?.dob || '',
    class: user?.class || '',
    department: user?.department || '',
    profilePic: null,
  });
  const [loading, setLoading] = useState(false);

  const isStudent = user?.roles?.includes('student');

  // Calculate profile completion
  const calculateCompletion = () => {
    const fields = ['name', 'email', 'rollNo', 'dob', 'class', 'department'];
    const filled = fields.filter(field => formData[field]).length;
    const total = isStudent ? fields.length : fields.length - 1; // exclude rollNo for non-students
    return Math.round((filled / total) * 100);
  };

  const completion = calculateCompletion();

  const handleChange = (e) => {
    if (e.target.name === 'profilePic') {
      setFormData({ ...formData, profilePic: e.target.files[0] });
    } else {
      setFormData({ ...formData, [e.target.name]: e.target.value });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      const updateData = new FormData();
      Object.keys(formData).forEach(key => {
        if (formData[key]) {
          updateData.append(key, formData[key]);
        }
      });

      const { data } = await userAPI.update(user?._id || user?.id, updateData);
      saveAuth(data.user, localStorage.getItem('token'));
      toast.success('Profile updated successfully!');
      setEditing(false);
    } catch (error) {
      console.error('Profile update failed:', error);
      toast.error('Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 px-8 py-6">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-900 mb-6">My Profile</h1>

        {/* Profile Completion Card */}
        <div className="bg-gradient-to-r from-emerald-500 to-emerald-600 text-white p-6 rounded-xl shadow-sm mb-6">
          <div className="flex justify-between items-center mb-3">
            <h2 className="text-xl font-bold">Profile Completion</h2>
            <span className="text-3xl font-bold">{completion}%</span>
          </div>
          <div className="w-full bg-emerald-700 rounded-full h-3">
            <div
              className="bg-white h-3 rounded-full transition-all duration-500"
              style={{ width: `${completion}%` }}
            />
          </div>
          {completion < 100 && (
            <p className="text-sm text-emerald-100 mt-3">
              Complete your profile to unlock all features!
            </p>
          )}
        </div>

        {/* Profile Form */}
        <div className="bg-white p-8 rounded-xl shadow-sm border">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-bold text-gray-900">Personal Information</h2>
            {!editing && (
              <button
                onClick={() => setEditing(true)}
                className="bg-emerald-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-emerald-700 transition"
              >
                Edit Profile
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Profile Picture */}
            <div className="flex items-center gap-6">
              <SafeImg
                src={user?.profilePic || `https://ui-avatars.com/api/?name=${user?.name || 'User'}`}
                alt="Profile"
                className="w-24 h-24 rounded-full"
              />
              {editing && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Change Profile Picture
                  </label>
                  <input
                    type="file"
                    name="profilePic"
                    onChange={handleChange}
                    accept="image/*"
                    className="text-sm text-gray-600"
                  />
                </div>
              )}
            </div>

            {/* Form Fields */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Full Name</label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  disabled={!editing}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 disabled:bg-gray-100"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  disabled={!editing}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 disabled:bg-gray-100"
                />
              </div>

              {isStudent && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Roll Number</label>
                  <input
                    type="text"
                    name="rollNo"
                    value={formData.rollNo}
                    onChange={handleChange}
                    disabled={!editing}
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 disabled:bg-gray-100"
                  />
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Date of Birth</label>
                <input
                  type="date"
                  name="dob"
                  value={formData.dob}
                  onChange={handleChange}
                  disabled={!editing}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 disabled:bg-gray-100"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Class</label>
                <input
                  type="text"
                  name="class"
                  value={formData.class}
                  onChange={handleChange}
                  disabled={!editing}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 disabled:bg-gray-100"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Department</label>
                <input
                  type="text"
                  name="department"
                  value={formData.department}
                  onChange={handleChange}
                  disabled={!editing}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 disabled:bg-gray-100"
                />
              </div>
            </div>

            {editing && (
              <div className="flex gap-4">
                <button
                  type="submit"
                  disabled={loading}
                  className="bg-emerald-600 text-white px-6 py-2.5 rounded-lg font-medium hover:bg-emerald-700 transition disabled:opacity-50"
                >
                  {loading ? 'Saving...' : 'Save Changes'}
                </button>
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  className="bg-gray-200 text-gray-700 px-6 py-2.5 rounded-lg font-medium hover:bg-gray-300 transition"
                >
                  Cancel
                </button>
              </div>
            )}
          </form>
        </div>
      </div>
    </div>
  );
};

export default ProfilePage;
