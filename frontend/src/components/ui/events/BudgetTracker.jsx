import React from 'react';
import useEvent from '../../../hooks/useEvent';

export default function BudgetTracker({ event = {}, eventId, estimated = 10000, approved = 6000, spent = 3200 }) {
  const { event: ev } = useEvent(eventId, { initialEvent: event });
  const source = ev || event || {};
  const est = source.budget?.estimated ?? estimated;
  const app = source.budget?.approved ?? approved;
  const sp = source.budget?.spent ?? spent;
  const pct = Math.min(100, Math.round((sp / (est || 1)) * 100));
  const dash = `${pct} ${100 - pct}`;
  const circlePath = 'M18 2.0845a15.9155 15.9155 0 1 0 0 31.831';
  return (
    <div className="flex items-center gap-4 p-3 bg-white/50 backdrop-blur rounded-lg border">
      <svg width="72" height="72" viewBox="0 0 36 36" className="rounded-full">
        <path d={circlePath} fill="none" stroke="#e6e6e6" strokeWidth="2" />
        <path d={circlePath} fill="none" stroke="#4ade80" strokeWidth="2" strokeDasharray={dash} strokeLinecap="round" />
      </svg>
      <div>
        <div className="text-sm font-semibold">Budget</div>
        <div className="text-xs text-slate-500">Estimated: ₹{est} • Approved: ₹{app}</div>
        <div className="text-sm font-bold mt-1">Spent: ₹{sp} ({pct}%)</div>
      </div>
    </div>
  );
}
