import React, { useEffect, useState } from 'react';
import client from '../../api/client';
import { useToast } from '../../context/ToastContext';

export default function CertificateIssuer(){
  const [courses, setCourses] = useState([]);
  const [students, setStudents] = useState([]);
  const [courseId, setCourseId] = useState('');
  const [studentId, setStudentId] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(()=>{
    let m=true; setLoading(true);
    client.get('/api/faculty/courses').then(r=>{ if(m) { const cs = r.data||[]; setCourses(cs); const allStudents = cs.reduce((acc,c)=>{ (c.students||[]).forEach(s=>{ if(!acc.find(x=>String(x._id||x.id)===String(s._id||s))) acc.push(s); }); return acc; },[]); setStudents(allStudents); } }).catch(()=>{}).finally(()=>m&&setLoading(false));
    return ()=>{m=false}
  },[])

  const toast = useToast();

  const issue = async ()=>{
    try{
      await client.post('/api/faculty/certificates/issue',{ courseId, studentId });
      toast.success('Certificate issued');
    }catch(e){ console.error(e); toast.error('Issue failed') }
  }

  return (
    <div>
      <h3 className="text-lg font-semibold mb-2">Issue Certificate</h3>
      <div className="space-y-2">
        <select className="w-full p-2 border rounded" value={courseId} onChange={(e)=>setCourseId(e.target.value)}>
          <option value="">Select course</option>
          {courses.map(c=><option key={c._id||c.id} value={c._id||c.id}>{c.title||c.name}</option>)}
        </select>

        <select className="w-full p-2 border rounded" value={studentId} onChange={(e)=>setStudentId(e.target.value)}>
          <option value="">Select student</option>
          {students.map(s=><option key={s._id||s.id} value={s._id||s.id}>{s.name}</option>)}
        </select>

        <button onClick={issue} className="px-3 py-2 bg-green-600 text-black rounded">Issue</button>
      </div>
    </div>
  )
}
