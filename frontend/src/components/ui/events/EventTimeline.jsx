import React, { useEffect, useRef, useState, useCallback } from 'react';
import PropTypes from 'prop-types';
import { motion } from 'framer-motion';
import { io } from 'socket.io-client';
import client from '../../../api/client';
import { getUpcomingEvents } from '../../../api/eventsApi';
import useEvent from '../../../hooks/useEvent';

// Helper: safe date formatting
const formatDateTime = (d) => {
  try {
    if (!d) return 'TBA';
    const dt = new Date(d);
    if (isNaN(dt.getTime())) return 'TBA';
    return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(dt);
  } catch (e) {
    return 'TBA';
  }
};

// Helper: sort events ascending by date
const sortByDateAsc = (a, b) => {
  const da = new Date(a.date || a.eventDate || 0).getTime();
  const db = new Date(b.date || b.eventDate || 0).getTime();
  return da - db;
};

export default function EventTimeline({ events: propEvents, eventId }) {
  const [events, setEvents] = useState(Array.isArray(propEvents) ? [...propEvents].sort(sortByDateAsc) : []);
  const [loading, setLoading] = useState(false);
  const containerRef = useRef(null);
  const socketRef = useRef(null);

  // fetch timeline events if prop is empty
  const fetchTimeline = useCallback(async () => {
    setLoading(true);
    try {
      // try a dedicated endpoint first, fallback to upcoming
      let res;
      try {
        res = await client.get('/api/events/upcoming-timeline');
      } catch (e) {
        res = await getUpcomingEvents({ noCache: true });
      }
      const list = res?.data || [];
      setEvents(Array.isArray(list) ? list.sort(sortByDateAsc) : (list?.events || []).sort(sortByDateAsc));
    } catch (err) {
      console.warn('EventTimeline: failed to fetch timeline', err);
    }
    setLoading(false);
  }, []);

  // merge event into list if new or updated
  const upsertEvent = useCallback((ev) => {
    if (!ev || !ev._id) return;
    setEvents(prev => {
      const copy = Array.isArray(prev) ? [...prev] : [];
      const idx = copy.findIndex(p => String(p._id) === String(ev._id));
      if (idx >= 0) { copy[idx] = { ...copy[idx], ...ev }; }
      else copy.push(ev);
      return copy.sort(sortByDateAsc);
    });
  }, []);

  useEffect(() => {
    // props update
    if (Array.isArray(propEvents) && propEvents.length) {
      setEvents([...propEvents].sort(sortByDateAsc));
    }
  }, [propEvents]);

  useEffect(() => {
    fetchTimeline();

    // socket setup
    const SOCKET_URL = process.env.REACT_APP_SOCKET_URL || 'http://localhost:5000';
    const socket = io(SOCKET_URL, { transports: ['websocket', 'polling'] });
    socketRef.current = socket;
    socket.on('connect', () => {
      try { socket.emit('join-room', 'events'); } catch (e) {}
    });

    socket.on('new-approved-event', (data) => {
      try {
        const ev = data && data._id ? data : (data?.event || data?.data || data);
        upsertEvent(ev);
      } catch (e) { console.warn('timeline new-approved-event', e); }
    });

    socket.on('event-status-updated', (data) => {
      try { const ev = data && data._id ? data : (data?.event || data?.data || data); upsertEvent(ev); } catch (e) {}
    });

    socket.on('event-registration', (payload) => {
      // registration payload may include eventId and count or full event
      try {
        const eventObj = payload?.event || payload?.data || payload;
        if (eventObj && eventObj._id) upsertEvent(eventObj);
      } catch (e) {}
    });

    return () => {
      try { socket.disconnect(); } catch (e) {}
    };
  }, [fetchTimeline, upsertEvent]);

  // If a single eventId is provided, keep it in sync via useEvent hook
  const { event: singleEvent } = useEvent(eventId);
  useEffect(() => {
    if (singleEvent && singleEvent._id) upsertEvent(singleEvent);
  }, [singleEvent, upsertEvent]);

  // Horizontal scroll drag handling
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    let isDown = false;
    let startX;
    let scrollLeft;

    const onMouseDown = (e) => { isDown = true; el.classList.add('cursor-grabbing'); startX = e.pageX - el.offsetLeft; scrollLeft = el.scrollLeft; };
    const onMouseLeave = () => { isDown = false; el.classList.remove('cursor-grabbing'); };
    const onMouseUp = () => { isDown = false; el.classList.remove('cursor-grabbing'); };
    const onMouseMove = (e) => { if (!isDown) return; e.preventDefault(); const x = e.pageX - el.offsetLeft; const walk = (x - startX) * 1.2; el.scrollLeft = scrollLeft - walk; };

    el.addEventListener('mousedown', onMouseDown);
    el.addEventListener('mouseleave', onMouseLeave);
    el.addEventListener('mouseup', onMouseUp);
    el.addEventListener('mousemove', onMouseMove);

    return () => {
      el.removeEventListener('mousedown', onMouseDown);
      el.removeEventListener('mouseleave', onMouseLeave);
      el.removeEventListener('mouseup', onMouseUp);
      el.removeEventListener('mousemove', onMouseMove);
    };
  }, [containerRef]);

  const scrollBy = (amount) => {
    if (!containerRef.current) return;
    containerRef.current.scrollBy({ left: amount, behavior: 'smooth' });
  };

  return (
    <div className="rounded-2xl bg-white border border-gray-200 p-3 shadow-sm">
      <div className="flex items-center justify-between mb-2">
        <h4 className="text-md font-semibold">Timeline</h4>
        <div className="flex items-center gap-2">
          <button onClick={() => scrollBy(-300)} className="p-1 bg-gray-100 rounded hover:scale-105">◀</button>
          <button onClick={() => scrollBy(300)} className="p-1 bg-gray-100 rounded hover:scale-105">▶</button>
        </div>
      </div>

      <div ref={containerRef} className="flex gap-3 overflow-x-auto no-scrollbar py-2 px-1">
        {loading ? (
          Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="min-w-[220px] shrink-0 bg-gray-50 rounded-lg p-3 animate-pulse" />
          ))
        ) : (
          (events || []).map(ev => (
            <motion.div
              key={ev._id}
              whileHover={{ scale: 1.03, boxShadow: '0 6px 18px rgba(0,0,0,0.08)' }}
              className="min-w-[220px] shrink-0 bg-white rounded-lg border border-gray-100 p-3"
              layout
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-2 h-2 rounded-full" style={{ background: ev.status === 'Approved' ? '#16a34a' : ev.status === 'Pending' ? '#f59e0b' : '#9ca3af' }} />
                  <div className="text-sm font-semibold truncate" title={ev.title}>{ev.title}</div>
                </div>
                <div className="text-xs text-gray-500">{formatDateTime(ev.date || ev.eventDate)}</div>
              </div>
              <div className="text-xs text-gray-500 mt-2">{ev.category || 'Event'} • {ev.venue || 'TBA'}</div>
            </motion.div>
          ))
        )}
      </div>
    </div>
  );
}

EventTimeline.propTypes = {
  events: PropTypes.arrayOf(PropTypes.shape({
    _id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
    title: PropTypes.string,
    date: PropTypes.oneOfType([PropTypes.string, PropTypes.instanceOf(Date)]),
    eventDate: PropTypes.oneOfType([PropTypes.string, PropTypes.instanceOf(Date)]),
    venue: PropTypes.string,
    category: PropTypes.string,
    status: PropTypes.string,
  })),
};

EventTimeline.defaultProps = { events: [] };
