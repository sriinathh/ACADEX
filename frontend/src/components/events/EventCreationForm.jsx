import React, { useState } from 'react';
import client from '../../api/client';
import { useToast } from '../../context/ToastContext';
import SafeImg from '../../components/SafeImg';

export default function EventCreationForm({ onCreated, onClose }) {
  const [loading, setLoading] = useState(false);
  const [poster, setPoster] = useState(null);
  const [posterPreview, setPosterPreview] = useState('');
  const [agenda, setAgenda] = useState(null);
  const toast = useToast();
  const [form, setForm] = useState({
    title: '', category: 'Tech', description: '', date: '', time: '', venue: '', registrationLink: ''
  });

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handlePoster = (e) => {
    const f = e.target.files[0];
    setPoster(f);
    if (f) setPosterPreview(URL.createObjectURL(f));
  };

  const handleAgenda = (e) => setAgenda(e.target.files[0]);

  const handleSubmit = async (e) => {
    e?.preventDefault();
    setLoading(true);
    try {
      const payload = new FormData();
      payload.append('title', form.title);
      payload.append('category', form.category);
      payload.append('description', form.description);
      payload.append('date', form.date);
      payload.append('time', form.time);
      payload.append('venue', form.venue);
      payload.append('registrationLink', form.registrationLink);
      if (poster) payload.append('poster', poster);
      // backend expects uploaded PDF under the 'document' field name
      if (agenda) payload.append('document', agenda);

      // Send as multipart/form-data. Let the browser/axios set the boundary.
      const res = await client.post('/api/events/create', payload, { headers: { 'Content-Type': 'multipart/form-data' } });
      setForm({ title: '', category: 'Tech', description: '', date: '', time: '', venue: '', registrationLink: '' });
      setPoster(null); setPosterPreview(''); setAgenda(null);
      const createdEvent = res?.data?.event || null;
      // dispatch a DOM event so any parent/listener can pick it up (robust fallback)
      try { window.dispatchEvent(new CustomEvent('event:created', { detail: createdEvent })); } catch (e) {}
      onCreated?.(createdEvent);
      toast.success('Event submitted for approval');
      // If used inside a modal, close it after submit
      if (typeof onClose === 'function') onClose();
    } catch (err) {
      console.error('Event creation error', err?.response || err);
      if (err?.response?.status === 403) {
        toast.error('Forbidden: you are not authorized to create events. Check your role/permissions.');
      } else if (err?.response?.data?.message) {
        toast.error(err.response.data.message);
      } else {
        toast.error('Failed to create event');
      }
    }
    setLoading(false);
  };

  return (
    <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-5 space-y-4">
      <h3 className="text-lg font-semibold text-gray-800">Create Event</h3>
      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4">
        <div className="flex gap-4">
          <div className="w-32 h-32 bg-gray-50 border border-dashed border-gray-200 rounded-lg flex items-center justify-center overflow-hidden">
            {posterPreview ? (
              <SafeImg src={posterPreview} alt="poster" className="w-full h-full object-cover" />
            ) : (
              <label className="text-sm text-gray-400 cursor-pointer">
                Upload Poster
                <input type="file" accept="image/*" onChange={handlePoster} className="hidden" />
              </label>
            )}
          </div>
          <div className="flex-1 grid grid-cols-1 gap-2">
            <input name="title" value={form.title} onChange={handleChange} placeholder="Event title" className="input-box" required />
            <div className="flex gap-2">
              <select name="category" value={form.category} onChange={handleChange} className="input-box w-1/2">
                <option>Tech</option>
                <option>Cultural</option>
                <option>Fest</option>
                <option>Sports</option>
                <option>Workshop</option>
              </select>
              <input name="date" value={form.date} onChange={handleChange} type="date" className="input-box w-1/2" required />
            </div>
            <div className="flex gap-2">
              <input name="time" value={form.time} onChange={handleChange} type="time" className="input-box w-1/2" />
              <input name="venue" value={form.venue} onChange={handleChange} placeholder="Venue" className="input-box w-1/2" />
            </div>
          </div>
        </div>

        <textarea name="description" value={form.description} onChange={handleChange} placeholder="Short description" className="input-box h-28" />

        <input name="registrationLink" value={form.registrationLink} onChange={handleChange} placeholder="Registration link (optional)" className="input-box" />

        <div className="flex items-center gap-3">
          <label className="text-sm text-gray-600">Upload Rules / Agenda (PDF)</label>
          <input type="file" accept="application/pdf" onChange={handleAgenda} className="text-sm" />
        </div>

        <div className="flex justify-between items-center">
          <div>
            <button type="button" onClick={() => { if (onClose) onClose(); }} className="px-3 py-2 bg-gray-100 rounded mr-2">Cancel</button>
          </div>
          <div>
            <button type="submit" disabled={loading} className="px-4 py-2 bg-green-600 text-white rounded-xl hover:bg-green-700 transition">
              {loading ? 'Submitting...' : 'Submit for Approval'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
