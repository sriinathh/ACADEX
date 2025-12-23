import React, { useEffect, useState } from 'react';
import client from '../../api/client';

export default function SeatingMonitoring() {
  const [loading, setLoading] = useState(true);
  const [rooms, setRooms] = useState([]);

  useEffect(()=>{
    let mounted = true;
    client.get('/api/admin/seating/all').then(r=>{ if(mounted) setRooms(r.data || []) }).catch(()=>{}).finally(()=>{ if(mounted) setLoading(false)});
    return ()=> mounted = false;
  },[]);

  return (
    <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-5">
      <h3 className="text-lg font-semibold text-gray-800">Seating Monitoring</h3>
      <div className="mt-3">
        {loading ? <div className="h-20 bg-gray-100 animate-pulse rounded" /> : (
          rooms.length===0 ? <div className="text-sm text-gray-500">No seating charts</div> : (
            rooms.map(r=> (
              <div key={r.id} className="p-2 border border-gray-100 rounded mb-2">
                <div className="text-sm text-gray-800">{r.name}</div>
                <div className="text-xs text-gray-500">Capacity: {r.capacity}</div>
              </div>
            ))
          )
        )}
      </div>
    </div>
  );
}
