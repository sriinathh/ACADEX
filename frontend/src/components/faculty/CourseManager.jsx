import React, { useEffect, useState } from 'react';
import client from '../../api/client';

export default function CourseManager({ onUpdate = () => {} }){
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');

  useEffect(()=>{
    let m=true; setLoading(true);
    client.get('/api/faculty/courses').then(r=>{ if(m) setCourses(r.data||[]) }).catch(()=>{}).finally(()=>m&&setLoading(false));
    return ()=>{m=false}
  },[])

  const createCourse = async ()=>{
    try{
      const res = await client.post('/api/faculty/courses',{ title, description: desc });
        setCourses((c)=>[res.data, ...c]); setTitle(''); setDesc('');
        try { onUpdate(); } catch(e){}
    }catch(e){ console.error(e) }
  }

  return (
    <div>
      <h3 className="text-lg font-semibold mb-2">Course Manager</h3>
      <div className="mb-4 flex gap-2">
        <input value={title} onChange={(e)=>setTitle(e.target.value)} placeholder="Course title" className="flex-1 p-2 border rounded" />
        <button onClick={createCourse} className="px-3 py-2 bg-green-600 text-black rounded">Create</button>
      </div>
      <textarea value={desc} onChange={(e)=>setDesc(e.target.value)} placeholder="Short description" className="w-full p-2 border rounded mb-3" />

      <div>
        {loading ? <div className="animate-pulse">Loading courses...</div> : (
          <div className="grid gap-3">
            {courses.map((c)=> (
              <div key={c._id||c.id} className="p-3 bg-white/90 dark:bg-slate-900/90 border rounded"> 
                <div className="flex justify-between items-center">
                  <div>
                    <div className="font-semibold">{c.title||c.name}</div>
                    <div className="text-xs text-slate-500">{(c.enrolled||[]).length} students</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
