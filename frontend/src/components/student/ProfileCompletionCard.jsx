import React, { useEffect, useState } from 'react';
import client from '../../api/client';
import { useNavigate } from 'react-router-dom';

export default function ProfileCompletionCard(){
  const [profile, setProfile] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    let mounted = true;
    client.get('/api/student/profile')
      .then((r) => { if (mounted) setProfile(r.data); })
      .catch(() => { if (mounted) setProfile({ name: 'Dev Tester', rollno: '1234', dob: '2003-01-01', email: 'test@example.com', class: '2025', department: 'CSE', profilePic: null, contact: null, documents: [] }); })
      .finally(() => {});
    return () => { mounted = false; };
  }, []);

  if (!profile) return <div className="bg-white dark:bg-slate-900 rounded-xl p-4 h-28" />;

  const fields = ['name','rollno','dob','email','class','department','profilePic','contact'];
  const filled = fields.filter(f => profile[f]);
  const pct = Math.round((filled.length / fields.length) * 100);

  return (
    <div className="bg-white dark:bg-slate-900 rounded-xl p-4 text-slate-900 dark:text-slate-100">
      <h3 className="text-lg font-semibold">Profile Completion</h3>
      <div className="mt-3">
        <div className="w-full bg-slate-800 rounded h-3 overflow-hidden">
          <div className="h-3 bg-green-500" style={{ width: `${pct}%` }} />
        </div>
        <div className="mt-2 flex justify-between text-sm">
          <div>{pct}% complete</div>
          <button onClick={() => navigate('/profile')} className="px-3 py-1 rounded bg-green-600 text-black">Edit Profile</button>
        </div>
      </div>
    </div>
  );
}
