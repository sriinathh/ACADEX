import React, { useEffect, useState } from 'react';
import { getUpcomingEvents } from '../api/eventsApi';
import EventModal from '../components/events/EventModal';
import SafeImg from '../components/SafeImg';
import { motion } from 'framer-motion';

export default function StudentEvents({ initialEvents = [], onLoadDemo } ) {
  const [events, setEvents] = useState(Array.isArray(initialEvents) ? initialEvents : []);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const pageSize = 9;
  const [selected, setSelected] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await getUpcomingEvents();
      const data = res?.data || [];
      setEvents(Array.isArray(data) ? data : (data?.events || data?.data || []));
    } catch (err) {
      console.error('Failed to load events', err);
      setEvents([]);
    }
    setLoading(false);
  };

  useEffect(() => {
    // If parent provided initial events, use them immediately and avoid refetch
    if (initialEvents && Array.isArray(initialEvents) && initialEvents.length > 0) {
      setEvents(initialEvents);
      setLoading(false);
      return;
    }
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialEvents]);

  // Debug: log incoming events and changes
  useEffect(() => {
    try {
      console.debug('StudentEvents - initialEvents:', initialEvents?.length || 0, 'events:', events?.length || 0, 'loading:', loading);
    } catch (e) {}
  }, [initialEvents, events, loading]);

  const totalPages = Math.max(1, Math.ceil((events?.length||0) / pageSize));
  const pageSafe = Math.min(Math.max(1, page), totalPages);
  const paged = (events || []).slice((pageSafe-1)*pageSize, pageSafe*pageSize);

  return (
    <div className="min-h-screen bg-gray-50 py-10">
      <div className="max-w-7xl mx-auto px-4">
        <h1 className="text-3xl font-bold mb-4">Upcoming Events</h1>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[...Array(6)].map((_,i)=> (
              <div key={i} className="h-64 bg-white rounded-2xl shadow animate-pulse" />
            ))}
          </div>
        ) : (
          <>
            {events.length === 0 ? (
              <div className="py-20 text-center text-gray-500">
                <p className="text-xl mb-4">No upcoming events</p>
                <p className="text-sm">Check back later for new events.</p>
                {onLoadDemo && (
                  <div className="mt-4">
                    <button onClick={onLoadDemo} className="px-4 py-2 bg-blue-600 text-white rounded-lg">Load demo events</button>
                  </div>
                )}
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {paged.map(ev => {
                    const isValidSrc = (s) => {
                      if (!s) return false;
                      if (typeof s !== 'string') return false;
                      const t = s.trim();
                      if (!t) return false;
                      return /^(https?:\/\/|\/|data:)/i.test(t);
                    };

                    return (
                      <motion.div key={ev._id} whileHover={{ y: -6, scale: 1.02 }} className="bg-white rounded-2xl shadow p-4 cursor-pointer" onClick={() => setSelected(ev)}>
                        <div className="h-48 bg-gray-100 rounded overflow-hidden mb-3">
                          { (ev.banner || ev.posterURL) ? (
                            <SafeImg src={ev.banner || ev.posterURL} alt={ev.title} className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-gray-400">No Poster</div>
                          )}
                        </div>
                        <h3 className="text-lg font-semibold text-gray-900 mb-1">{ev.title}</h3>
                        <div className="text-sm text-gray-600 mb-2">{new Date(ev.date || ev.eventDate).toLocaleDateString()} • {ev.venue || 'TBA'}</div>
                        <p className="text-sm text-gray-700 line-clamp-3">{ev.description}</p>
                        <div className="mt-4 flex justify-between items-center">
                          <button onClick={(e)=>{ e.stopPropagation(); setSelected(ev); }} className="px-3 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded">View More</button>
                          <span className="text-xs text-gray-500">{ev.status}</span>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>

                {/* pagination */}
                <div className="mt-8 flex items-center justify-center gap-3">
                  <button disabled={pageSafe===1} onClick={() => setPage(p => Math.max(1, p-1))} className="px-3 py-2 bg-white border rounded">Prev</button>
                  <div className="px-3 py-2 bg-white border rounded">{pageSafe} / {totalPages}</div>
                  <button disabled={pageSafe===totalPages} onClick={() => setPage(p => Math.min(totalPages, p+1))} className="px-3 py-2 bg-white border rounded">Next</button>
                </div>
              </>
            )}
          </>
        )}
      </div>

      <EventModal event={selected} onClose={() => setSelected(null)} onRegister={()=>{}} />
    </div>
  );
}
