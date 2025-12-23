import React, { useEffect, useState } from 'react';
import client from '../../api/client';

function Skeleton(){ return <div className="h-20 bg-gray-100 rounded animate-pulse"/> }

export default function EventsPanel({ poll=false, pollInterval=5000 }){
  const [loading, setLoading] = useState(true);
  const [events, setEvents] = useState([]);
  const [error, setError] = useState(null);

  useEffect(()=>{
    let mounted = true;
    const fetch = ()=> client.get('/api/admin/events').then(res=>{ if(mounted){ const d = res?.data; const list = Array.isArray(d)?d:(d?.events||d?.data||(d? [d]:[])); setEvents(list);} setError(null); }).catch(err=>{ if(mounted) setError(err); }).finally(()=> mounted && setLoading(false));
    fetch();
    let id;
    if(poll) id = setInterval(fetch, pollInterval);
    return ()=>{ mounted=false; if(id) clearInterval(id); };
  },[poll,pollInterval]);

  const approve = async (id)=>{ try{ await client.post('/api/admin/events/approve',{id}); setEvents(e=>e.map(x=> x._id===id ? {...x,status:'approved'}:x)); }catch(e){console.error(e)} };
  const reject = async (id)=>{ try{ await client.post('/api/admin/events/reject',{id}); setEvents(e=>e.map(x=> x._id===id ? {...x,status:'rejected'}:x)); }catch(e){console.error(e)} };

  return (
    <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold">Events</h3>
      </div>
      {loading && <Skeleton />}
      {error && <div className="text-red-600">Failed to load events.</div>}
      <div className="space-y-3">
        {!loading && events.map(ev=> (
          <div key={ev._id} className="p-3 border border-gray-100 rounded">
            <div className="flex items-start justify-between">
              <div>
                <div className="font-medium text-gray-800">{ev.title}</div>
                <div className="text-xs text-gray-500">{ev.category} • {new Date(ev.date).toLocaleDateString()}</div>
              </div>
              <div className="flex gap-2">
                <button onClick={()=>approve(ev._id)} className="px-3 py-1 bg-emerald-600 text-white rounded">Approve</button>
                <button onClick={()=>reject(ev._id)} className="px-3 py-1 bg-yellow-50 text-yellow-700 rounded">Reject</button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
