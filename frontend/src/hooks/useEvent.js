import { useEffect, useState, useRef } from 'react';
import { io } from 'socket.io-client';
import client from '../api/client';

// Hook to fetch an event by id (or accept an initial event) and subscribe to event room updates
export default function useEvent(eventId, { initialEvent } = {}) {
  const [event, setEvent] = useState(initialEvent || null);
  const [loading, setLoading] = useState(Boolean(eventId && !initialEvent));
  const [error, setError] = useState('');
  const [socketConnected, setSocketConnected] = useState(false);
  const socketRef = useRef(null);

  useEffect(() => {
    let mounted = true;
    const fetchEvent = async () => {
      if (!eventId) return;
      setLoading(true);
      setError('');
      try {
        const res = await client.get(`/api/events/${eventId}`);
        const payload = res?.data?.event ? res.data.event : (res?.data || {});
        if (!mounted) return;
        setEvent(payload);
      } catch (err) {
        console.warn('useEvent: failed to load event', err?.response?.data || err?.message || err);
        if (mounted) setError(err?.response?.data?.message || err?.message || 'Failed to load event');
      } finally {
        if (mounted) setLoading(false);
      }
    };

    if (eventId && !initialEvent) fetchEvent();
    return () => { mounted = false; };
  }, [eventId, initialEvent]);

  useEffect(() => {
    if (!eventId) return undefined;
    // Initialize socket for this hook instance
    try {
      const socket = io();
      socketRef.current = socket;
      socket.on('connect', () => {
        setSocketConnected(true);
        try { socket.emit('join', `event:${eventId}`); } catch (e) {}
      });
      socket.on('disconnect', () => setSocketConnected(false));

      // Generic event update handlers
      socket.on('event-updated', (payload) => {
        try {
          const id = payload?.id || payload?._id || payload?.eventId;
          if (String(id) === String(eventId)) setEvent((e) => ({ ...(e || {}), ...payload }));
        } catch (e) { console.warn('useEvent event-updated handler', e); }
      });

      socket.on('event-status-updated', (payload) => {
        try {
          const id = payload?.id || payload?._id || payload?.eventId;
          if (String(id) === String(eventId) && payload?.status) {
            setEvent((e) => ({ ...(e || {}), status: payload.status }));
          }
        } catch (e) { console.warn('useEvent status handler', e); }
      });

      socket.on('event-registration', (payload) => {
        try {
          const id = payload?.eventId || payload?._id || payload?.event;
          if (String(id) === String(eventId)) {
            setEvent((e) => {
              const registrations = Array.isArray(e?.registrations) ? [...e.registrations] : [];
              // payload may contain registration object
              if (payload?.registration) registrations.push(payload.registration);
              else if (payload?._id) registrations.push(payload);
              return { ...(e || {}), registrations };
            });
          }
        } catch (e) { console.warn('useEvent registration handler', e); }
      });

      // Some servers emit approved/new events with full payload
      socket.on('new-approved-event', (ev) => {
        try {
          const id = ev?._id || ev?.id;
          if (String(id) === String(eventId)) setEvent(ev);
        } catch (e) { }
      });

    } catch (e) {
      console.warn('useEvent: failed to init socket', e);
    }

    return () => {
      try { if (socketRef.current) socketRef.current.disconnect(); } catch (e) {}
    };
  }, [eventId]);

  return { event, loading, error, socketConnected, socket: socketRef.current };
}
