import React, { useEffect, useState } from 'react';
import client from '../../api/client';

export default function StudyPlanCard() {
  const [plan, setPlan] = useState(null);

  useEffect(() => {
    let mounted = true;
    client.get('/api/student/study-plan')
      .then((r) => { if (mounted) setPlan(r.data); })
      .catch(() => {
        if (mounted) setPlan({ dailyGoalHours: 2, completedTodayHours: 1.2, prioritySubjects: ['Maths','DSA'], timeSlots: ['6-8 AM','8-10 PM'], xp: 230, level: 4 });
      });
    return () => { mounted = false; };
  }, []);

  if (!plan) return <div className="bg-white dark:bg-slate-900 rounded-xl p-4 h-40" />;

  const pct = Math.min(100, Math.round((plan.completedTodayHours / plan.dailyGoalHours) * 100));

  return (
    <div className="bg-white dark:bg-slate-900 rounded-xl p-4 text-slate-900 dark:text-slate-100 shadow-sm">
      <h3 className="text-lg font-semibold">Study Plan</h3>
      <p className="text-sm text-slate-300">Daily Goal: {plan.dailyGoalHours} hrs - Completed: {plan.completedTodayHours} hrs</p>

      <div className="mt-3">
        <div className="w-full bg-slate-800 rounded h-3 overflow-hidden">
          <div className="h-3 bg-green-500" style={{ width: `${pct}%` }} />
        </div>
        <div className="mt-2 flex items-center justify-between text-sm">
          <div>XP: <span className="font-semibold">{plan.xp}</span></div>
          <div>Level: <span className="font-semibold">Level {plan.level} – Scholar</span></div>
        </div>

        <div className="mt-3 flex gap-2 flex-wrap">
          {plan.prioritySubjects.map((s) => (
            <span key={s} className="px-2 py-1 bg-slate-800 rounded text-sm">{s}</span>
          ))}
        </div>
      </div>
    </div>
  );
}
