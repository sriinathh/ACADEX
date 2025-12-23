import React from 'react';
import { motion } from 'framer-motion';
import SafeImg from '../SafeImg';

export default function EventModal({ event, onClose, onRegister }) {
  if (!event) return null;

  const isValidSrc = (s) => {
    if (!s) return false;
    if (typeof s !== 'string') return false;
    const trimmed = s.trim();
    if (!trimmed) return false;
    // allow absolute URLs, protocol-relative, data URIs, or site-root paths
    return /^(https?:\/\/|\/|data:)/i.test(trimmed);
  };

  const safeDate = (() => {
    try { return new Date(event.date).toLocaleString(); } catch (e) { return 'TBA'; }
  })();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="bg-white rounded-2xl p-6 max-w-2xl w-full">
        <div className="flex justify-between items-start">
          <h2 className="text-xl font-semibold">{event.title}</h2>
          <button onClick={onClose} className="text-gray-500">✕</button>
        </div>
        <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-1">
            {event.posterURL ? <SafeImg src={event.posterURL} alt={event.title} className="w-full rounded-lg" /> : <div className="h-48 bg-gray-100 rounded-lg flex items-center justify-center text-gray-400">No Poster</div>}
          </div>
          <div className="md:col-span-2">
            <p className="text-sm text-gray-700 whitespace-pre-line">{event.description}</p>
            <div className="mt-4 text-sm text-gray-600">
              <div><strong>Date:</strong> {safeDate}</div>
              <div><strong>Venue:</strong> {event.venue}</div>
              <div><strong>Category:</strong> {event.category}</div>
            </div>

            <div className="mt-4 flex gap-2">
              <button onClick={() => onRegister(event)} className="px-4 py-2 bg-green-600 text-white rounded">Register</button>
              {isValidSrc(event.documentURL) && (
                <a href={event.documentURL} target="_blank" rel="noreferrer" className="px-4 py-2 bg-gray-100 rounded">Download PDF</a>
              )}
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
