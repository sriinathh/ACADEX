import React, { useEffect, useState } from 'react';
import client from '../../api/client';

export default function NotificationsBell() {
  const [count, setCount] = useState(0);
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);

  useEffect(() => {
    let mounted = true;
    const fetch = () => {
      client.get('/api/student/notifications')
        .then((r) => { if (mounted) { setItems(r.data || []); setCount((r.data || []).length); } })
        .catch(() => { if (mounted) { setItems([{ msg: 'Hall ticket released for DS Mid Sem' }, { msg: 'Event approved: Hackathon 2025' }]); setCount(2); } });
    };
    fetch();
    const id = setInterval(fetch, 45000);
    return () => { mounted = false; clearInterval(id); };
  }, []);

  return (
    <div className="relative">
      <button onClick={() => setOpen((o) => !o)} className="px-3 py-2 rounded bg-white dark:bg-slate-800 hover:brightness-95 text-sm">
        Notifications
        {count > 0 && <span className="ml-2 text-xs bg-red-500 text-white px-2 py-0.5 rounded-full">{count}</span>}
      </button>
      {open && (
        <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-slate-900 rounded shadow-lg p-3 z-50 text-slate-900 dark:text-slate-100">
          <h4 className="font-medium mb-2">Notifications</h4>
          <div className="space-y-2 max-h-60 overflow-auto">
            {items.map((it, i) => (<div key={i} className="p-2 bg-slate-100 dark:bg-slate-800 rounded">{it.msg || it.title}</div>))}
          </div>
        </div>
      )}
    </div>
  );
}
