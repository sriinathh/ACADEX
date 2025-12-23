import React, { useEffect, useState } from 'react';
import client from '../../api/client';

export default function SystemLogs() {
  const [loading, setLoading] = useState(true);
  const [logs, setLogs] = useState([]);

  useEffect(()=>{
    let mounted = true;
    client.get('/api/admin/logs').then(r=>{ if(mounted) setLogs(r.data || []) }).catch(()=>{}).finally(()=>{ if(mounted) setLoading(false)});
    return ()=> mounted = false;
  },[]);

  return (
    <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-5">
      <h3 className="text-lg font-semibold text-gray-800">System Logs</h3>
      <div className="mt-3">
        {loading ? <div className="h-20 bg-gray-100 animate-pulse rounded"/> : (
          logs.length===0 ? <div className="text-sm text-gray-500">No recent logs</div> : (
            logs.map(l=> <div key={l._id} className="text-sm text-gray-700 mb-2">{l.message}</div>)
          )
        )}
      </div>
    </div>
  );
}
