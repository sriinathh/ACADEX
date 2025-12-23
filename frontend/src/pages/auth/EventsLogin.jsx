import React from 'react';
import AuthForm from './AuthForm';

export default function EventsLogin() {
  // Use 'events' roleKey to match role-specific endpoints and routes
  return <AuthForm roleKey="events" roleLabel="Events Organizer" showRoll={false} allowGoogle={true} redirectTo="/dashboard/events" />;
}
