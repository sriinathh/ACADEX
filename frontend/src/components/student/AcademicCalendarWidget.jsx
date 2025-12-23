import React, { useEffect, useState } from 'react';
import client from '../../api/client';

export default function AcademicCalendarWidget() {
  const [cal, setCal] = useState(null);

  useEffect(() => {
    let mounted = true;
    client.get('/api/student/calendar')
      .then((r) => { if (mounted) setCal(r.data); })
      .catch(() => {
        if (mounted) setCal({ events: [{ date: '2025-03-21', title: 'DS Mid Sem' }, { date: '2025-04-10', title: 'Hackathon' }] });
      });
    return () => { mounted = false; };
  }, []);

  if (!cal) return <div className="bg-white dark:bg-slate-900 rounded-xl p-4 h-48" />;

  return (
    <div id="calendar" className="bg-white dark:bg-slate-900 rounded-xl p-4 text-slate-900 dark:text-slate-100">
      <h3 className="text-lg font-semibold">Academic Calendar</h3>
      <div className="mt-3 space-y-2 text-sm">
        {cal.events.map((e, i) => (
          <div key={i} className="p-2 bg-slate-100 dark:bg-slate-800 rounded flex justify-between items-center">
            <div>
              <div className="font-medium">{e.title}</div>
              <div className="text-slate-400">{e.date}</div>
            </div>
            <div className="text-xs bg-slate-700 px-2 py-1 rounded">View</div>
          </div>
        ))}
      </div>
    </div>
  );
}
