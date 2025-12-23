import React, { useEffect, useState } from 'react';

export default function DarkModeToggle() {
  // default to light theme unless user previously set 'dark'
  const [theme, setTheme] = useState(() => localStorage.getItem('theme') || 'light');

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [theme]);

  return (
    <button
      aria-label="Toggle theme"
      aria-pressed={theme === 'dark'}
      onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
      className={`p-2 rounded transition-colors duration-150 ${theme === 'dark' ? 'bg-slate-800 text-green-300 hover:bg-slate-700' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'}`}
    >
      {theme === 'dark' ? '🌙' : '☀️'}
    </button>
  );
}
