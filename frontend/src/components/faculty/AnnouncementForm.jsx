import React, { useState } from 'react';
import facultyAPI from '../../api/facultyApi';

export default function AnnouncementForm({ onSent }) {
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [courseId, setCourseId] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!title || !message) return alert('Title and message required');
    setLoading(true);
    try {
      await facultyAPI.postAnnouncement({ title, message, courseId });
      setTitle(''); setMessage(''); setCourseId('');
      onSent && onSent();
    } catch (err) { console.error('postAnnouncement', err); alert('Send failed'); }
    setLoading(false);
  };

  return (
    <form onSubmit={submit} className="grid grid-cols-1 gap-2">
      <input value={title} onChange={e=>setTitle(e.target.value)} placeholder="Announcement title" className="input-box" required />
      <textarea value={message} onChange={e=>setMessage(e.target.value)} placeholder="Message" className="input-box h-28" required />
      <input value={courseId} onChange={e=>setCourseId(e.target.value)} placeholder="Course ID (optional)" className="input-box" />
      <div className="flex justify-end"><button className="px-3 py-1 bg-blue-600 text-white rounded" disabled={loading}>{loading ? 'Sending...' : 'Send'}</button></div>
    </form>
  );
}
