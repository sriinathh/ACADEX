import React from 'react';
import AuthForm from './AuthForm';

export default function StudentLogin() {
  return <AuthForm roleKey="student" roleLabel="Student" showRoll={true} allowGoogle={true} redirectTo="/student/dashboard" />;
}
