import React, { useMemo } from 'react';
import useEvent from '../../../hooks/useEvent';

export default function RegistrationCharts({ eventId, data = [] }) {
  const { event } = useEvent(eventId);

  const values = useMemo(() => {
    if (event?.registrations?.length) {
      // build simple daily counts for last 7 days from registrations' createdAt
      const days = 7;
      const counts = Array.from({ length: days }).map(() => 0);
      const now = Date.now();
      const oneDay = 24 * 60 * 60 * 1000;
      event.registrations.forEach(r => {
        const t = new Date(r.createdAt || r.at || r.ts || r.timestamp || now).getTime();
        const diff = Math.floor((now - t) / oneDay);
        if (diff >= 0 && diff < days) {
          counts[days - 1 - diff] += 1;
        }
      });
      return counts;
    }
    return data.length ? data : [2,5,3,6,8,4,7,5];
  }, [event, data]);

  const max = Math.max(...values, 1);
  const width = 200; const height = 60;
  const points = values.map((v,i) => `${(i/(values.length-1))*width},${height - (v/max)*height}`).join(' ');
  return (
    <div className="p-3 bg-white/60 backdrop-blur rounded-lg border">
      <div className="text-sm font-semibold mb-2">Registration Trends</div>
      <svg width={width} height={height} className="block">
        <polyline fill="none" stroke="#3b82f6" strokeWidth="2" points={points} />
      </svg>
    </div>
  );
}
