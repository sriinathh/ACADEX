import React, { useEffect, useState } from 'react';
import client from '../../api/client';

export default function AIPerformanceCard() {
  const [data, setData] = useState(null);
  useEffect(() => {
    let mounted = true;
    client.get('/api/student/analytics/performance')
      .then((r) => { if (mounted) setData(r.data); })
      .catch(() => {
        if (mounted) setData({ predictedScore: 13.8, riskLevel: 'Medium', suggestions: ['Increase study time by +2 hrs/week', 'Reduce absences', 'Review Units 3 & 4'] });
      });
    return () => { mounted = false; };
  }, []);

  if (!data) return <div className="bg-white dark:bg-slate-900 rounded-xl p-4 h-40" />;

  const percent = Math.min(100, Math.round((data.predictedScore / 20) * 100));

  const riskColor = data.riskLevel === 'High' ? 'bg-red-600' : data.riskLevel === 'Medium' ? 'bg-yellow-500' : 'bg-green-600';

  return (
    <div className="bg-white dark:bg-slate-900 rounded-xl p-4 text-slate-900 dark:text-slate-100 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold">AI Performance Insights</h3>
          <p className="text-sm text-slate-300">Predicted final score</p>
        </div>
        <div className="text-right">
          <div className="text-2xl font-bold">{data.predictedScore} / 20</div>
          <div className={`inline-block px-3 py-1 rounded-full text-xs mt-1 ${riskColor} text-black`}>{data.riskLevel}</div>
        </div>
      </div>

      <div className="mt-4">
        <div className="w-full bg-slate-800 rounded h-3 overflow-hidden">
          <div className="h-3 bg-green-500" style={{ width: `${percent}%` }} />
        </div>
        <ul className="mt-3 list-disc list-inside text-sm text-slate-300">
          {data.suggestions.map((s, i) => <li key={i}>{s}</li>)}
        </ul>
      </div>
    </div>
  );
}
