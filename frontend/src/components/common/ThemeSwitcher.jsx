import React, { useEffect, useState } from 'react';

export default function ThemeSwitcher() {
  const [dark, setDark] = useState(() => {
    try {
      const stored = localStorage.getItem('lb_theme');
      if (stored) return stored === 'dark';
    } catch (e) {}
    return document.documentElement.classList.contains('dark');
  });

  useEffect(() => {
    if (dark) document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
    localStorage.setItem('lb_theme', dark ? 'dark' : 'light');
  }, [dark]);

  return (
    <button
      onClick={() => setDark(!dark)}
      className="px-3 py-1 rounded-full border border-slate-600 text-slate-200 hover:bg-slate-800 transition"
      title="Toggle theme"
    >
      {dark ? '🌙' : '☀️'}
    </button>
  );
}
