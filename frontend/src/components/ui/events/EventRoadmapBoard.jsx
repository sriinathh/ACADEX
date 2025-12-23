import React, { useEffect, useState } from 'react';
import useEvent from '../../../hooks/useEvent';

const DEFAULT_COLUMNS = ['Draft','Pending','Approved','Published'];

export default function EventRoadmapBoard({ events = [], eventId }) {
  const { event: singleEvent } = useEvent(eventId);
  const [columns, setColumns] = useState(() => {
    try {
      const raw = localStorage.getItem('roadmap.columns');
      return raw ? JSON.parse(raw) : DEFAULT_COLUMNS.reduce((acc, c) => ({ ...acc, [c]: [] }), {});
    } catch (e) { return DEFAULT_COLUMNS.reduce((acc, c) => ({ ...acc, [c]: [] }), {}); }
  });

  useEffect(() => { // seed
    const seedFrom = (events && events.length) ? events : (singleEvent ? [singleEvent] : []);
    if (seedFrom && seedFrom.length) {
      const copy = { ...columns };
      seedFrom.slice(0,10).forEach((ev, i) => {
        const col = ev.status || 'Draft';
        copy[col] = copy[col] || [];
        if (!copy[col].some(e => String(e._id) === String(ev._id))) copy[col].push(ev);
      });
      setColumns(copy);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep singleEvent in sync into columns when it updates
  useEffect(() => {
    if (!singleEvent || !singleEvent._id) return;
    setColumns(prev => {
      const next = Object.fromEntries(Object.entries(prev).map(([k,v]) => [k, v.filter(it => String(it._id) !== String(singleEvent._id))]));
      const col = singleEvent.status || 'Draft';
      next[col] = [...(next[col]||[]), singleEvent];
      return next;
    });
  }, [singleEvent]);

  useEffect(() => { localStorage.setItem('roadmap.columns', JSON.stringify(columns)); }, [columns]);

  const onDrop = (e, col) => {
    const id = e.dataTransfer.getData('text/id');
    if (!id) return;
    setColumns(prev => {
      const next = Object.fromEntries(Object.entries(prev).map(([k,v]) => [k, v.filter(it => String(it._id) !== id)]));
      const item = events.find(ev => String(ev._id) === id) || { _id: id, title: 'Moved item' };
      next[col] = [...(next[col]||[]), item];
      return next;
    });
  };

  return (
    <div className="flex gap-4 overflow-x-auto">
      {Object.keys(columns).map(col => (
        <div key={col} onDragOver={(e)=>e.preventDefault()} onDrop={(e)=>onDrop(e,col)} className="min-w-[220px] p-2 bg-white/60 backdrop-blur rounded-lg border">
          <div className="text-sm font-semibold mb-2">{col}</div>
          <div className="flex flex-col gap-2">
            {(columns[col]||[]).map(ev => (
              <div key={ev._id} draggable onDragStart={(e)=>e.dataTransfer.setData('text/id', String(ev._id))} className="p-2 bg-white rounded shadow-sm text-sm">{ev.title || ev._id}</div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
