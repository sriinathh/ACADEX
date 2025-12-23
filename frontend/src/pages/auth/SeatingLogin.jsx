import React from 'react';
import AuthForm from './AuthForm';

export default function SeatingLogin() {
  return <AuthForm roleKey="seating" roleLabel="Seating Manager" showRoll={false} allowGoogle={true} redirectTo="/dashboard/seating" />;
}
