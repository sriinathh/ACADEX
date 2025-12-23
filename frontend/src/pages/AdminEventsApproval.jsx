import React, { useEffect, useState, useRef } from 'react';
import { getAllEvents, approveEvent, rejectEvent } from '../api/eventsApi';
import { useToast } from '../context/ToastContext';

export default function AdminEventsApproval() {
  const [events, setEvents] = useState([]);
  const token = localStorage.getItem('token');
  const toast = useToast();
  const [selected, setSelected] = useState(new Set());
  const prevPendingCount = useRef(0);

  useEffect(() => { load();
    const iv = setInterval(() => load(), 20000);
    return () => clearInterval(iv);
  }, []);

  const load = async () => {
    try {
      const res = await getAllEvents(token);
      const all = res.data || [];
      setEvents(all);
      try {
        const pendingCount = all.filter(e => e.status === 'Pending').length;
        if (prevPendingCount.current && pendingCount > prevPendingCount.current) {
          toast?.success(`New pending events: ${pendingCount - prevPendingCount.current}`);
        }
        prevPendingCount.current = pendingCount;
      } catch (e) {}
    } catch (err) { console.error('load events', err); }
  };

  const onApprove = async (id) => {
    try {
      await approveEvent(id, token);
      load();
    } catch (err) { console.error(err); alert('Approve failed'); }
  };

  const onBulkApprove = async () => {
    if (selected.size === 0) return toast?.error('Select at least one event');
    const ids = Array.from(selected);
    try {
      await Promise.all(ids.map(id => approveEvent(id, token)));
      toast?.success('Bulk approve completed');
      setSelected(new Set());
      load();
    } catch (err) { console.error(err); toast?.error('Bulk approve failed'); }
  };

  const onReject = async (id) => {
    try {
      await rejectEvent(id, token);
      load();
    } catch (err) { console.error(err); alert('Reject failed'); }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-6xl mx-auto px-4">
        <h2 className="text-2xl font-semibold mb-6">Pending Events</h2>
        <div className="bg-white rounded shadow">
          <table className="w-full text-left table-auto">
            <thead className="bg-gray-100">
              <tr>
                <th className="p-3 w-12"><input type="checkbox" onChange={(e)=>{
                  if (e.target.checked) setSelected(new Set(events.filter(ev=>ev.status==='Pending').map(ev=>ev._id)));
                  else setSelected(new Set());
                }} /></th>
                <th className="p-3">Title</th>
                <th className="p-3">Date</th>
                <th className="p-3">Organizer</th>
                <th className="p-3">Status</th>
                <th className="p-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {events.map(ev => (
                <tr key={ev._id} className="border-t">
                  <td className="p-3 w-12">
                    {ev.status === 'Pending' && (
                      <input type="checkbox" checked={selected.has(ev._id)} onChange={(e)=>{
                        const s = new Set(selected);
                        if (e.target.checked) s.add(ev._id); else s.delete(ev._id);
                        setSelected(s);
                      }} />
                    )}
                  </td>
                  <td className="p-3">{ev.title}</td>
                  <td className="p-3">{ev.date ? new Date(ev.date).toLocaleString() : '—'}</td>
                  <td className="p-3">{ev.createdBy?.name || ev.organizerName || '—'}</td>
                  <td className="p-3">{ev.status}</td>
                  <td className="p-3">
                    {ev.status === 'Pending' && (
                      <div className="flex gap-2">
                        <button onClick={() => onApprove(ev._id)} className="px-3 py-1 bg-green-600 text-white rounded">Approve</button>
                        <button onClick={() => onReject(ev._id)} className="px-3 py-1 bg-red-600 text-white rounded">Reject</button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-4 flex items-center gap-3">
          <button onClick={onBulkApprove} className="px-3 py-2 bg-blue-600 text-white rounded">Bulk Approve</button>
          <div className="text-sm text-gray-600">Selected: {selected.size}</div>
        </div>
      </div>
    </div>
  );
}
