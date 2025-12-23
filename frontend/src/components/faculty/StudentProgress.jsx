import React, { useEffect, useState } from 'react';
import client from '../../api/client';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip } from 'recharts';

export default function StudentProgress(){
  const [data, setData] = useState([]);
  const [overview, setOverview] = useState(null);

  useEffect(()=>{
    let m=true;
    client.get('/api/faculty/students/performance').then(r=>{ if(m) setData(r.data||[]) }).catch(()=>{});
    client.get('/api/faculty/analytics/overview').then(r=>{ if(m) setOverview(r.data) }).catch(()=>{});
    return ()=>{ m=false }
  },[])

  return (
    <div>
      <h3 className="text-lg font-semibold mb-2">Performance Insights</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-3 bg-white/90 dark:bg-slate-900/90 border rounded">
          <div className="text-sm text-slate-500">Course Completion</div>
          <div className="mt-2 h-40">
            {data.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data}>
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Line type="monotone" dataKey="score" stroke="#10B981" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            ) : <div className="text-sm text-slate-400">No data</div>}
          </div>
        </div>

        <div className="p-3 bg-white/90 dark:bg-slate-900/90 border rounded">
          <div className="text-sm text-slate-500">Overview</div>
          <div className="mt-3">
            <div className="text-2xl font-semibold">{overview?.completionRate ? `${overview.completionRate}%` : '—'}</div>
            <div className="text-sm text-slate-500">Overall completion rate</div>
          </div>
        </div>
      </div>
    </div>
  )
}
