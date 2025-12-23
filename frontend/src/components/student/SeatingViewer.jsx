import React, { useEffect, useState } from 'react';
import client from '../../api/client';

export default function SeatingViewer() {
  const [seat, setSeat] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    client.get('/api/student/seating/current')
      .then((r) => { if (mounted) setSeat(r.data); })
      .catch(() => {
        if (mounted) setSeat({
          examName: 'Mid Sem - DS',
          room: 'A-203',
          bench: 'Row 3, Bench 2',
          seatNumber: '14',
          layout: { rows: 5, cols: 6, studentSeat: { row: 3, col: 2 } },
        });
      })
      .finally(() => { if (mounted) setLoading(false); });
    return () => { mounted = false; };
  }, []);

  if (loading) return <div className="bg-white dark:bg-slate-900 rounded-xl p-4 h-40" />;

  const { layout } = seat;

  return (
    <div id="seating" className="bg-white dark:bg-slate-900 rounded-xl p-4 animate-[slideUp_0.4s_ease-out] text-slate-900 dark:text-slate-100">
      <h3 className="text-lg font-semibold">{seat.examName}</h3>
      <p className="text-sm text-slate-500 dark:text-slate-300">Room: {seat.room} • {seat.bench} • Seat: {seat.seatNumber}</p>

      <div className="mt-4">
        <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${layout.cols}, 1fr)` }}>
          {Array.from({ length: layout.rows * layout.cols }).map((_, idx) => {
            const r = Math.floor(idx / layout.cols) + 1;
            const c = (idx % layout.cols) + 1;
            const isStudent = layout.studentSeat.row === r && layout.studentSeat.col === c;
            return (
              <div key={idx} className={`border border-slate-200 dark:border-slate-700 p-2 text-center text-xs ${isStudent ? 'bg-green-600 text-black font-bold' : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'}`}>
                {r}-{c}
              </div>
            );
          })}
        </div>
        <p className="text-sm text-slate-300 mt-2">Report 20 minutes before exam.</p>
      </div>
    </div>
  );
}
