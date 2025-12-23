import React, { useState } from 'react';
import client from '../api/client';

export default function AdminGrantRole() {
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('clubCoordinator');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);

  const allowed = ['clubCoordinator','club','events','eventManager','organizer','eventsOrganizer','admin','student','faculty','seating'];

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);
    try {
      const res = await client.post('/api/admin/grant-role', { email, role });
      if (res.data && res.data.success) {
        setMessage({ type: 'success', text: res.data.message });
      } else {
        setMessage({ type: 'error', text: res.data.message || 'Unexpected response' });
      }
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || err.message });
    }
    setLoading(false);
  };

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <h2 className="text-xl font-bold mb-4">Grant Role to User</h2>
      <form onSubmit={submit} className="space-y-4 bg-white p-4 rounded shadow">
        <div>
          <label className="block text-sm font-medium text-gray-700">User Email</label>
          <input value={email} onChange={e => setEmail(e.target.value)} className="mt-1 block w-full border p-2 rounded" placeholder="user@example.com" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Role</label>
          <select value={role} onChange={e => setRole(e.target.value)} className="mt-1 block w-full border p-2 rounded">
            {allowed.map(r => <option key={r} value={r}>{r}</option>)}
          </select>
        </div>
        <div className="flex items-center gap-3">
          <button disabled={loading} className="px-4 py-2 bg-blue-600 text-white rounded">{loading ? 'Granting...' : 'Grant Role'}</button>
          {message && (
            <div className={message.type === 'success' ? 'text-green-600' : 'text-red-600'}>{message.text}</div>
          )}
        </div>
      </form>
    </div>
  );
}
