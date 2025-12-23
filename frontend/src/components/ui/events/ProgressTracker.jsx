import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { io } from 'socket.io-client';
import client from '../../../api/client';

export default function ProgressTracker({ eventId, event, status = 'Draft', steps = ['Draft','Pending','Approved','Published'] }) {
  const [currentStatus, setCurrentStatus] = useState(event?.status || status);
  const [loading, setLoading] = useState(Boolean(eventId && !event));
  const [error, setError] = useState('');
  const [socketConnected, setSocketConnected] = useState(false);

  useEffect(() => {
    let mounted = true;
    const fetchEvent = async () => {
      if (!eventId) return;
      setLoading(true);
      setError('');
      try {
        const res = await client.get(`/api/events/${eventId}`);
        // API might return { event: {...} } or the event directly
        const payload = res?.data?.event ? res.data.event : (res?.data || {});
        if (!mounted) return;
        if (payload?.status) setCurrentStatus(payload.status);
      } catch (err) {
        console.warn('Failed to load event for ProgressTracker', err?.response?.data || err?.message || err);
        if (mounted) setError(err?.response?.data?.message || err?.message || 'Failed to load event');
      } finally {
        if (mounted) setLoading(false);
      }
    };

    if (eventId && !event) fetchEvent();
    return () => { mounted = false; };
  }, [eventId, event]);

  useEffect(() => {
    // If parent passes an `event` object keep in sync
    if (event?.status) setCurrentStatus(event.status);
  }, [event]);

  useEffect(() => {
    if (!eventId) return undefined;
    let socket;
    try {
      socket = io();
      socket.on('connect', () => {
        setSocketConnected(true);
        try { socket.emit('join', `event:${eventId}`); } catch (e) {}
      });

      socket.on('disconnect', () => setSocketConnected(false));

      socket.on('event-status-updated', (payload) => {
        try {
          if (!payload) return;
          const id = payload.id || payload._id || payload.eventId;
          const newStatus = payload.status || payload.newStatus || payload.state;
          if (String(id) === String(eventId) && newStatus) {
            setCurrentStatus(newStatus);
          }
        } catch (e) {
          console.warn('ProgressTracker socket handler', e);
        }
      });

      // Some servers emit 'new-approved-event' with full event payload
      socket.on('new-approved-event', (ev) => {
        try {
          if (!ev) return;
          const id = ev._id || ev.id;
          if (String(id) === String(eventId) && ev.status) setCurrentStatus(ev.status);
        } catch (e) {}
      });
    } catch (e) {
      console.warn('Failed to init ProgressTracker socket', e);
    }

    return () => {
      try { if (socket) socket.disconnect(); } catch (e) {}
    };
  }, [eventId]);

  const idx = Math.max(0, steps.indexOf(currentStatus));
  const pct = ((idx + 1) / steps.length) * 100;

  return (
    <div className="p-3 bg-white/50 backdrop-blur rounded-lg border">
      <div className="flex items-center justify-between mb-2">
        <div className="text-sm text-slate-600">Status: <strong>{currentStatus}</strong></div>
        <div className="text-xs text-slate-500 flex items-center gap-2">
          {loading && <span className="text-xs">Loading...</span>}
          {!loading && socketConnected && <span className="text-xs text-green-600">Live</span>}
        </div>
      </div>

      <div className="h-2 bg-slate-200 rounded overflow-hidden">
        <motion.div initial={{ width: 0 }} animate={{ width: `${pct}%` }} className="h-2 bg-gradient-to-r from-green-400 to-blue-600" />
      </div>

      <div className="flex items-center justify-between text-xs text-slate-500 mt-2">
        {steps.map(s => <div key={s}>{s}</div>)}
      </div>

      {error && <div className="mt-2 text-xs text-red-600">{error}</div>}
    </div>
  );
}
