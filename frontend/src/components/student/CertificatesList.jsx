import React, { useEffect, useState } from 'react';
import client from '../../api/client';

export default function CertificatesList(){
  const [list, setList] = useState(null);

  useEffect(() => {
    let mounted = true;
    client.get('/api/student/certificates')
      .then(r => { if (mounted) setList(r.data); })
      .catch(() => { if (mounted) setList([{ courseName: 'Data Structures', issueDate: '2025-05-01', pdfUrl: null }]); })
      .finally(() => {});
    return () => { mounted = false; };
  }, []);

  if (!list) return <div className="bg-slate-900 rounded-xl p-4 h-36" />;

  return (
    <div className="bg-slate-900 rounded-xl p-4">
      <h3 className="text-lg font-semibold">Certificates</h3>
      <div className="mt-3 space-y-2">
        {list.map((c,i) => (
          <div key={i} className="p-2 bg-slate-800 rounded flex justify-between items-center">
            <div>
              <div className="font-medium">{c.courseName}</div>
              <div className="text-sm text-slate-400">Issued: {c.issueDate}</div>
            </div>
            <a className="px-3 py-1 bg-green-600 text-black rounded" href={c.pdfUrl || '#'} onClick={(e)=>{ if(!c.pdfUrl) e.preventDefault(); }}>Download</a>
          </div>
        ))}
      </div>
    </div>
  );
}
