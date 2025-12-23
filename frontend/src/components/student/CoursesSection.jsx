import React, { useEffect, useState } from 'react';
import client from '../../api/client';

export default function CoursesSection(){
  const [courses, setCourses] = useState(null);

  useEffect(() => {
    let mounted = true;
    client.get('/api/student/courses')
      .then(r => { if (mounted) setCourses(r.data); })
      .catch(() => { if (mounted) setCourses([{ id: 'c1', name: 'Data Structures', progress: 60 }, { id: 'c2', name: 'Algorithms', progress: 25 }]); })
      .finally(() => {});
    return () => { mounted = false; };
  }, []);

  if (!courses) return <div className="bg-slate-900 rounded-xl p-4 h-40" />;

  return (
    <div id="courses" className="bg-slate-900 rounded-xl p-4">
      <h3 className="text-lg font-semibold">Courses & Quizzes</h3>
      <div className="mt-3 grid gap-3">
        {courses.map(c => (
          <div key={c.id} className="p-3 bg-slate-800 rounded flex items-center justify-between">
            <div>
              <div className="font-medium">{c.name}</div>
              <div className="text-sm text-slate-400">Progress: {c.progress}%</div>
            </div>
            <div className="flex items-center gap-2">
              <button className="px-3 py-1 rounded bg-green-600 text-black">Open</button>
              <button className="px-3 py-1 rounded bg-slate-700">Take Quiz</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
