import React, { useEffect, useState } from 'react';
import client from '../../api/client';

export default function ExamMonitoring() {
  const [loading, setLoading] = useState(true);
  const [exams, setExams] = useState([]);

  useEffect(()=>{
    let mounted = true;
    client.get('/api/admin/exams').then(r=>{ if(mounted) setExams(r.data || []) }).catch(()=>{}).finally(()=>{ if(mounted) setLoading(false)});
    return ()=> mounted = false;
  },[]);

  return (
    <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-5">
      <h3 className="text-lg font-semibold text-gray-800">Exam Monitoring</h3>
      <div className="mt-3">
        {loading ? <div className="h-20 bg-gray-100 animate-pulse rounded" /> : (
          exams.length===0 ? <div className="text-sm text-gray-500">No exams scheduled</div> : (
            exams.map(e => (
              <div key={e._id} className="p-2 border border-gray-100 rounded mb-2">
                <div className="text-sm font-medium text-gray-800">{e.subject}</div>
                <div className="text-xs text-gray-500">{e.date} • {e.time}</div>
              </div>
            ))
          )
        )}
      </div>
    </div>
  );
}
