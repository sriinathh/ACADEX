import React, { useEffect, useState, useRef } from 'react';
import client from '../../api/client';

export default function ChatPanel(){
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const roomId = 'student-general';
  const pollRef = useRef(null);

  useEffect(() => {
    let mounted = true;
    const fetch = () => client.get(`/api/student/chat/${roomId}/messages`).then(r => { if (mounted) setMessages(r.data); }).catch(()=>{});
    fetch();
    pollRef.current = setInterval(fetch, 3000);
    return () => { mounted = false; clearInterval(pollRef.current); };
  }, []);

  const send = () => {
    if (!text.trim()) return;
    const payload = { text };
    client.post(`/api/student/chat/${roomId}/messages`, payload).then(r=> setMessages(prev => [...prev, r.data])).catch(()=> setMessages(prev=> [...prev, { id: Date.now(), author: 'You', text }]));
    setText('');
  };

  return (
    <div className="fixed right-6 bottom-6 w-96 bg-slate-900 rounded-xl shadow-lg p-3">
      <h4 className="font-medium">Chat</h4>
      <div className="mt-2 max-h-48 overflow-auto space-y-2">
        {messages.map(m => (
          <div key={m.id} className="p-2 bg-slate-800 rounded">{m.author ? `${m.author}: ` : ''}{m.text}</div>
        ))}
      </div>
      <div className="mt-2 flex gap-2">
        <input value={text} onChange={e=>setText(e.target.value)} className="flex-1 px-2 py-1 bg-slate-800 rounded" placeholder="Type a message" />
        <button onClick={send} className="px-3 py-1 bg-green-600 text-black rounded">Send</button>
      </div>
    </div>
  );
}
