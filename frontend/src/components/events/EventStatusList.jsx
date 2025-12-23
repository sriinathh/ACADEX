import React, { useEffect, useState } from 'react';
import client from '../../api/client';
import { useToast } from '../../context/ToastContext';
import SafeImg from '../../components/SafeImg';
import { useAuth } from '../../context/AuthContext';

export default function EventStatusList({ onViewRegistrations, refreshKey, searchTerm = '', sortBy = 'newest', pageSize = 6, onApproved }) {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);

  const toast = useToast();
  const { user } = useAuth() || {};
  const roles = Array.isArray(user?.roles) ? user.roles : (user?.role ? [user.role] : []);
  const approverRoles = ['admin','eventManager','events','organizer','eventsOrganizer','clubCoordinator','club'];
  const canApprove = roles.some(r => approverRoles.includes(r));
  const fetchEvents = async () => {
    setLoading(true);
    try {
      const res = await client.get('/api/events/my-events');
      const d = res?.data;
      const list = Array.isArray(d) ? d : (d?.events || d?.data || (d ? [d] : []));
      setEvents(list);
    } catch (err) {
      console.error(err);
      toast.error('Unable to load your events');
    }
    setLoading(false);
  };

  useEffect(() => { fetchEvents(); setPage(1); }, [refreshKey]);

  // client-side filtering and sorting
  const filtered = events.filter(ev => {
    const q = (searchTerm || '').toLowerCase().trim();
    if (!q) return true;
    return (ev.title || '').toLowerCase().includes(q) || (ev.description || '').toLowerCase().includes(q) || (ev.category || '').toLowerCase().includes(q);
  }).slice();

  if (sortBy === 'newest') filtered.sort((a,b)=> new Date(b.createdAt) - new Date(a.createdAt));
  else if (sortBy === 'oldest') filtered.sort((a,b)=> new Date(a.createdAt) - new Date(b.createdAt));
  else if (sortBy === 'most-registered') filtered.sort((a,b)=> (b.registrations?.length||0) - (a.registrations?.length||0));

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const pageSafe = Math.min(Math.max(1, page), totalPages);
  const paged = filtered.slice((pageSafe - 1) * pageSize, pageSafe * pageSize);

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this event?')) return;
    try {
      await client.delete(`/api/events/${id}`);
      setEvents((s) => s.filter((e) => e._id !== id));
      toast.success('Deleted');
    } catch (err) { console.error(err); toast.error('Delete failed'); }
  };

  const handleApprove = async (id) => {
    if (!window.confirm('Approve this event?')) return;
    try {
      // optimistic UI update
      setEvents(s => s.map(e => e._id === id ? { ...e, status: 'Approved' } : e));
      await client.patch(`/api/events/${id}/approve`);
      toast.success('Approved');
      fetchEvents();
      if (typeof onApproved === 'function') onApproved(id, 'Approved');
    } catch (err) { console.error(err); toast.error('Approve failed'); fetchEvents(); }
  };

  const handleReject = async (id) => {
    const reason = window.prompt('Optional rejection reason (leave blank to reject):');
    if (!window.confirm('Reject this event?')) return;
    try {
      setEvents(s => s.map(e => e._id === id ? { ...e, status: 'Rejected' } : e));
      await client.patch(`/api/events/${id}/reject`, { reason });
      toast.success('Rejected');
      fetchEvents();
      if (typeof onApproved === 'function') onApproved(id, 'Rejected');
    } catch (err) { console.error(err); toast.error('Reject failed'); fetchEvents(); }
  };

  // Edit flow
  const [editing, setEditing] = useState(null);
  const [editForm, setEditForm] = useState({ title: '', description: '', date: '', time: '', venue: '', category: '' });

  const openEdit = (ev) => {
    setEditing(ev._id);
    setEditForm({ title: ev.title || '', description: ev.description || '', date: ev.date ? new Date(ev.date).toISOString().substring(0,10) : '', time: ev.time || '', venue: ev.venue || '', category: ev.category || '' });
  };

  const handleEditSave = async () => {
    try {
      const payload = { ...editForm };
      const res = await client.patch(`/api/events/${editing}`, payload);
      const updated = res.data?.event || res.data;
      setEvents(s => s.map(e => e._id === editing ? updated : e));
      setEditing(null);
      toast.success('Updated');
    } catch (err) { console.error(err); toast.error('Update failed'); }
  };

  return (
    <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-5">
      <h3 className="text-lg font-semibold text-gray-800 mb-4">My Events</h3>
      {loading ? (
        <div className="space-y-3">
          {[1,2,3].map(i=> <div key={i} className="h-20 bg-gray-100 animate-pulse rounded-lg" />)}
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.length === 0 && <p className="text-sm text-gray-500">No events found.</p>}
          {paged.map(ev => (
            <div key={ev._id} className="flex items-center gap-4 border border-gray-100 rounded-xl p-3 hover:shadow transition">
              <div className="w-20 h-16 bg-gray-50 rounded overflow-hidden flex-shrink-0">
                { (ev.posterURL || ev.poster || ev.posterUrl) ? (
                  <SafeImg src={ev.posterURL || ev.poster || ev.posterUrl} alt="poster" className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full bg-gray-100"/>
                )}
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-sm font-medium text-gray-800">{ev.title}</div>
                    <div className="text-xs text-gray-500">{ev.category} • {new Date(ev.date).toLocaleDateString()}</div>
                  </div>
                  <div>
                    <span className={`px-2 py-1 text-xs rounded-xl ${ev.status === 'Approved' ? 'bg-green-100 text-green-700' : ev.status === 'Rejected' ? 'bg-red-100 text-red-700' : 'bg-yellow-100 text-yellow-700'}`}>{ev.status}</span>
                  </div>
                </div>
                <div className="mt-2 flex gap-2">
                  <button onClick={() => onViewRegistrations(ev._id)} className="text-sm text-blue-600 hover:underline">View Registrations</button>
                  <button onClick={() => openEdit(ev)} className="text-sm text-gray-700">Edit</button>
                  <button onClick={() => handleDelete(ev._id)} className="text-sm text-red-600">Delete</button>
                  {ev.status === 'Pending' && canApprove && (
                    <>
                      <button onClick={() => handleApprove(ev._id)} className="text-sm px-2 py-1 bg-green-600 text-white rounded">Approve</button>
                      <button onClick={() => handleReject(ev._id)} className="text-sm px-2 py-1 bg-red-600 text-white rounded">Reject</button>
                    </>
                  )}
                </div>
              </div>
            </div>
          ))}
          {/* Pagination controls */}
          <div className="mt-4 flex items-center justify-between">
            <div className="text-sm text-gray-600">Showing {Math.min(filtered.length, (pageSafe*pageSize))} of {filtered.length}</div>
            <div className="flex items-center gap-2">
              <button onClick={() => setPage(p => Math.max(1, p-1))} disabled={pageSafe===1} className="px-3 py-1 bg-white border rounded">Prev</button>
              <div className="px-3 py-1 bg-white border rounded">{pageSafe} / {totalPages}</div>
              <button onClick={() => setPage(p => Math.min(totalPages, p+1))} disabled={pageSafe===totalPages} className="px-3 py-1 bg-white border rounded">Next</button>
            </div>
          </div>
        </div>
      )}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/30" onClick={() => setEditing(null)} />
          <div className="relative bg-white rounded-2xl shadow-lg p-6 w-11/12 max-w-lg">
            <h3 className="text-lg font-semibold mb-3">Edit Event</h3>
            <div className="space-y-2">
              <input className="input-box" value={editForm.title} onChange={e => setEditForm({...editForm, title: e.target.value})} />
              <input type="date" className="input-box" value={editForm.date} onChange={e => setEditForm({...editForm, date: e.target.value})} />
              <input type="time" className="input-box" value={editForm.time} onChange={e => setEditForm({...editForm, time: e.target.value})} />
              <input className="input-box" value={editForm.venue} onChange={e => setEditForm({...editForm, venue: e.target.value})} />
              <input className="input-box" value={editForm.category} onChange={e => setEditForm({...editForm, category: e.target.value})} />
              <textarea className="input-box h-28" value={editForm.description} onChange={e => setEditForm({...editForm, description: e.target.value})} />
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <button onClick={() => setEditing(null)} className="px-3 py-2 bg-gray-100 rounded">Cancel</button>
              <button onClick={handleEditSave} className="px-3 py-2 bg-green-600 text-white rounded">Save</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
