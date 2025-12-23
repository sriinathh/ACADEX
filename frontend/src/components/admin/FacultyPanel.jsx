import React, { useEffect, useState } from 'react';
import client from '../../api/client';

function Skeleton(){
  return <div className="h-16 bg-gray-100 rounded animate-pulse" />;
}

export default function FacultyPanel({ poll=false, pollInterval=10000 }){
  const [loading, setLoading] = useState(true);
  const [faculty, setFaculty] = useState([]);
  const [error, setError] = useState(null);

  useEffect(()=>{
    let mounted = true;
    const fetch = ()=> client.get('/api/admin/faculty').then(res=>{ if(mounted) setFaculty(res.data || []); setError(null); }).catch(err=>{ if(mounted) setError(err); }).finally(()=> mounted && setLoading(false));
    fetch();
    let id;
    if(poll) id = setInterval(fetch, pollInterval);
    return ()=>{ mounted=false; if(id) clearInterval(id); };
  },[poll, pollInterval]);

  const update = async (id, payload)=>{
    try{ await client.put(`/api/admin/faculty/${id}`, payload); setFaculty(prev=>prev.map(f=> f._id===id ? {...f,...payload} : f)); }
    catch(e){ console.error(e); }
  };

  return (
    <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold">Faculty Management</h3>
      </div>
      {loading && <Skeleton />}
      {error && <div className="text-red-600">Failed to load faculty.</div>}
      {!loading && faculty.length===0 && <div className="text-sm text-gray-500">No faculty found.</div>}
      <div className="space-y-2">
        {!loading && faculty.map(f=> (
          <div key={f._id} className="p-3 border border-gray-100 rounded flex items-center justify-between">
            <div>
              <div className="font-medium text-gray-800">{f.name || f.email}</div>
              <div className="text-sm text-gray-500">Roles: {f.roles?.join(', ')}</div>
            </div>
            <div className="flex gap-2">
              <button onClick={()=>update(f._id, { suspended: !f.suspended })} className="px-3 py-1 border rounded">{f.suspended ? 'Activate' : 'Suspend'}</button>
              <button onClick={()=>{/* open detail */}} className="px-3 py-1 border rounded">Details</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
