import axios from 'axios';

const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:5000';

const client = axios.create({
  baseURL: API_BASE,
  headers: { 'Accept': 'application/json' },
  withCredentials: true,
});

function extractError(err) {
  if (!err) return 'Network error';
  if (err.response && err.response.data) {
    return err.response.data.message || JSON.stringify(err.response.data) || err.message;
  }
  return err.message || String(err);
}

// OTP endpoints (try /api/auth first, fallback to root)
async function sendRegisterOtp(payload) {
  try {
    const res = await client.post('/api/auth/send-register-otp', payload);
    return res.data;
  } catch (err) {
    // fallback
    try {
      const res = await client.post('/send-register-otp', payload);
      return res.data;
    } catch (e) {
      throw new Error(extractError(e));
    }
  }
}

async function sendForgotOtp(payload) {
  try {
    const res = await client.post('/api/auth/send-forgot-otp', payload);
    return res.data;
  } catch (err) {
    try { const res = await client.post('/send-forgot-otp', payload); return res.data; } catch (e) { throw new Error(extractError(e)); }
  }
}

async function resetPassword(payload) {
  try {
    const res = await client.post('/api/auth/reset-password', payload);
    return res.data;
  } catch (err) {
    try { const res = await client.post('/reset-password', payload); return res.data; } catch (e) { throw new Error(extractError(e)); }
  }
}

// Registration: multipart/form-data expected
async function register(roleKey, formData) {
  const config = { headers: { 'Content-Type': 'multipart/form-data' } };
  const roleEndpoint = `/api/auth/${roleKey}/register`;
  try {
    const res = await client.post(roleEndpoint, formData, config);
    return res.data;
  } catch (err) {
    // fallback to generic
    try {
      const res = await client.post('/api/auth/register', formData, config);
      return res.data;
    } catch (e) {
      throw new Error(extractError(e));
    }
  }
}

// Login: role-specific first, then generic with role included
async function login(roleKey, payload) {
  const roleEndpoint = `/api/auth/${roleKey}/login`;
  try {
    const res = await client.post(roleEndpoint, payload);
    return res.data;
  } catch (err) {
    // try generic
    try {
      const res = await client.post('/api/auth/login', { ...payload, role: roleKey });
      return res.data;
    } catch (e) {
      throw new Error(extractError(e));
    }
  }
}

async function adminLogin(payload) {
  try {
    const res = await client.post('/api/auth/admin/login', payload);
    return res.data;
  } catch (err) {
    try { const res = await client.post('/api/admin/login', payload); return res.data; } catch (e) { throw new Error(extractError(e)); }
  }
}

async function googleLogin(payload) {
  try {
    const res = await client.post('/api/auth/google-login', payload);
    return res.data;
  } catch (err) {
    throw new Error(extractError(err));
  }
}

async function getMe() {
  try {
    const res = await client.get('/api/auth/me');
    return res.data;
  } catch (err) {
    throw new Error(extractError(err));
  }
}

export default {
  sendRegisterOtp,
  sendForgotOtp,
  resetPassword,
  register,
  login,
  adminLogin,
  googleLogin,
  getMe,
};
