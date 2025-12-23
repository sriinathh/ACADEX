import React from 'react';

const links = [
  { id: 'hallticket', label: 'My Hall Ticket' },
  { id: 'seating', label: 'Seating Map' },
  { id: 'mindmap', label: 'Mind Map' },
  { id: 'events', label: 'Events' },
  { id: 'calendar', label: 'Calendar' },
  { id: 'profile', label: 'My Profile' },
  { id: 'community', label: 'Community' },
  { id: 'courses', label: 'Courses & Quizzes' },
];

export default function QuickLinksRibbon() {
  const handleClick = (id) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="mt-4 overflow-x-auto py-2">
      <div className="flex gap-3 w-max">
        {links.map((l) => (
          <button
            key={l.id}
            onClick={() => handleClick(l.id)}
            className="px-4 py-2 rounded-full bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border dark:border-slate-700 hover:brightness-95"
          >
            {l.label}
          </button>
        ))}
      </div>
    </div>
  );
}
