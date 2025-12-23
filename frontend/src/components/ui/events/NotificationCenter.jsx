import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { io } from 'socket.io-client';

export default function NotificationCenter({ items = [], userId, eventId, isOpen: propOpen, onClose }) {
  const [open, setOpen] = useState(!!propOpen);
  const [list, setList] = useState(items || []);

  useEffect(() => { setList(items || []); }, [items]);

  // sync prop-controlled open state
  useEffect(() => {
    if (typeof propOpen === 'boolean') setOpen(propOpen);
  }, [propOpen]);

  useEffect(() => {
    let socket;
      try {
      socket = io(process.env.REACT_APP_SOCKET_URL || 'http://localhost:5000');
      socket.on('connect', () => {
        try { if (userId) socket.emit('join-room', `user:${userId}`); } catch (e) { try { if (userId) socket.emit('join', `user:${userId}`); } catch (e2) {} }
        try { if (eventId) socket.emit('join-room', `event:${eventId}`); } catch (e) { try { if (eventId) socket.emit('join', `event:${eventId}`); } catch (e2) {} }
      });

      const handler = (n) => setList(prev => [n, ...prev].slice(0, 100));
      socket.on('notification:new', handler);
      socket.on('notification', handler);
    } catch (e) { console.warn('NotificationCenter socket init failed', e); }

    return () => { try { if (socket) socket.disconnect(); } catch (e) {} };
  }, [userId, eventId]);

  return (
    <div className="relative">
      {/* If parent controls open state (propOpen provided), hide internal button */}
      {typeof propOpen !== 'boolean' && (
        <button onClick={() => setOpen(v => !v)} className="px-2 py-1 bg-white border rounded">Notifications</button>
      )}
      {open && (
        <motion.div initial={{ x: 200 }} animate={{ x: 0 }} className="absolute right-0 top-10 w-80 bg-white rounded shadow-lg p-3 z-50">
          <div className="flex items-center justify-between mb-2">
            <div className="text-sm font-semibold">Recent notifications</div>
            <button onClick={() => { if (onClose) onClose(); else setOpen(false); }} className="text-xs text-gray-500">Close</button>
          </div>
          {list.length === 0 ? <div className="text-xs text-slate-500">No notifications</div> : list.map((it,i)=>(<div key={i} className="py-2 text-sm border-b">{it.title || it.text || it.message || JSON.stringify(it)}</div>))}
        </motion.div>
      )}
    </div>
  );
}
