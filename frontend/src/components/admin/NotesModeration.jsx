import React, { useEffect, useState } from 'react';
import client from '../../api/client';

export default function NotesModeration() {
  const [loading, setLoading] = useState(true);
  const [notes, setNotes] = useState([]);

  useEffect(()=>{
    let mounted = true;
    client.get('/api/admin/notes').then(r=>{ if(mounted) setNotes(r.data || []) }).catch(()=>{}).finally(()=>{ if(mounted) setLoading(false)});
    return ()=> mounted = false;
  },[]);

  const approve = async (id) => { await client.post('/api/admin/notes/approve', { id }); setNotes(n=>n.filter(x=>x._id!==id)); };
  const del = async (id) => { await client.delete(`/api/admin/notes/${id}`); setNotes(n=>n.filter(x=>x._id!==id)); };

  return (
    <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-5">
      <h3 className="text-lg font-semibold text-gray-800">Notes & Content Moderation</h3>
      <div className="mt-3">
        {loading ? <div className="h-20 bg-gray-100 animate-pulse rounded"/> : (
          notes.length===0 ? <div className="text-sm text-gray-500">No uploads</div> : (
            notes.map(n=> (
              <div key={n._id} className="p-2 border border-gray-100 rounded mb-2 flex justify-between">
                <div className="text-sm text-gray-800">{n.title}</div>
                <div className="flex gap-2">
                  <button onClick={()=>approve(n._id)} className="px-2 py-1 bg-green-600 text-white rounded">Approve</button>
                  <button onClick={()=>del(n._id)} className="px-2 py-1 bg-red-600 text-white rounded">Delete</button>
                </div>
              </div>
            ))
          )
        )}
      </div>
    </div>
  );
}
