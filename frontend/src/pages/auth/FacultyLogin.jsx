import React, { useEffect } from 'react';
import AuthForm from './AuthForm';

export default function FacultyLogin() { 
  useEffect(() => {
    console.log('FacultyLogin mounted');
  }, []);

  return <AuthForm roleKey="faculty" roleLabel="Faculty" showRoll={false} allowGoogle={true} redirectTo="/dashboard/faculty" />;
}
