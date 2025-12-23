import React from 'react';
import AuthForm from './AuthForm';

export default function AdminLogin() {
  // Admin should not allow Google login, profile upload or registration
  return <AuthForm roleKey="admin" roleLabel="Admin" showRoll={false} allowGoogle={false} allowRegister={false} allowProfilePic={false} redirectTo="/dashboard/admin" />;
}
