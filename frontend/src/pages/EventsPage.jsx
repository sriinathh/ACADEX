import React, { useEffect, useState } from 'react';
import { getUpcomingEvents, registerForEvent } from '../api/eventsApi';
import { io } from 'socket.io-client';
import { useToast } from '../context/ToastContext';
import EventCard from '../components/events/EventCard';
import EventModal from '../components/events/EventModal';

export default function EventsPage() {
  const [events, setEvents] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(false);
  const token = localStorage.getItem('token');
  const toast = useToast();

  useEffect(() => { load(); }, []);

  // Poll for new approved events every 20 seconds to keep list dynamic
  useEffect(() => {
    const id = setInterval(() => { load(); }, 20000);
    // socket listener for real-time
    const socket = io(process.env.REACT_APP_SOCKET_URL || 'http://localhost:5000');
    socket.on('connect', () => { try { socket.emit('join-room', 'events'); } catch (e) {} });
    socket.on('new-approved-event', (ev) => {
      try {
        const eventObj = ev && ev._id ? ev : (ev?.event || ev?.data || ev);
        if (!eventObj || !eventObj._id) return;
        setEvents(prev => {
          if (prev.some(p => String(p._id) === String(eventObj._id))) return prev;
          toast?.success(`New event: ${eventObj.title || 'Untitled'}`);
          return [eventObj, ...prev];
        });
      } catch (e) { console.warn('EventsPage socket error', e); }
    });
    return () => { clearInterval(id); try { socket.close(); } catch (e) {} };
  }, []);

  const load = async () => {
    try {
      const res = await getUpcomingEvents();
      setEvents(res.data || []);
    } catch (err) { console.error('load events', err); }
  };

  const onRegister = async (ev) => {
    if (!token) return alert('Please login to register');
    setLoading(true);
    try {
      await registerForEvent(ev._id, token);
      alert('Registered successfully');
      // Optimistically mark as registered in UI
      setEvents(prev => prev.map(e => e._id === ev._id ? { ...e, _registered: true } : e));
    } catch (err) {
      console.error('register error', err);
      alert(err?.response?.data?.message || 'Registration failed');
    }
    setLoading(false);
    setSelected(null);
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-6xl mx-auto px-4">
        <h2 className="text-2xl font-semibold mb-6">Events</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {events.map(ev => (
            <EventCard key={ev._id} event={ev} onView={(e) => setSelected(e)} />
          ))}
        </div>
      </div>

      <EventModal event={selected} onClose={() => setSelected(null)} onRegister={onRegister} />
    </div>
  );
}
