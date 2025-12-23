import React, { useEffect, useState } from 'react';
import client from '../../api/client';

function getRemaining(target) {
  const diff = new Date(target) - new Date();
  if (diff <= 0) return null;
  const days = Math.floor(diff / (1000*60*60*24));
  const hours = Math.floor((diff / (1000*60*60)) % 24);
  const minutes = Math.floor((diff / (1000*60)) % 60);
  return { days, hours, minutes };
}

export default function ExamCountdown(){
  const [next, setNext] = useState(null);
  const [rem, setRem] = useState(null);

  useEffect(() => {
    let mounted = true;
    client.get('/api/student/next-exam')
      .then((r) => { if (mounted) setNext(r.data); })
      .catch(() => { if (mounted) setNext({ examName: 'DS Mid Sem', date: '2025-03-21T09:00:00.000Z' }); })
      .finally(() => {});
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    if (!next) return;
    const id = setInterval(() => setRem(getRemaining(next.date)), 1000);
    setRem(getRemaining(next.date));
    return () => clearInterval(id);
  }, [next]);

  if (!next) return <div className="bg-white dark:bg-slate-900 rounded-xl p-4 h-24" />;

  return (
    <div className="bg-white dark:bg-slate-900 rounded-xl p-4 text-slate-900 dark:text-slate-100">
      <h3 className="text-lg font-semibold">Next Exam</h3>
      <div className="mt-2">
        <div className="text-sm text-slate-300">{next.examName}</div>
        {rem ? (
          <div className="mt-2 text-xl font-bold">{rem.days}d {rem.hours}h {rem.minutes}m</div>
        ) : <div className="mt-2 text-sm text-slate-400">No upcoming exam</div>}
        <button className="mt-3 px-3 py-1 bg-green-600 text-black rounded">Open Checklist</button>
      </div>
    </div>
  );
}
