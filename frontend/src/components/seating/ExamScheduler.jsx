import React, { useEffect, useState } from 'react';
import client from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { motion } from 'framer-motion';
import { Calendar, Plus, Trash2, Edit3 } from 'lucide-react';

export default function ExamScheduler() {

  const [subjects, setSubjects] = useState([]);
  const [schedules, setSchedules] = useState([]);
  const [loading, setLoading] = useState(true);

  const [filter, setFilter] = useState({ branch: '', semester: '' });

  const [form, setForm] = useState({
    subject: '',
    date: '',
    time: '',
    session: 'FN',
    branch: '',
    semester: ''
  });

  const toast = useToast();

  // FETCH SUBJECTS & SCHEDULES
  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        const [subRes, schRes] = await Promise.all([
          client.get('/api/exam/subjects/all'),
          client.get('/api/exam/schedule/all')
        ]);
        if (mounted) {
          setSubjects(subRes.data || []);
          setSchedules(schRes.data || []);
        }
      } catch (err) {
        console.error(err);
        toast.error('Failed to load data');
      } finally {
        if (mounted) setLoading(false);
      }
    };

    load();
    return () => (mounted = false);
  }, []);

  // ADD SUBJECT
  const addSubject = async () => {
    if (!form.subject) return toast.error('Enter subject');
    try {
      const res = await client.post('/api/exam/subjects/add', { name: form.subject });
      setSubjects((s) => [...s, res.data]);
      setForm({ ...form, subject: '' });
      toast.success('Subject added');
    } catch (err) {
      console.error(err);
      toast.error('Failed to add subject');
    }
  };

  // ADD SCHEDULE
  const addSchedule = async () => {
    const payload = {
      subject: form.subject,
      date: form.date,
      time: form.time,
      session: form.session,
      branch: form.branch,
      semester: form.semester
    };

    try {
      const res = await client.post('/api/exam/schedule/add', payload);
      setSchedules((s) => [...s, res.data]);
      toast.success('Exam scheduled');
    } catch (err) {
      console.error(err);
      toast.error('Scheduling failed');
    }
  };

  // DELETE SCHEDULE
  const deleteSchedule = async (id) => {
    try {
      await client.delete(`/api/exam/schedule/${id}`);
      setSchedules(s => s.filter(sc => sc._id !== id));
      toast.success('Deleted');
    } catch (err) {
      toast.error('Delete failed');
    }
  };

  // UI COLOR HELPERS
  const tagCls = (session) =>
    session === 'FN'
      ? 'bg-emerald-100 text-emerald-700'
      : 'bg-purple-100 text-purple-700';

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white border border-gray-200 rounded-2xl shadow-sm p-6 space-y-5"
    >

      {/* HEADER */}
      <div className="flex items-center justify-between">
        <h3 className="text-xl font-bold text-gray-800 flex gap-2 items-center">
          <Calendar className="w-6 h-6 text-blue-600" />
          Exam Scheduler
        </h3>
      </div>

      {/* FORM */}
      <div className="space-y-4">

        {/* SUBJECT INPUT */}
        <div className="flex gap-2">
          <input
            className="border rounded-lg p-2 flex-1"
            placeholder="Add subject"
            value={form.subject}
            onChange={(e) => setForm({ ...form, subject: e.target.value })}
          />
          <motion.button
            whileHover={{ scale: 1.05 }}
            onClick={addSubject}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg flex gap-1 items-center"
          >
            <Plus className="w-4 h-4" /> Add
          </motion.button>
        </div>

        {/* SCHEDULER FIELDS */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">

          <select
            className="border rounded-lg p-2"
            value={form.branch}
            onChange={(e) => setForm({ ...form, branch: e.target.value })}
          >
            <option value="">Branch</option>
            <option>CSE</option>
            <option>ECE</option>
            <option>EEE</option>
            <option>MECH</option>
          </select>

          <select
            className="border rounded-lg p-2"
            value={form.semester}
            onChange={(e) => setForm({ ...form, semester: e.target.value })}
          >
            <option value="">Semester</option>
            <option>1</option><option>2</option><option>3</option><option>4</option>
            <option>5</option><option>6</option><option>7</option><option>8</option>
          </select>

          <input
            type="date"
            className="border rounded-lg p-2"
            value={form.date}
            onChange={(e) => setForm({ ...form, date: e.target.value })}
          />

          <input
            type="time"
            className="border rounded-lg p-2"
            value={form.time}
            onChange={(e) => setForm({ ...form, time: e.target.value })}
          />

          <select
            className="border rounded-lg p-2"
            value={form.session}
            onChange={(e) => setForm({ ...form, session: e.target.value })}
          >
            <option>FN</option>
            <option>AN</option>
          </select>

          <select
            className="border rounded-lg p-2"
            value={form.subject}
            onChange={(e) => setForm({ ...form, subject: e.target.value })}
          >
            <option value="">Select Subject</option>
            {subjects.map((s, i) => (
              <option key={i}>{s.name}</option>
            ))}
          </select>

        </div>

        {/* SCHEDULE BUTTON */}
        <div className="flex justify-end">
          <motion.button
            whileHover={{ scale: 1.05 }}
            onClick={addSchedule}
            className="px-5 py-2 bg-green-600 text-white rounded-lg"
          >
            Schedule Exam
          </motion.button>
        </div>
      </div>

      {/* SUBJECT LIST */}
      <div className="border-t pt-4">
        <h4 className="text-sm font-semibold text-gray-700">Subjects</h4>
        {loading ? (
          <div className="h-8 bg-gray-100 animate-pulse rounded mt-2" />
        ) : (
          <div className="mt-2 text-sm text-gray-700">
            {subjects.map((s) => s.name).join(', ') || 'No subjects'}
          </div>
        )}
      </div>

      {/* SCHEDULE TABLE */}
      <div className="border-t pt-4 space-y-2">
        <h4 className="text-sm font-semibold text-gray-700">Scheduled Exams</h4>

        {schedules.length === 0 && (
          <div className="text-sm text-gray-600">No schedules yet</div>
        )}

        {schedules.map((sc) => (
          <motion.div
            key={sc._id}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className="border border-gray-200 rounded-xl p-3 flex justify-between items-center hover:bg-gray-50"
          >
            <div>
              <div className="font-semibold text-gray-800">{sc.subject}</div>
              <div className="text-xs text-gray-600">
                {sc.date} – {sc.time}
              </div>
              <div className="text-xs mt-1">
                Branch: <span className="font-medium">{sc.branch}</span> | Sem: {sc.semester}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className={`px-2 py-1 text-xs rounded-full ${tagCls(sc.session)}`}>
                {sc.session}
              </span>
              <button
                onClick={() => deleteSchedule(sc._id)}
                className="p-1 text-red-500 hover:bg-red-50 rounded"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
}
