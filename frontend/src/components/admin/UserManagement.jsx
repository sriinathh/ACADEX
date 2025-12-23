import React, { useEffect, useState } from 'react';
import client from '../../api/client';

export default function UserManagement() {
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState([]);

  useEffect(() => {
    let mounted = true;
    client.get('/api/admin/users').then(r=>{ if(mounted) setUsers(r.data?.data?.users || []) }).catch(()=>{}).finally(()=>{ if(mounted) setLoading(false)});
    return () => mounted = false;
  },[]);

  const handleDelete = async (id) => {
    if (!window.confirm('Delete user?')) return;
    await client.delete(`/api/admin/delete/${id}`);
    setUsers(u=>u.filter(x=>x._id !== id));
  };

  return (
    <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-5">
      <h3 className="text-lg font-semibold text-gray-800">User Management</h3>
      <div className="mt-3">
        {loading ? <div className="h-24 bg-gray-100 animate-pulse rounded"/> : (
          users.length === 0 ? <div className="text-sm text-gray-500">No users found</div> : (
            <div className="space-y-2">
              {users.map(u => (
                <div key={u._id} className="p-2 border border-gray-100 rounded flex items-center justify-between">
                  <div>
                    <div className="text-sm font-medium text-gray-800">{u.name}</div>
                    <div className="text-xs text-gray-500">{u.email} • {u.roles?.join(', ')}</div>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={()=>handleDelete(u._id)} className="text-sm text-red-600">Delete</button>
                  </div>
                </div>
              ))}
            </div>
          )
        )}
      </div>
    </div>
  );
}
