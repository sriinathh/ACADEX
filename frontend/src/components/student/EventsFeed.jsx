import React, { useEffect, useState } from 'react';
import { getUpcomingEvents } from '../../api/eventsApi';
import { io } from 'socket.io-client';
import { useToast } from '../../context/ToastContext';

export default function EventsFeed() {
  const [events, setEvents] = useState(null);
  const toast = useToast();

  useEffect(() => {
    let mounted = true;
    const socket = io(process.env.REACT_APP_SOCKET_URL || 'http://localhost:5000');
    const load = () => {
        getUpcomingEvents()
        .then((r) => { if (mounted) {
          const d = r?.data || [];
          const list = Array.isArray(d) ? d : (d?.events || d?.data || (d ? [d] : []));
          setEvents(list);
        } })
        .catch(() => { if (mounted) setEvents([{ title: 'Hackathon 2025', date: '2025-04-10', club: 'Tech Club', status: 'Approved' }]); });
    };

    load();
    const id = setInterval(load, 20000);

    // socket listeners
    socket.on('connect', () => {
      try { socket.emit('join-room', 'events'); } catch (e) {}
    });

    socket.on('new-approved-event', (ev) => {
      try {
        const eventObj = ev && ev._id ? ev : (ev?.event || ev?.data || ev);
        if (!eventObj || !eventObj._id) return;
        setEvents(prev => {
          const existing = Array.isArray(prev) ? prev : (prev ? [prev] : []);
          if (existing.some(p => String(p._id) === String(eventObj._id))) return existing;
          toast?.success(`New event: ${eventObj.title || 'Untitled'}`);
          return [eventObj, ...existing];
        });
      } catch (e) { console.warn('EventsFeed socket error', e); }
    });

    return () => { mounted = false; clearInterval(id); try { socket.close(); } catch (e) {} };
  }, []);

  if (!events) return <div className="bg-white dark:bg-slate-900 rounded-xl p-4 h-40" />;

  return (
    <div id="events" className="bg-white dark:bg-slate-900 rounded-xl p-4 text-slate-900 dark:text-slate-100">
      <h3 className="text-lg font-semibold">Events & Clubs</h3>
      <div className="mt-3 space-y-2">
        {events.map((ev, i) => (
          <div key={i} className="p-3 bg-slate-100 dark:bg-slate-800 rounded flex justify-between items-center">
            <div>
              <div className="font-medium">{ev.title}</div>
              <div className="text-sm text-slate-500 dark:text-slate-400">{ev.club} • {ev.date}</div>
            </div>
            <div className="text-sm px-2 py-1 rounded-full bg-green-600 text-black">{ev.status || 'Open'}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
