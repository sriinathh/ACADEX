import React, { useEffect, useState } from 'react';
import client from '../../api/client';

export default function MindMapViewer() {
  const [map, setMap] = useState(null);

  useEffect(() => {
    let mounted = true;
    client.get('/api/student/mindmap?courseId=default')
      .then((r) => { if (mounted) setMap(r.data); })
      .catch(() => {
        if (mounted) setMap({ nodes: [{ id: '1', label: 'Unit 1', resources: [] }, { id: '2', label: 'Unit 2', resources: [] }], links: [{ from: '1', to: '2' }] });
      });
    return () => { mounted = false; };
  }, []);

  if (!map) return <div className="bg-white dark:bg-slate-900 rounded-xl p-4 h-48" />;

  return (
    <div id="mindmap" className="bg-white dark:bg-slate-900 rounded-xl p-4 text-slate-900 dark:text-slate-100">
      <h3 className="text-lg font-semibold">Syllabus Mind Map</h3>
      <div className="mt-3 flex gap-3 flex-wrap">
        {map.nodes.map((n) => (
          <div key={n.id} className="p-3 bg-slate-800 rounded shadow-sm">
            <div className="font-medium">{n.label}</div>
            {n.resources?.length > 0 && <div className="text-sm text-slate-300 mt-1">{n.resources.length} resources</div>}
          </div>
        ))}
      </div>
    </div>
  );
}
