import React, { useEffect, useState } from 'react';
import useEvent from '../../../hooks/useEvent';
import { io } from 'socket.io-client';

export default function EventTeamChat({ eventId }) {
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const { event, socket } = useEvent(eventId);

  useEffect(() => {
    let fallbackSocket;
    const room = `chat:${eventId}`;
    const attach = (s) => {
      try { s.emit('join', room); } catch (e) { try { s.emit('join-room', room); } catch (e2) {} }
      s.on(room, (m) => setMessages(prev => [...prev, m]));
    };

    if (socket) attach(socket);
    else {
      fallbackSocket = io(process.env.REACT_APP_SOCKET_URL || 'http://localhost:5000');
      fallbackSocket.on('connect', () => attach(fallbackSocket));
    }

    return () => {
      try { if (socket) socket.off(`chat:${eventId}`); } catch (e) {}
      try { if (fallbackSocket) fallbackSocket.disconnect(); } catch (e) {}
    };
  }, [eventId, socket]);

  const send = () => {
    if (!text) return;
    const msg = { text, at: new Date().toISOString() };
    const room = `chat:${eventId}`;
    const s = socket || (window.__socket__ = window.__socket__ || io(process.env.REACT_APP_SOCKET_URL || 'http://localhost:5000'));
    try {
      s.emit('chat-message', { room, message: msg });
    } catch (e) {
      try { s.emit('message', { room, message: msg }); } catch (e2) {}
    }
    setMessages(prev => [...prev, msg]);
    setText('');
  };

  return (
    <div className="p-3 bg-white/60 backdrop-blur rounded-lg border flex flex-col gap-2">
      <div className="text-sm font-semibold">Team Chat</div>
      <div className="h-40 overflow-auto bg-white/30 p-2 rounded">
        {messages.map((m,i)=>(<div key={i} className="text-sm">{m.text}</div>))}
      </div>
      <div className="flex gap-2">
        <input value={text} onChange={(e)=>setText(e.target.value)} className="flex-1 input-box" />
        <button onClick={send} className="px-3 py-1 bg-blue-600 text-white rounded">Send</button>
      </div>
    </div>
  );
}
