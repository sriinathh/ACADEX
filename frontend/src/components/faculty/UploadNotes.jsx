import React, { useState } from 'react';
import facultyAPI from '../../api/facultyApi';

export default function UploadNotes({ onUploaded }) {
  const [title, setTitle] = useState('');
  const [courseId, setCourseId] = useState('');
  const [unit, setUnit] = useState('');
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!title || !courseId) return alert('Title and course required');
    const fd = new FormData();
    fd.append('title', title);
    fd.append('courseId', courseId);
    fd.append('unit', unit);
    if (file) fd.append('file', file);
    setLoading(true);
    try {
      await facultyAPI.uploadNotes(fd);
      setTitle(''); setUnit(''); setFile(null);
      onUploaded && onUploaded();
    } catch (err) {
      console.error('uploadNotes', err);
      alert('Upload failed');
    }
    setLoading(false);
  };

  return (
    <form onSubmit={submit} className="grid grid-cols-1 gap-2">
      <input value={title} onChange={(e)=>setTitle(e.target.value)} placeholder="Notes title" className="input-box" required />
      <input value={courseId} onChange={(e)=>setCourseId(e.target.value)} placeholder="Course ID (paste)" className="input-box" required />
      <input value={unit} onChange={(e)=>setUnit(e.target.value)} placeholder="Unit / Topic (optional)" className="input-box" />
      <input type="file" accept=".pdf,.ppt,.doc,.docx" onChange={(e)=>setFile(e.target.files[0])} />
      <div className="flex justify-end">
        <button type="submit" disabled={loading} className="px-3 py-1 bg-blue-600 text-white rounded">{loading ? 'Uploading...' : 'Upload'}</button>
      </div>
    </form>
  );
}

