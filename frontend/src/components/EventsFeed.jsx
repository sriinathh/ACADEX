import React, { useState, useEffect } from 'react';
import { eventsAPI } from '../api/client';
import { useToast } from '../context/ToastContext';
import SafeImg from './SafeImg';

const EventsFeed = () => {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(false);
  const toast = useToast();

  useEffect(() => {
    fetchEvents();
  }, []);

  const fetchEvents = async () => {
    try {
      setLoading(true);
      const { data } = await eventsAPI.getAll();
      const d = data;
      const list = Array.isArray(d) ? d : (d?.events || d?.data || (d ? [d] : []));
      setEvents(list);
    } catch (error) {
      console.error('Failed to fetch events:', error);
      // Mock data fallback
      setEvents([
        {
          id: '1',
          title: 'Tech Fest 2025',
          date: '2025-12-20',
          poster: 'https://via.placeholder.com/400x200/10b981/ffffff?text=Tech+Fest',
          description: 'Annual technical festival with coding competitions',
        },
        {
          id: '2',
          title: 'Career Fair',
          date: '2025-12-25',
          poster: 'https://via.placeholder.com/400x200/3b82f6/ffffff?text=Career+Fair',
          description: 'Meet top recruiters and explore opportunities',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (eventId) => {
    try {
      await eventsAPI.register(eventId);
      toast.success('Successfully registered for event!');
    } catch (error) {
      console.error('Failed to register:', error);
      toast.error('Registration failed. Please try again.');
    }
  };

  if (loading) {
    return (
      <div className="bg-white p-6 rounded-xl shadow-sm border">
        <div className="h-6 bg-gray-200 rounded w-1/3 mb-4 animate-pulse"></div>
        <div className="space-y-4">
          <div className="h-48 bg-gray-200 rounded-lg animate-pulse"></div>
          <div className="h-48 bg-gray-200 rounded-lg animate-pulse"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white p-6 rounded-xl shadow-sm border">
      <h3 className="text-lg font-bold text-gray-900 mb-4">Events & Club Activities</h3>

      <div className="space-y-4">
        {events.map(event => (
          <div key={event.id} className="border rounded-lg overflow-hidden hover:shadow-md transition">
            <SafeImg src={event.poster} alt={event.title} className="w-full h-40 object-cover" />
            <div className="p-4">
              <div className="flex justify-between items-start mb-2">
                <h4 className="font-bold text-gray-900">{event.title}</h4>
                <span className="text-xs text-gray-500">{event.date}</span>
              </div>
              <p className="text-sm text-gray-600 mb-3">{event.description}</p>
              <button
                onClick={() => handleRegister(event.id)}
                className="w-full bg-emerald-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-emerald-700 transition text-sm"
              >
                Register Now
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default EventsFeed;
