import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { FiCalendar, FiClock, FiInfo } from 'react-icons/fi';
import client from '../../api/client';

function statusColor(status) {
  switch (status) {
    case 'TICKET_GENERATED':
      return 'bg-emerald-500 ring-emerald-200';
    case 'PAID_NO_TICKET':
      return 'bg-amber-400 ring-amber-200';
    default:
      return 'bg-gray-300 ring-gray-200';
  }
}

function formatDateLabel(d) {
  try {
    const dt = new Date(d);
    return dt.toLocaleString(undefined, { month: 'short', day: 'numeric' });
  } catch (e) {
    return d;
  }
}

export default function ExamTimelineView() {
  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [hoveredExam, setHoveredExam] = useState(null);
  const [selectedExam, setSelectedExam] = useState(null);
  const [filters, setFilters] = useState({ branch: 'All', semester: 'All', session: 'All' });

  useEffect(() => {
    let mounted = true;
    async function load() {
      setLoading(true);
      try {
        const res = await client.get('/api/exam/schedule/all');
        if (!mounted) return;
        const data = res?.data || res;
        const payload = data.exams || data;
        // normalize date/time into Date object for sorting
        const normalized = (payload || []).map((e) => ({
          ...e,
          __dt: new Date(`${e.date}T${e.time || '00:00'}:00`),
        }));
        setExams(normalized);
      } catch (err) {
        console.error('Failed to fetch exams', err);
        setExams([]);
      } finally {
        if (mounted) setLoading(false);
      }
    }
    load();
    return () => { mounted = false; };
  }, []);

  const filteredExams = useMemo(() => {
    const { branch, semester, session } = filters;
    return exams
      .filter((e) => (branch === 'All' ? true : e.branch === branch))
      .filter((e) => (semester === 'All' ? true : String(e.semester) === String(semester)))
      .filter((e) => (session === 'All' ? true : e.session === session))
      .sort((a, b) => a.__dt - b.__dt || (a.time || '').localeCompare(b.time || ''));
  }, [exams, filters]);

  const dates = useMemo(() => {
    const map = new Map();
    filteredExams.forEach((ex) => {
      const key = ex.date;
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(ex);
    });
    return Array.from(map.entries()).map(([date, items]) => ({ date, items }));
  }, [filteredExams]);

  const todayKey = new Date().toISOString().slice(0, 10);

  const containerWidth = Math.max(600, dates.length * 220);

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-2xl border shadow-sm p-6"
    >
      <div className="flex items-start justify-between">
        <div>
          <h3 className="text-lg font-semibold text-slate-900">Exam Timeline</h3>
          <p className="text-sm text-slate-500">Upcoming examinations across branches</p>
        </div>

        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2 text-sm text-slate-600">
            <span className="flex items-center space-x-1"><span className="w-3 h-3 rounded-full bg-emerald-500 inline-block" /> <span>Hall ticket ready</span></span>
            <span className="flex items-center space-x-1"><span className="w-3 h-3 rounded-full bg-amber-400 inline-block" /> <span>Payment done, ticket pending</span></span>
            <span className="flex items-center space-x-1"><span className="w-3 h-3 rounded-full bg-gray-300 inline-block" /> <span>Not paid</span></span>
          </div>
        </div>
      </div>

      <div className="mt-4 flex items-center space-x-3">
        <select
          className="border rounded-lg px-3 py-1 text-sm bg-white"
          value={filters.branch}
          onChange={(e) => setFilters((s) => ({ ...s, branch: e.target.value }))}
        >
          <option>All</option>
          <option>CSE</option>
          <option>ECE</option>
          <option>EEE</option>
          <option>MECH</option>
        </select>

        <select
          className="border rounded-lg px-3 py-1 text-sm bg-white"
          value={filters.semester}
          onChange={(e) => setFilters((s) => ({ ...s, semester: e.target.value }))}
        >
          <option value="All">All</option>
          {[1,2,3,4,5,6,7,8].map((n) => <option key={n} value={String(n)}>{n}</option>)}
        </select>

        <select
          className="border rounded-lg px-3 py-1 text-sm bg-white"
          value={filters.session}
          onChange={(e) => setFilters((s) => ({ ...s, session: e.target.value }))}
        >
          <option value="All">All</option>
          <option value="FN">FN</option>
          <option value="AN">AN</option>
        </select>
      </div>

      <div className="mt-6">
        {loading ? (
          <div className="space-y-3">
            <div className="h-1 bg-gray-200 rounded-full" />
            <div className="flex gap-6 overflow-x-auto py-4">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="w-40 h-12 bg-gray-100 rounded-lg" />
              ))}
            </div>
          </div>
        ) : filteredExams.length === 0 ? (
          <div className="py-8 text-center text-sm text-slate-500">No upcoming exams for the selected filters.</div>
        ) : (
          <div>
            <div className="relative border-t -mt-1">
              <div className="overflow-x-auto" style={{ paddingBottom: 20 }}>
                <div className="relative" style={{ minWidth: containerWidth }}>
                  <div className="absolute left-0 right-0 top-4">
                    <div className="h-1 bg-gray-200 rounded-full" />
                  </div>

                  <div className="flex space-x-8 py-6 px-2">
                    {dates.map(({ date, items }, idx) => (
                      <div key={date} className="flex flex-col items-center text-center" style={{ minWidth: 200 }}>
                        <div className="relative">
                          <div className={`flex flex-col items-center ${date === todayKey ? 'text-slate-900' : 'text-slate-500'}`}>
                            <div className="space-y-2">
                              {items.map((ex) => (
                                <motion.button
                                  key={ex._id}
                                  whileHover={{ scale: 1.08 }}
                                  onMouseEnter={() => setHoveredExam(ex)}
                                  onMouseLeave={() => setHoveredExam((h) => (h && h._id === ex._id ? null : h))}
                                  onClick={() => setSelectedExam(ex)}
                                  className="relative flex items-center justify-center pb-1"
                                  style={{ outline: 'none' }}
                                >
                                  <motion.span
                                    className={`w-3 h-3 rounded-full ring-2 ${statusColor(ex.hallTicketStatus)}`}
                                    layout
                                  />

                                  {/* Tooltip inside node container */}
                                  {hoveredExam && hoveredExam._id === ex._id && (
                                    <motion.div
                                      initial={{ opacity: 0, y: 6 }}
                                      animate={{ opacity: 1, y: 0 }}
                                      className="absolute left-1/2 -translate-x-1/2 -top-28 w-56 bg-white border rounded-lg shadow-md p-3 text-sm z-30"
                                    >
                                      <div className="flex items-center justify-between">
                                        <div className="font-medium text-slate-800">{ex.subject}</div>
                                        <div className="text-xs text-slate-500">{ex.session}</div>
                                      </div>
                                      <div className="mt-1 text-slate-500 text-xs flex items-center gap-2">
                                        <FiCalendar /> {ex.date}
                                        <FiClock /> {ex.time}
                                      </div>
                                      <div className="mt-2 text-xs text-slate-600">
                                        {ex.branch} • Sem {ex.semester} {ex.room ? `• ${ex.room}` : ''}
                                      </div>
                                      <div className="mt-2">
                                        <span className="inline-block text-xs px-2 py-1 rounded-full bg-gray-100">{ex.hallTicketStatus || 'NOT_PAID'}</span>
                                      </div>
                                    </motion.div>
                                  )}
                                </motion.button>
                              ))}
                            </div>
                          </div>
                        </div>

                        <div className={`mt-4 text-sm ${date === todayKey ? 'font-semibold text-slate-900' : 'text-slate-500'}`}>
                          {formatDateLabel(date)}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Selected exam detail panel */}
            <div className="mt-6">
              {selectedExam ? (
                <div className="bg-gray-50 border rounded-lg p-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-3">
                        <div className="text-xl font-semibold text-slate-900">{selectedExam.subject}</div>
                        <div className="text-sm text-slate-500">{selectedExam.branch} • Sem {selectedExam.semester}</div>
                      </div>

                      <div className="mt-3 text-sm text-slate-700 flex items-center gap-4">
                        <div className="flex items-center gap-2 text-slate-500"><FiCalendar /> {selectedExam.date}</div>
                        <div className="flex items-center gap-2 text-slate-500"><FiClock /> {selectedExam.time} • {selectedExam.session}</div>
                        {selectedExam.room && <div className="text-slate-500">Room: {selectedExam.room}</div>}
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="mb-2">
                        <span className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-sm ${selectedExam.hallTicketStatus === 'TICKET_GENERATED' ? 'bg-emerald-50 text-emerald-700' : selectedExam.hallTicketStatus === 'PAID_NO_TICKET' ? 'bg-amber-50 text-amber-700' : 'bg-gray-100 text-slate-600'}`}>
                          <FiInfo /> {selectedExam.hallTicketStatus || 'NOT_PAID'}
                        </span>
                      </div>

                      <div className="text-sm text-slate-600">
                        {selectedExam.hallTicketStatus === 'NOT_PAID' && (
                          <div className="italic text-xs text-slate-500">Student must pay fee on student dashboard.</div>
                        )}
                        {selectedExam.hallTicketStatus === 'PAID_NO_TICKET' && (
                          <div className="italic text-xs text-slate-500">Hall ticket will be generated soon.</div>
                        )}
                        {selectedExam.hallTicketStatus === 'TICKET_GENERATED' && (
                          <div className="italic text-xs text-slate-500">Hall ticket ready on student portal.</div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-sm text-slate-500">Click a node to see exam details.</div>
              )}
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
}
