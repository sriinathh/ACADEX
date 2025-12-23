import React, { useEffect, useState } from 'react';
import client from '../../api/client';

export default function LogsPanel({ poll=false, pollInterval=5000 }){
  const [loading, setLoading] = useState(true);
  const [logs, setLogs] = useState([]);
  const [error, setError] = useState(null);

  useEffect(()=>{
    let mounted = true;
    const fetch = ()=> client.get('/api/admin/logs').then(res=>{ if(mounted) setLogs(res.data || []); setError(null); }).catch(err=>{ if(mounted) setError(err); }).finally(()=> mounted && setLoading(false));
    fetch();
    let id;
    if(poll) id = setInterval(fetch, pollInterval);
    return ()=>{ mounted=false; if(id) clearInterval(id); };
  },[poll, pollInterval]);

  return (
    <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
      <h3 className="text-lg font-semibold mb-4">System Logs</h3>
      {loading && <div className="space-y-2">{Array.from({length:5}).map((_,i)=>(<div key={i} className="h-8 bg-gray-100 rounded animate-pulse"/>))}</div>}
      {error && <div className="text-red-600">Failed to load logs.</div>}
      <div className="space-y-1">
        {!loading && logs.map(l=> (
          <div key={l._id || Math.random()} className="text-sm p-2 bg-gray-50 rounded border">{new Date(l.ts || l.createdAt).toLocaleString()} — <span className="font-medium">{l.action}</span> — {l.by}</div>
        ))}
      </div>
    </div>
  );
}
