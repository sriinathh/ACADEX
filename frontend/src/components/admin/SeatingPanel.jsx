import React, { useEffect, useState } from 'react';
import client from '../../api/client';

export default function SeatingPanel({ poll=false, pollInterval=10000 }){
  const [loading, setLoading] = useState(true);
  const [seatings, setSeatings] = useState([]);
  const [error, setError] = useState(null);

  useEffect(()=>{
    let mounted = true;
    const fetch = ()=> client.get('/api/admin/seating').then(res=>{ if(mounted) setSeatings(res.data || []); setError(null); }).catch(err=>{ if(mounted) setError(err); }).finally(()=> mounted && setLoading(false));
    fetch();
    let id;
    if(poll) id = setInterval(fetch, pollInterval);
    return ()=>{ mounted=false; if(id) clearInterval(id); };
  },[poll, pollInterval]);

  const approve = async (id)=>{ try{ await client.post('/api/admin/seating/approve',{id}); setSeatings(s=>s.filter(x=>x._id!==id)); }catch(e){console.error(e)} };

  return (
    <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
      <h3 className="text-lg font-semibold mb-4">Seating Manager</h3>
      {loading && <div className="h-24 bg-gray-100 rounded animate-pulse" />}
      {error && <div className="text-red-600">Failed to load seating plans.</div>}
      <div className="space-y-2">
        {!loading && seatings.map(s=> (
          <div key={s._id} className="p-3 border border-gray-100 rounded flex justify-between">
            <div>
              <div className="font-medium">{s.title || 'Seating Plan'}</div>
              <div className="text-sm text-gray-500">Submitted by: {s.submittedBy}</div>
            </div>
            <div className="flex gap-2">
              <button onClick={()=>approve(s._id)} className="px-3 py-1 bg-emerald-600 text-white rounded">Approve</button>
              <button className="px-3 py-1 border rounded">View</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
