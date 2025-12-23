import React, { useState, useEffect } from 'react';
import client from '../../api/client';

export default function AIMonitoringPanel() {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);

  useEffect(()=>{
    let mounted = true;
    client.get('/api/admin/ai/performance-summary').then(r=>{ if(mounted) setData(r.data) }).catch(()=>{}).finally(()=>{ if(mounted) setLoading(false)});
    return ()=> mounted = false;
  },[]);

  return (
    <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-5">
      <h3 className="text-lg font-semibold text-gray-800">AI Performance Summary</h3>
      <div className="mt-3">
        {loading ? <div className="h-20 bg-gray-100 animate-pulse rounded"/> : (
          <div>
            <div className="text-sm text-gray-700">Avg Score: {data?.avgScore ?? '-'}</div>
            <div className="text-sm text-gray-700">Risk distribution: {JSON.stringify(data?.riskDistribution || {})}</div>
          </div>
        )}
      </div>
    </div>
  );
}
