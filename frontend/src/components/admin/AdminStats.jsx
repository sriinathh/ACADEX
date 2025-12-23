import React from 'react';
import AdminStatsCards from './AdminStatsCards';

export default function AdminStats({ stats }){
  // thin wrapper to keep API consistent with requested name
  return <AdminStatsCards stats={stats} />;
}
