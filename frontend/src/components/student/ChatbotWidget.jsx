import React, { useEffect, useState } from 'react';
import client from '../../api/client';

export default function ChatbotWidget(){
  const [open, setOpen] = useState(false);
  const [history, setHistory] = useState([]);
  const [text, setText] = useState('');
  useEffect(()=>{
    const handler = () => setOpen(true);
    window.addEventListener('openChatbot', handler);
    return () => window.removeEventListener('openChatbot', handler);
  },[]);

  const send = async () => {
    if(!text.trim()) return;
    const payload = { message: text, history };
    setHistory(h => [...h, { from: 'user', text }]);
    setText('');
    try {
      const r = await client.post('/api/chatbot/mistral', payload);
      setHistory(h => [...h, { from: 'bot', text: r.data?.reply || 'Sorry, no response' }]);
    } catch (e) {
      setHistory(h => [...h, { from: 'bot', text: 'Service unavailable' }]);
    }
  };

  return (
    <div className="fixed right-6 bottom-24">
      <button onClick={()=>setOpen(o=>!o)} className="p-3 rounded-full bg-green-600 text-black">🤖</button>
      {open && (
        <div className="mt-2 w-80 bg-slate-900 rounded-xl p-3 shadow-lg">
          <div className="max-h-56 overflow-auto space-y-2">
            {history.map((m,i)=>(<div key={i} className={`p-2 rounded ${m.from==='user'?'bg-slate-800 text-right':'bg-slate-700'}`}>{m.text}</div>))}
          </div>
          <div className="mt-2 flex gap-2">
            <input value={text} onChange={e=>setText(e.target.value)} className="flex-1 px-2 py-1 bg-slate-800 rounded" placeholder="Ask something" />
            <button onClick={send} className="px-3 py-1 bg-green-600 text-black rounded">Send</button>
          </div>
        </div>
      )}
    </div>
  );
}
