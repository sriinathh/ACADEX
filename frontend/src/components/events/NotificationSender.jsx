import React, { useEffect, useState } from 'react';
import client from '../../api/client';
import { useToast } from '../../context/ToastContext';

export default function NotificationSender() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [form, setForm] = useState({ eventId: '', message: '' });

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await client.get('/api/events/my-events');
        const d = res?.data;
        const list = Array.isArray(d) ? d : (d?.events || d?.data || (d ? [d] : []));
        setEvents(list);
        if (list && list[0]) setForm((f)=> ({...f, eventId: list[0]._id }));
      } catch (err) { console.error(err); }
      setLoading(false);
    };
    load();
  }, []);

  const toast = useToast();
  const handleSend = async (e) => {
    e?.preventDefault();
    if (!form.eventId || !form.message) return toast.error('Select event and message');
    setSending(true);
    try {
      await client.post('/api/events/notify', { eventId: form.eventId, message: form.message });
      toast.success('Notification sent');
      setForm({ eventId: form.eventId, message: '' });
    } catch (err) { console.error(err); toast.error('Failed to send'); }
    setSending(false);
  };

  return (
    <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-5">
      <h4 className="text-md font-semibold text-gray-800">Send Notification</h4>
      {loading ? (
        <div className="animate-pulse mt-3 space-y-2">
          <div className="h-8 bg-gray-100 rounded" />
          <div className="h-20 bg-gray-100 rounded" />
        </div>
      ) : (
        <form onSubmit={handleSend} className="mt-3 space-y-3">
          <select className="input-box" value={form.eventId} onChange={(e)=>setForm({...form, eventId:e.target.value})}>
            {events.map(ev => <option key={ev._id} value={ev._id}>{ev.title}</option>)}
          </select>
          <textarea className="input-box h-24" value={form.message} onChange={(e)=>setForm({...form, message:e.target.value})} placeholder="Message to attendees" />
          <div className="flex justify-end">
            <button type="submit" disabled={sending} className="px-3 py-2 bg-blue-600 text-white rounded-xl">{sending ? 'Sending...' : 'Send'}</button>
          </div>
        </form>
      )}
    </div>
  );
}
