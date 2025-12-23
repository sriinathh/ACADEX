import React, { useMemo } from 'react';
import useEvent from '../../../hooks/useEvent';

// expects data: [{ date: '2025-12-01', count: 2 }, ...]
export default function ActivityHeatmap({ data = [], eventId }) {
  const { event } = useEvent(eventId);

  const mapSource = useMemo(() => {
    if (event?.activity && Array.isArray(event.activity)) return event.activity;
    if (event?.registrations && Array.isArray(event.registrations)) {
      // build counts per day from registrations
      const counts = {};
      event.registrations.forEach(r => {
        const d = new Date(r.createdAt || r.at || r.ts || Date.now()).toISOString().slice(0,10);
        counts[d] = (counts[d] || 0) + 1;
      });
      return Object.entries(counts).map(([date, count]) => ({ date, count }));
    }
    return data;
  }, [event, data]);

  const map = new Map((mapSource || []).map(d => [new Date(d.date).toDateString(), d.count]));
  const days = Array.from({ length: 30 }).map((_, i) => {
    const dt = new Date(); dt.setDate(dt.getDate() - (29 - i));
    const key = dt.toDateString();
    return { date: dt, count: map.get(key) || 0 };
  });
  const max = Math.max(1, ...days.map(d => d.count));
  return (
    <div className="grid grid-cols-10 gap-1">
      {days.map(d => {
        const intensity = Math.round((d.count / max) * 200) + 40;
        return <div key={d.date.toISOString()} title={`${d.date.toDateString()} • ${d.count}`} className="w-6 h-6 rounded" style={{ background: `rgb(${255 - intensity}, ${255 - intensity}, ${255})` }} />;
      })}
    </div>
  );
}
