import React, { useEffect, useState } from 'react';
import client from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function AdminProfile(){
  const { user, logout, saveAuth } = useAuth();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(()=>{
    let mounted = true;
    client.get('/api/admin/profile').then(res=>{ if(mounted) setProfile(res.data); }).catch(err=>setError(err)).finally(()=> mounted && setLoading(false));
    return ()=> mounted=false;
  },[]);

  const save = async ()=>{
    setSaving(true);
    try{
      const res = await client.put('/api/admin/profile/update', profile);
      setProfile(res.data);
      // update auth context user
      saveAuth(res.data, localStorage.getItem('token'));
    }catch(e){ setError(e); }
    setSaving(false);
  };

  if(loading) return <div className="p-6">Loading profile...</div>;

  return (
    <div className="max-w-3xl mx-auto p-6">
      <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold">Admin Profile</h2>
        </div>

        {error && <div className="text-red-600 mb-3">Failed to load or save profile.</div>}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="text-sm text-gray-600">Name</label>
            <input className="w-full border px-3 py-2 rounded mt-1" value={profile?.name||''} onChange={e=>setProfile({...profile, name: e.target.value})} />
          </div>
          <div>
            <label className="text-sm text-gray-600">Email</label>
            <input className="w-full border px-3 py-2 rounded mt-1" value={profile?.email||''} onChange={e=>setProfile({...profile, email: e.target.value})} />
          </div>
        </div>

        <div className="mt-4 flex justify-end gap-2">
          <button onClick={()=>logout()} className="px-4 py-2 border rounded">Logout</button>
          <button onClick={save} disabled={saving} className="px-4 py-2 bg-cyan-600 text-white rounded">{saving ? 'Saving...' : 'Save changes'}</button>
        </div>
      </div>
    </div>
  );
}
