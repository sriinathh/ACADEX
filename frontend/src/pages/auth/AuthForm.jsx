import React, { useState } from 'react';
import { GoogleLogin } from '@react-oauth/google';
import { jwtDecode } from 'jwt-decode';
import { useNavigate } from 'react-router-dom';
import authApi from '../../utils/authApi';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export default function AuthForm({ roleKey='student', roleLabel='Student', showRoll=true, allowGoogle=true, allowRegister=true, allowProfilePic=true, redirectTo='/dashboard/student' }) {
  const navigate = useNavigate();
  const { saveAuth } = useAuth();
  const toast = useToast();
  React.useEffect(() => {
    console.log('AuthForm mounted for role:', roleKey, 'label:', roleLabel);
  }, [roleKey, roleLabel]);
  const [mode, setMode] = useState('login');
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    name: '', email: '', rollno: '', password: '', otp: '', newPassword: '', profilePic: null
  });

  const handleChange = (e) => {
    if (e.target.name === 'profilePic') setForm({ ...form, profilePic: e.target.files[0] });
    else setForm({ ...form, [e.target.name]: e.target.value });
  };

  const sendRegisterOtp = async (e) => {
    e?.preventDefault();
    setLoading(true);
    try {
      await authApi.sendRegisterOtp({ email: form.email });
      toast.success('OTP sent');
      setMode('verify-register');
    } catch (err) { console.error(err); toast.error(err?.message || 'Failed to send OTP'); }
    setLoading(false);
  };

  const verifyAndCreateUser = async (e) => {
    e?.preventDefault();
    setLoading(true);
    try {
      const payload = new FormData();
      payload.append('name', form.name);
      payload.append('email', form.email);
      payload.append('password', form.password);
      payload.append('otp', form.otp);
      if (showRoll) payload.append('rollno', form.rollno);
      if (form.profilePic) payload.append('profilePic', form.profilePic);

      const res = await authApi.register(roleKey, payload);
      // Ensure the returned user object includes the role we just registered for
      const userObj = res.user || {};
      if (!Array.isArray(userObj.roles)) userObj.roles = [roleKey];
      else if (!userObj.roles.includes(roleKey)) userObj.roles.push(roleKey);

      // Persist and update app auth state
      saveAuth(userObj, res.token);
      navigate(redirectTo);
    } catch (err) { toast.error(err?.message || 'Registration failed'); }
    setLoading(false);
  };

  const handleLogin = async (e) => {
    e?.preventDefault();
    setLoading(true);
    try {
      const res = await authApi.login(roleKey, { email: form.email, password: form.password });
      // Make sure the stored user reflects the role we requested during login
      const userObj = res.user || {};
      if (!Array.isArray(userObj.roles)) userObj.roles = [roleKey];
      else if (!userObj.roles.includes(roleKey)) userObj.roles.push(roleKey);

      // Persist and update app auth state
      saveAuth(userObj, res.token);
      navigate(redirectTo);
    } catch (err) { toast.error(err?.message || 'Login failed'); }
    setLoading(false);
  };

  const sendForgotOtp = async () => {
    try {
      await authApi.sendForgotOtp({ email: form.email });
      toast.success('OTP sent');
      setMode('forgot-verify');
    } catch (err) { console.error(err); toast.error(err?.message || 'Failed'); }
  };

  const resetPassword = async () => {
    try {
      await authApi.resetPassword({ email: form.email, otp: form.otp, newPassword: form.newPassword });
      toast.success('Password reset');
      setMode('login');
    } catch (err) { console.error(err); toast.error(err?.message || 'Failed'); }
  };

  const googleSuccess = async (googleData) => {
    try {
      const decoded = jwtDecode(googleData.credential);
      const res = await authApi.googleLogin({ name: decoded.name, email: decoded.email, googleId: decoded.sub, picture: decoded.picture, role: roleKey });
      // Ensure google-authenticated user reflects the requested role
      const userObj = res.user || {};
      if (!Array.isArray(userObj.roles)) userObj.roles = [roleKey];
      else if (!userObj.roles.includes(roleKey)) userObj.roles.push(roleKey);

      // Persist and update app auth state
      saveAuth(userObj, res.token);
      navigate(redirectTo);
    } catch (err) { toast.error(err?.message || 'Google login failed'); }
  };

  const googleError = () => toast.error('Google login cancelled');

  return (
    <div className="min-h-screen bg-white flex justify-center items-center p-5">
      <div className="w-full max-w-md bg-white p-6 rounded-2xl shadow-2xl border border-gray-200">
        <h1 className="text-xl font-bold mb-1 text-gray-900">{roleLabel} Portal</h1>
        <p className="text-xs text-gray-600 mb-4">{`Login or Register to continue as ${roleLabel.toLowerCase()}`}</p>

        {allowRegister && (
          <>
            <div className="flex gap-2 mb-5">
              <button onClick={() => setMode('login')} className={`flex-1 py-2 rounded-full text-xs text-white ${mode === 'login' ? 'bg-green-600' : 'bg-gray-400'}`}>Login</button>
              <button onClick={() => setMode('register')} className={`flex-1 py-2 rounded-full text-xs text-white ${mode === 'register' ? 'bg-green-600' : 'bg-gray-400'}`}>Register</button>
            </div>

            {mode === 'register' && (
              <form onSubmit={sendRegisterOtp} className="space-y-3">
                <input name="name" placeholder="Full Name" onChange={handleChange} className="input-box" required />
                <input name="email" placeholder="Email" onChange={handleChange} className="input-box" required />
                {showRoll && <input name="rollno" placeholder="Roll No" onChange={handleChange} className="input-box" required />}
                <input name="password" type="password" placeholder="Password" onChange={handleChange} className="input-box" required />
                {allowProfilePic && <input type="file" name="profilePic" onChange={handleChange} className="text-xs" />}
                <button className="btn-primary bg-green-600">{loading ? 'Sending OTP...' : 'Send OTP'}</button>
              </form>
            )}
          </>
        )}

        {mode === 'verify-register' && (
          <form onSubmit={verifyAndCreateUser} className="space-y-3">
            <input name="otp" placeholder="Enter OTP" onChange={handleChange} className="input-box" />
            <button className="btn-primary bg-green-600">{loading ? 'Verifying...' : 'Verify & Register'}</button>
          </form>
        )}

        {mode === 'login' && (
          <form onSubmit={handleLogin} className="space-y-3">
            <input name="email" placeholder="Email" onChange={handleChange} className="input-box" />
            <input name="password" type="password" placeholder="Password" onChange={handleChange} className="input-box" />
            <button className="btn-primary bg-green-600">{loading ? 'Logging in...' : 'Login'}</button>
            <p className="text-xs text-blue-600 cursor-pointer hover:underline" onClick={() => setMode('forgot')}>Forgot Password?</p>
            {allowGoogle && (
              <div className="mt-4">
                <GoogleLogin onSuccess={googleSuccess} onError={googleError} useOneTap={false} />
              </div>
            )}
          </form>
        )}

        {mode === 'forgot' && (
          <div className="space-y-3">
            <input name="email" placeholder="Enter your email" onChange={handleChange} className="input-box" />
            <button className="btn-primary bg-green-600" onClick={sendForgotOtp}>Send OTP</button>
          </div>
        )}

        {mode === 'forgot-verify' && (
          <div className="space-y-3">
            <input name="otp" placeholder="Enter OTP" onChange={handleChange} className="input-box" />
            <input name="newPassword" placeholder="New Password" onChange={handleChange} className="input-box" />
            <button className="btn-primary bg-green-600" onClick={resetPassword}>Update Password</button>
          </div>
        )}

      </div>
    </div>
  );
}
