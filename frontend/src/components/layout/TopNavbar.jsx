import React from 'react';

export default function TopNavbar({ user, stats, logout, navigate, onOpenNotifications }) {
  return (
    <div className="flex items-center justify-between mb-6 py-3">
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-3">
          <img
            src="https://res.cloudinary.com/dfeyi8eom/image/upload/acadex_tz3ew5.jpg"
            alt="ACADEX"
            className="h-16 w-16 object-cover rounded-md shadow-sm"
          />
          <div className="hidden sm:block">
            <h1 className="text-xl font-extrabold text-gray-900">ACADEX</h1>
            <p className="text-sm text-gray-500">Events Organizer</p>
          </div>
          <h1 className="sr-only">ACADEX</h1>
        </div>

        <div>
          <h1 className="text-2xl font-semibold text-gray-800">Welcome{user?.name ? `, ${String(user.name).split(' ')[0].toUpperCase()}` : ''}</h1>
        </div>
      </div>

      <div className="flex items-center gap-4">
        <button onClick={() => onOpenNotifications && onOpenNotifications()} className="px-2 py-1 bg-white text-slate-700 rounded shadow">
          Notifications
          <span className="absolute -top-1 -right-1 inline-flex items-center justify-center px-1.5 py-0.5 text-xs font-semibold text-white bg-red-500 rounded-full">{stats?.totalNotifications || ''}</span>
        </button>
        <div className="text-sm text-gray-600 truncate max-w-xs">{user?.email}</div>
        <button onClick={() => navigate('/profile')} className="px-3 py-1 bg-white border rounded text-sm hover:bg-gray-50">Profile</button>
        <button onClick={() => { logout && logout(); navigate('/'); }} className="px-3 py-1 bg-red-600 text-white rounded hover:bg-red-700">Logout</button>
      </div>
    </div>
  );
}
 
