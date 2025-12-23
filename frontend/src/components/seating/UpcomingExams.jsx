import React, { useEffect, useState } from 'react';
import client from '../../api/client';
import { motion, AnimatePresence } from 'framer-motion';
import { Calendar, Clock, ArrowRight, Filter } from 'lucide-react';

export default function UpcomingExams() {

  const [loading, setLoading] = useState(true);
  const [exams, setExams] = useState([]);
  const [filtered, setFiltered] = useState([]);

  const [branch, setBranch] = useState('');
  const [semester, setSemester] = useState('');
  const [session, setSession] = useState('');

  const [page, setPage] = useState(1);
  const limit = 5;

  useEffect(() => {
    let mounted = true;
    client.get('/api/exam/schedule/all')
      .then(r => mounted && setExams(r.data || []))
      .finally(() => mounted && setLoading(false));
    return () => (mounted = false);
  }, []);

  // Filtering logic
  useEffect(() => {
    let data = [...exams];

    if (branch) data = data.filter(e => e.branch === branch);
    if (semester) data = data.filter(e => String(e.semester) === String(semester));
    if (session) data = data.filter(e => e.session === session);

    setFiltered(data);
    setPage(1);

  }, [branch, semester, session, exams]);

  const start = (page - 1) * limit;
  const display = filtered.slice(start, start + limit);
  const totalPages = Math.ceil(filtered.length / limit);

  const formatCountdown = (dateStr, timeStr) => {
    const examDateTime = new Date(`${dateStr}T${timeStr}`);
    const now = new Date();
    const diff = examDateTime - now;

    if (diff <= 0) return "Started";

    const d = Math.floor(diff / (1000 * 60 * 60 * 24));
    const h = Math.floor((diff / (1000 * 60 * 60)) % 24);
    const m = Math.floor((diff / (1000 * 60)) % 60);

    return `${d}d ${h}h ${m}m`;
  };

  const addToCalendar = (exam) => {
    const url = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(exam.subject)}&dates=${exam.date.replace(/-/g,'')}/${exam.date.replace(/-/g,'')}&details=Exam&location=${exam.room || ''}`;
    window.open(url, '_blank');
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white border border-gray-200 rounded-2xl shadow-sm p-6 space-y-5"
    >

      {/* HEADER */}
      <div className="flex items-center justify-between">
        <div className="flex gap-2 items-center">
          <Calendar className="w-5 h-5 text-blue-600" />
          <h4 className="text-lg font-semibold text-gray-800">Upcoming Exams</h4>
        </div>
        <Filter className="w-5 h-5 text-gray-500" />
      </div>

      {/* FILTERS */}
      <div className="grid grid-cols-3 gap-3">
        <select
          value={branch}
          onChange={(e) => setBranch(e.target.value)}
          className="border rounded-lg p-2"
        >
          <option value="">Branch</option>
          <option>CSE</option>
          <option>ECE</option>
          <option>EEE</option>
          <option>MECH</option>
        </select>

        <select
          value={semester}
          onChange={(e) => setSemester(e.target.value)}
          className="border rounded-lg p-2"
        >
          <option value="">Semester</option>
          <option>1</option><option>2</option><option>3</option><option>4</option>
          <option>5</option><option>6</option><option>7</option><option>8</option>
        </select>

        <select
          value={session}
          onChange={(e) => setSession(e.target.value)}
          className="border rounded-lg p-2"
        >
          <option value="">Session</option>
          <option>FN</option>
          <option>AN</option>
        </select>
      </div>

      {/* CONTENT */}
      {loading ? (
        <div className="h-20 bg-gray-100 animate-pulse rounded" />
      ) : filtered.length === 0 ? (
        <div className="text-sm text-gray-500 text-center py-3">No exams found</div>
      ) : (
        <div className="space-y-3">

          <AnimatePresence>
            {display.map(e => (
              <motion.div
                key={e._id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="p-4 border border-gray-100 rounded-xl hover:bg-gray-50 transition"
              >
                <div className="flex justify-between">
                  <div>
                    <div className="text-sm font-semibold text-gray-800">
                      {e.subject}
                    </div>
                    <div className="text-xs text-gray-500">
                      {e.date} • {e.time} ({e.session})
                    </div>
                    <div className="text-xs text-gray-400 mt-1">
                      Room: {e.room || 'TBD'}
                    </div>
                  </div>

                  {/* COUNTDOWN */}
                  <div className="text-xs font-medium text-blue-600 flex gap-1 items-center">
                    <Clock className="w-3 h-3" />
                    {formatCountdown(e.date, e.time)}
                  </div>
                </div>

                <button
                  onClick={() => addToCalendar(e)}
                  className="mt-2 text-xs text-blue-600 flex items-center gap-1"
                >
                  Add to Calendar <ArrowRight className="w-3 h-3" />
                </button>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}

      {/* PAGINATION */}
      {totalPages > 1 && (
        <div className="flex justify-center gap-2 pt-2">
          <button
            disabled={page <= 1}
            onClick={() => setPage(page - 1)}
            className="px-2 py-1 border rounded disabled:opacity-50"
          >
            Prev
          </button>

          <span className="text-sm py-1">
            Page {page} of {totalPages}
          </span>

          <button
            disabled={page >= totalPages}
            onClick={() => setPage(page + 1)}
            className="px-2 py-1 border rounded disabled:opacity-50"
          >
            Next
          </button>
        </div>
      )}

    </motion.div>
  );
}
