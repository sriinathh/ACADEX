import React, { useEffect, useState } from 'react';
import client from '../../api/client';

export default function ExamsPanel({ poll=false, pollInterval=10000 }){
  const [loading, setLoading] = useState(true);
  const [exams, setExams] = useState([]);
  const [error, setError] = useState(null);

  useEffect(()=>{
    let mounted = true;
    const fetch = ()=> client.get('/api/admin/exams').then(res=>{ if(mounted) setExams(res.data || []); setError(null); }).catch(err=>{ if(mounted) setError(err); }).finally(()=> mounted && setLoading(false));
    fetch();
    let id;
    if(poll) id = setInterval(fetch, pollInterval);
    return ()=>{ mounted=false; if(id) clearInterval(id); };
  },[poll, pollInterval]);

  const updateExam = async (id, payload)=>{
    try{ await client.put('/api/admin/exams/update', { id, ...payload }); setExams(prev=>prev.map(e=> e._id===id ? {...e,...payload} : e)); }
    catch(e){ console.error(e); }
  };

  return (
    <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
      <h3 className="text-lg font-semibold mb-4">Exams</h3>
      {loading && <div className="space-y-2">{Array.from({length:3}).map((_,i)=>(<div key={i} className="h-16 bg-gray-100 rounded animate-pulse"/>))}</div>}
      {error && <div className="text-red-600">Failed to load exams.</div>}
      <div className="space-y-2">
        {!loading && exams.map(ex=> (
          <div key={ex._id} className="p-3 border border-gray-100 rounded flex items-center justify-between">
            <div>
              <div className="font-medium text-gray-800">{ex.title}</div>
              <div className="text-sm text-gray-500">{ex.subject} • {new Date(ex.date).toLocaleString()}</div>
            </div>
            <div className="flex gap-2">
              <button onClick={()=>updateExam(ex._id, { approved: true })} className="px-3 py-1 bg-emerald-600 text-white rounded">Approve</button>
              <button className="px-3 py-1 border rounded">Edit</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
