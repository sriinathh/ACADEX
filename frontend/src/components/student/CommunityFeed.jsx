import React, { useEffect, useState } from 'react';
import client from '../../api/client';

export default function CommunityFeed(){
  const [posts, setPosts] = useState(null);
  const [text, setText] = useState('');

  useEffect(() => {
    let mounted = true;
    client.get('/api/student/community/posts')
      .then(r => { if (mounted) setPosts(r.data); })
      .catch(() => { if (mounted) setPosts([{ id: 'p1', author: 'Alice', text: 'Any study group for DS?' }]); });
    return () => { mounted = false; };
  }, []);

  const submit = () => {
    if (!text.trim()) return;
    client.post('/api/student/community/posts', { text }).then(r=> setPosts(prev => [r.data, ...(prev||[])])).catch(()=> setPosts(prev => [{ id: Date.now().toString(), author: 'You', text }, ...(prev||[])]));
    setText('');
  };

  if (!posts) return <div className="bg-slate-900 rounded-xl p-4 h-36" />;

  return (
    <div className="bg-slate-900 rounded-xl p-4">
      <h3 className="text-lg font-semibold">Community</h3>
      <div className="mt-3">
        <div className="flex gap-2">
          <input value={text} onChange={e=>setText(e.target.value)} className="flex-1 px-3 py-2 bg-slate-800 rounded" placeholder="Share an update" />
          <button onClick={submit} className="px-3 py-2 bg-green-600 text-black rounded">Post</button>
        </div>
        <div className="mt-3 space-y-2">
          {posts.map(p => (
            <div key={p.id} className="p-3 bg-slate-800 rounded">
              <div className="text-sm font-medium">{p.author}</div>
              <div className="text-sm text-slate-300">{p.text}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
