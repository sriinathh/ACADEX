import React, { useEffect, useState } from 'react';
import client from '../../api/client';
import { useToast } from '../../context/ToastContext';

export default function DoubtSection(){
  const [doubts, setDoubts] = useState([]);
  const [reply, setReply] = useState('');
  const toast = useToast();

  useEffect(()=>{ let m=true; client.get('/api/faculty/doubts').then(r=>{ if(m) setDoubts(r.data||[]) }).catch(()=>{}); return ()=>{m=false} },[])

  const sendReply = async (id)=>{
    try{
      await client.post('/api/faculty/doubts/reply',{ id, reply });
      setReply('');
      toast.success('Replied');
    }catch(e){
      console.error(e);
      toast.error('Reply failed');
    }
  }

  return (
    <div>
      <h3 className="text-lg font-semibold mb-2">Doubt Forum</h3>
      <div className="space-y-3">
        {doubts.length===0 && <div className="text-sm text-slate-400">No doubts</div>}
        {doubts.map(d=> (
          <div key={d._id||d.id} className="p-3 bg-white/90 dark:bg-slate-900/90 border rounded">
            <div className="text-sm font-medium">{d.studentName}</div>
            <div className="text-sm text-slate-600 mt-1">{d.question}</div>
            <div className="mt-2 flex gap-2">
              <input value={reply} onChange={(e)=>setReply(e.target.value)} placeholder="Write reply" className="flex-1 p-2 border rounded" />
              <button onClick={()=>sendReply(d._id||d.id)} className="px-3 py-2 bg-green-600 text-black rounded">Reply</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
