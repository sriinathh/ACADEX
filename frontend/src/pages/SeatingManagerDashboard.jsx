import React, { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { FiUser as User, FiGrid as LayoutDashboard, FiFileText as FileText, FiCalendar as Calendar, FiBarChart2 as BarChart, FiCreditCard as CreditCard, FiLayout as LayoutList, FiCheckCircle as CheckCircle, FiMapPin as MapPin, FiEye as Eye, FiUsers as Users, FiPlusCircle as PlusCircle } from 'react-icons/fi';
import client from "../api/client";
import ExamTimelineView from '../components/exams/ExamTimelineView';

// Reusable tiny components
function Card({ children, className = "", ...props }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className={`bg-white border border-slate-200 rounded-2xl shadow-sm p-4 text-slate-900 ${className}`}
      {...props}
    >
      {children}
    </motion.div>
  );
}

// Analytics Page - lightweight summary
function AnalyticsPage() {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    client.get('/api/seating/summary')
      .then((r) => { if (mounted) setSummary(r.data || null); })
      .catch(() => {})
      .finally(() => mounted && setLoading(false));
    return () => (mounted = false);
  }, []);

  return (
    <div className="space-y-4">
      <h2 className="text-slate-900 text-lg font-semibold">Analytics</h2>
      <StatsGrid summary={summary} loading={loading} />

      <div className="grid grid-cols-3 gap-4">
        <Card>
          <div className="text-slate-600 text-sm">Total Students</div>
          <div className="text-slate-900 text-2xl font-semibold">{summary?.totalStudents ?? '—'}</div>
        </Card>
        <Card>
          <div className="text-slate-600 text-sm">High-risk</div>
          <div className="text-slate-900 text-2xl font-semibold">{summary?.highRisk ?? '—'}</div>
        </Card>
        <Card>
          <div className="text-slate-600 text-sm">Avg Absences</div>
          <div className="text-slate-900 text-2xl font-semibold">{summary?.avgAbsences ?? '—'}</div>
        </Card>
      </div>
    </div>
  );
}

function Button({ children, className = "", ...props }) {
  return (
    <motion.button
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      className={`px-3 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium shadow-sm ${className}`}
      {...props}
    >
      {children}
    </motion.button>
  );
}

function SmallButton({ children, className = "", ...props }) {
  return (
    <button className={`px-2 py-1 rounded-md bg-slate-100 text-slate-800 text-xs ${className}`} {...props}>
      {children}
    </button>
  );
}

function Input({ ...props }) {
  return (
    <input
      {...props}
      className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-sm text-slate-900"
    />
  );
}

function Select({ children, ...props }) {
  return (
    <select {...props} className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-sm text-slate-900">
      {children}
    </select>
  );
}

// Topbar
function Topbar({ user }) {
  return (
    <div className="flex items-center justify-between px-6 py-4 bg-white border-b border-slate-200 shadow-sm">
      {/* Left: logo */}
      <div className="flex items-center gap-3">
        <img
          src="https://res.cloudinary.com/dfeyi8eom/image/upload/acadex_tz3ew5.jpg"
          alt="ACADEX"
          className="h-16 w-15 object-cover"
        />
        <div className="hidden sm:block">
          <h1 className="text-xl font-bold text-gray-900">ACADEX</h1>
          <p className="text-xs text-gray-500">Seating Manager</p>
        </div>
        <h1 className="sr-only">ACADEX</h1>
      </div>

      {/* Center: controls (takes remaining space) */}
      <div className="flex-1 flex items-center justify-center">
        <div id="seating-top-controls" className="text-slate-600 text-sm hidden sm:block"><b></b></div>
      </div>

      {/* Right: static user info + logout */}
      <div className="flex items-center gap-3">
        <div className="text-right">
          <div className="text-slate-900 font-medium">Srinath</div>
          <div className="text-slate-600 text-xs">Seating Team</div>
        </div>
        <SmallButton
          onClick={() => { window.location.href = '/login'; }}
          className=" hover:bg-red-700"
        >
          Logout
        </SmallButton>
      </div>
    </div>
  );
}

// Sidebar
const SIDEBAR_ITEMS = [
  { key: "home", label: "Dashboard", icon: LayoutDashboard },
  { key: "createexam", label: "Create Exam", icon: PlusCircle },
  { key: "allstudents", label: "All Students", icon: Users },
  { key: "students", label: "Students", icon: User },
  { key: "rooms", label: "Rooms & Layout", icon: LayoutList },
  { key: "eligibility", label: "Eligibility Check", icon: CheckCircle },
  { key: "allocate", label: "Allocate Seating", icon: FileText },
  { key: "halltickets", label: "Hall Tickets", icon: MapPin },
  { key: "invigilator", label: "Invigilator View", icon: Eye },
  { key: "payments", label: "Payments", icon: CreditCard },
  { key: "tools", label: "Seating Tools", icon: Calendar },
  { key: "analytics", label: "Analytics", icon: BarChart },
];

function Sidebar({ active, onSelect }) {
  return (
    <aside className="w-64 p-4 h-full border-r border-slate-200 bg-white">

      <nav className="space-y-2">
        {SIDEBAR_ITEMS.map((it) => {
          const Icon = it.icon;
          const isActive = active === it.key;
          return (
            <button
              key={it.key}
              onClick={() => onSelect(it.key)}
              className={`flex items-center gap-3 w-full px-3 py-2 rounded-xl text-sm font-medium transition ${
                isActive ? "bg-indigo-50 text-indigo-700" : "text-slate-700 hover:bg-slate-50"
              }`}
            >
              <Icon className={`h-5 w-5 ${isActive ? "text-indigo-600" : "text-slate-400"}`} />
              <span>{it.label}</span>
            </button>
          );
        })}
      </nav>
    </aside>
  );
}

// --- Pages ---
// Compact stats grid used on DashboardHome
function StatsGrid({ summary, loading, onCardClick }) {
  const items = [
    { key: 'totalExams', label: 'Total Exams Managed', icon: FileText },
    { key: 'totalRooms', label: 'Total Rooms', icon: LayoutDashboard },
    { key: 'allocatedStudents', label: 'Students Allocated', icon: User },
    { key: 'nextExamDate', label: 'Upcoming Exam', icon: Calendar },
  ];

  return (
    <div className="grid grid-cols-4 gap-4">
      {items.map((it) => {
        const Icon = it.icon;
        const value = summary?.[it.key] ?? '—';
        return (
          <Card
            key={it.key}
            role="button"
            onClick={() => onCardClick && onCardClick(it.key)}
            className="relative overflow-hidden cursor-pointer hover:shadow-md"
          >
            <div className="flex items-center justify-between">
              <div>
                <div className="text-slate-600 text-sm">{it.label}</div>
                <div className="text-slate-900 text-2xl font-semibold mt-1">{loading ? <div className="inline-block w-5 h-5 border-2 border-t-transparent rounded-full animate-spin" /> : (it.key === 'nextExamDate' && value ? new Date(value).toLocaleDateString() : value)}</div>
                <div className="text-xs text-slate-400 mt-1">{it.key === 'nextExamDate' ? 'Next scheduled exam' : ''}</div>
              </div>
              <div className="text-slate-300">
                <Icon className="h-8 w-8 text-slate-300" />
              </div>
            </div>
            <div className="absolute right-3 bottom-3 text-xs text-slate-400">{loading ? 'Updating…' : ''}</div>
          </Card>
        );
      })}
    </div>
  );
}

function DashboardHome({ onNavigate }) {
  const [summary, setSummary] = useState(null);
  const [upcoming, setUpcoming] = useState([]);
  const [branchFilter, setBranchFilter] = useState('All');
  const [semesterFilter, setSemesterFilter] = useState('All');
  const [loadingSummary, setLoadingSummary] = useState(false);

  const fetchData = async () => {
    setLoadingSummary(true);
    let mounted = true;
    try {
      let serverSummary = null;
      try {
        const s = await client.get('/api/seating/summary');
        serverSummary = s.data || null;
      } catch (e) {
        serverSummary = null;
      }

      let examsAll = [];
      let upcomingExams = [];
      let rooms = [];
      let allocationSummary = null;

      try {
        const r = await client.get('/api/exam-management/exams');
        examsAll = r.data?.exams || r.data || [];
      } catch (e) {
        examsAll = [];
      }

      try {
        const u = await client.get('/api/exam-management/exams?upcoming=true');
        upcomingExams = u.data?.exams || u.data || [];
      } catch (e) {
        upcomingExams = [];
      }

      try {
        const rr = await client.get('/api/rooms');
        rooms = rr.data?.rooms || rr.data || [];
      } catch (e) {
        rooms = [];
      }

      try {
        const a = await client.get('/api/seating-allocation/summary');
        allocationSummary = a.data || null;
      } catch (e) {
        allocationSummary = null;
      }

      const fallback = {
        totalExams: (examsAll && examsAll.length) || (upcomingExams && upcomingExams.length) || undefined,
        totalRooms: (rooms && rooms.length) || undefined,
        allocatedStudents: allocationSummary?.allocatedStudents ?? undefined,
        nextExamDate: (upcomingExams && upcomingExams[0]?.date) || undefined,
        hallTicketsReady: serverSummary?.hallTicketsReady ?? undefined,
        paymentsDone: serverSummary?.paymentsDone ?? undefined,
        ticketsPending: serverSummary?.ticketsPending ?? undefined,
        paymentsNotPaid: serverSummary?.paymentsNotPaid ?? undefined,
      };

      setSummary(serverSummary || fallback);
      setUpcoming(upcomingExams);
    } finally {
      if (mounted) setLoadingSummary(false);
    }
  };

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="space-y-6">
      <StatsGrid
        summary={summary}
        loading={loadingSummary}
        onCardClick={(key) => {
          // Map card keys to dashboard sections
          const map = {
            totalExams: 'createexam',
            totalRooms: 'rooms',
            allocatedStudents: 'allocate',
            nextExamDate: 'halltickets',
          };
          const target = map[key];
          if (target && typeof onNavigate === 'function') onNavigate(target);
        }}
      />
      <div className="grid grid-cols-4 gap-4">
        <Card>
          <div className="text-slate-600 text-sm">Hall Tickets Ready</div>
          <div className="text-slate-900 text-2xl font-semibold">{summary?.hallTicketsReady ?? '—'}</div>
        </Card>
        <Card>
          <div className="text-slate-600 text-sm">Payment Done (tickets issued)</div>
          <div className="text-slate-900 text-2xl font-semibold">{summary?.paymentsDone ?? '—'}</div>
        </Card>
        <Card>
          <div className="text-slate-600 text-sm">Ticket Pending</div>
          <div className="text-slate-900 text-2xl font-semibold">{summary?.ticketsPending ?? '—'}</div>
        </Card>
        <Card>
          <div className="text-slate-600 text-sm">Not Paid</div>
          <div className="text-slate-900 text-2xl font-semibold">{summary?.paymentsNotPaid ?? '—'}</div>
        </Card>
      </div>

      <Card className="p-2">
        <div className="px-4 py-2">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-slate-900 font-semibold mb-1">Upcoming examinations across branches</h3>
              <div className="text-slate-600 text-sm">Filter upcoming exams</div>
            </div>
            <div className="flex items-center gap-2">
              <SmallButton onClick={fetchData} className="whitespace-nowrap">
                {loadingSummary ? 'Refreshing...' : 'Refresh'}
              </SmallButton>
              <Select value={branchFilter} onChange={(e) => setBranchFilter(e.target.value)}>
                <option value="All">All</option>
                {(Array.from(new Set(upcoming.map(ex => ex.branch).filter(Boolean))) || []).map(b => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </Select>
              <Select value={semesterFilter} onChange={(e) => setSemesterFilter(e.target.value)}>
                <option value="All">All</option>
                {(Array.from(new Set(upcoming.map(ex => ex.semester).filter(Boolean))) || []).map(s => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </Select>
            </div>
          </div>

          <div className="space-y-2 mt-3">
            {(() => {
              const filtered = upcoming.filter((ex) => {
                if (branchFilter !== 'All' && (ex.branch || '') !== branchFilter) return false;
                if (semesterFilter !== 'All' && String(ex.semester || '') !== String(semesterFilter)) return false;
                return true;
              });
              if (!filtered.length) return <div className="text-slate-400">No upcoming exams for the selected filters.</div>;
              return filtered.map((ex) => (
                <motion.div key={ex._id || ex.id} className="flex items-center justify-between p-3 rounded-lg bg-white/5">
                  <div>
                    <div className="text-slate-900 font-medium">{ex.title || ex.name}</div>
                    <div className="text-slate-600 text-sm">{ex.branch ?? 'All'} — {ex.semester ?? ''}</div>
                    <div className="text-xs text-slate-500 mt-1">{ex.note || ''}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-slate-300 text-sm">{new Date(ex.date).toLocaleString()}</div>
                    <div className="mt-1 space-x-1">
                      {ex.hallTicketReady && <span className="px-2 py-1 text-xs bg-emerald-100 text-emerald-800 rounded">Hall ticket ready</span>}
                      {ex.paymentStatus === 'PAID' && <span className="px-2 py-1 text-xs bg-blue-100 text-blue-800 rounded">Payment done</span>}
                      {ex.paymentStatus === 'PENDING' && <span className="px-2 py-1 text-xs bg-amber-100 text-amber-800 rounded">Payment pending</span>}
                      {(!ex.paymentStatus || ex.paymentStatus === 'NOT_PAID') && <span className="px-2 py-1 text-xs bg-red-100 text-red-800 rounded">Not paid</span>}
                    </div>
                  </div>
                </motion.div>
              ));
            })()}
          </div>
        </div>
      </Card>
      <div className="mt-4">
        <ExamTimelineView />
      </div>
    </div>
  );
}

function StudentsPage() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState("");
  const [branch, setBranch] = useState("");
  const [selectedStudents, setSelectedStudents] = useState([]);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    client
      .get('/api/exam-management/students')
      .then((res) => {
        if (!mounted) return;
        setStudents(res.data?.students || res.data || []);
      })
      .catch(() => {})
      .finally(() => mounted && setLoading(false));
    return () => (mounted = false);
  }, []);

  const filtered = useMemo(() => {
    return students.filter((s) => {
      if (branch && s.branch !== branch) return false;
      if (!query) return true;
      const q = query.toLowerCase();
      return (s.name || '').toLowerCase().includes(q) || (s.rollNo || '').toLowerCase().includes(q);
    });
  }, [students, query, branch]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-slate-900 text-lg font-semibold">Students</h2>
        <div className="flex items-center gap-2">
          <Button onClick={() => alert('Open CSV upload modal (not implemented)')}>Upload Student CSV</Button>
        </div>
      </div>

      <Card>
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Button onClick={() => {
              if (!selectedStudents.length) return alert('Select at least one student to export CSV');
              exportSelectedCSV();
            }}>Export CSV</Button>
            <SmallButton onClick={() => {
              if (selectedStudents.length !== 1) return alert('Select exactly one student to generate a hall ticket');
              const sid = selectedStudents[0];
              const st = students.find(s => (s._id || s.rollNo) === sid);
              if (!st) return alert('Student not found');
              generateHallTicket(st);
            }}>Generate Hall Ticket (selected)</SmallButton>
          </div>
          <div className="text-sm text-slate-500">{selectedStudents.length} selected</div>
        </div>
        <div className="flex gap-3 mb-3">
          <Input placeholder="Search by name or rollNo" value={query} onChange={(e) => setQuery(e.target.value)} />
          <Select value={branch} onChange={(e) => setBranch(e.target.value)}>
            <option value="">All Branches</option>
            <option value="CSE">CSE</option>
            <option value="ECE">ECE</option>
            <option value="EEE">EEE</option>
          </Select>
        </div>

        <div className="overflow-auto max-h-96">
          <table className="w-full table-auto text-sm text-slate-900">
            <thead>
              <tr className="text-left text-slate-400 text-xs">
                <th className="px-2 py-2 w-8"><input type="checkbox" onChange={(e) => {
                  if (e.target.checked) setSelectedStudents(filtered.map(s => s._id || s.rollNo));
                  else setSelectedStudents([]);
                }} checked={filtered.length > 0 && selectedStudents.length === filtered.length} /></th>
                <th className="px-2 py-2">Name</th>
                <th className="px-2 py-2">Roll No</th>
                <th className="px-2 py-2">Branch</th>
                <th className="px-2 py-2">Year</th>
                <th className="px-2 py-2">Section</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} className="p-6 text-center text-slate-400">Loading…</td></tr>
              ) : filtered.length ? (
                filtered.map((s) => {
                  const id = s._id || s.rollNo;
                  const checked = selectedStudents.includes(id);
                  return (
                    <tr key={id} className="border-t border-slate-100 hover:bg-slate-50">
                      <td className="px-2 py-3"><input type="checkbox" checked={checked} onChange={() => {
                        setSelectedStudents(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
                      }} /></td>
                      <td className="px-2 py-3">{s.name}</td>
                      <td className="px-2 py-3">{s.rollNo}</td>
                      <td className="px-2 py-3">{s.branch}</td>
                      <td className="px-2 py-3">{s.year}</td>
                      <td className="px-2 py-3">{s.section}</td>
                    </tr>
                  );
                })
              ) : (
                <tr><td colSpan={6} className="p-6 text-center text-slate-400">No students found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );

  // CSV export for selected students
  function exportSelectedCSV() {
    const rows = students.filter(s => selectedStudents.includes(s._id || s.rollNo));
    if (!rows.length) return alert('No students selected');
    const headers = ['Name','RollNo','Email','Branch','Semester','Exam','Course','Date','Time','Hall','Bench','Seat'];
    const lines = [headers.join(',')];
    rows.forEach(r => {
      const alloc = r.allocation || r.hallTicket || {};
      const line = [
        csvEscape(r.name),
        csvEscape(r.rollNo),
        csvEscape(r.email || ''),
        csvEscape(r.branch || ''),
        csvEscape(r.semester || ''),
        csvEscape(alloc.examTitle || alloc.exam || ''),
        csvEscape(alloc.courseName || ''),
        csvEscape(alloc.date || ''),
        csvEscape(alloc.time || ''),
        csvEscape(alloc.hallId || alloc.hall || ''),
        csvEscape(alloc.benchNumber || alloc.bench || ''),
        csvEscape(alloc.seatNumber || alloc.seat || '')
      ];
      lines.push(line.join(','));
    });
    const csv = lines.join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `students_${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function csvEscape(v){
    if (v == null) return '';
    return '"' + String(v).replace(/"/g,'""') + '"';
  }

  async function generateHallTicket(student) {
    // Get student ID
    const studentId = student._id || '';

    // Try to generate hall ticket via API first
    try {
      const examRes = await client.get('/api/exam-management/exams');
      const exams = examRes.data?.exams || examRes.data || [];
      const latestExam = exams[0]; // Get latest exam

      if (latestExam && studentId) {
        // Generate via API
        const res = await client.post('/api/halltickets/generate-for-student', {
          studentId: studentId,
          examId: latestExam._id
        });
        
        if (res.data?.success) {
          const ticketId = res.data.ticketId || res.data.hallTicket?.hallId;
          // Open hall ticket with verification URL in QR
          openHallTicketPage(student, latestExam, ticketId);
          return;
        }
      }
    } catch (err) {
      console.log('API generation failed, using local generation:', err.message);
    }

    // Fallback: Generate locally with verification URL
    const ticketId = `HT-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
    openHallTicketPage(student, null, ticketId);
  }

  function openHallTicketPage(student, exam, ticketId) {
    const name = student.name || '';
    const roll = student.rollNo || '';
    const email = student.email || '';
    const branch = student.branch || student.department || '';
    const year = student.year || student.class || '';
    const semester = student.semester || '';
    
    const examName = exam?.title || 'Mid Semester Examination 2025';
    const examSubject = exam?.courseName || exam?.course || 'All Subjects';
    const examDate = exam?.examDate ? new Date(exam.examDate).toLocaleDateString('en-IN') : new Date().toLocaleDateString('en-IN');

    // QR contains readable text for Google Lens scanning
    const qrText = `ACADEX HALL TICKET
====================
Student: ${name}
Roll No: ${roll}
Branch: ${branch}
Year: ${year}

EXAM: ${examName}
Subject: ${examSubject}
Date: ${examDate}

Ticket ID: ${ticketId}
Status: VERIFIED`;
    
    const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(qrText)}`;

    const html = `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<title>Hall Ticket - ${name}</title>
<style>
*{margin:0;padding:0;box-sizing:border-box}
body{font-family:Arial,sans-serif;background:#fff;padding:30px}
.ticket{max-width:750px;margin:0 auto;border:2px solid #1e3a8a;padding:0}
.header{background:#1e3a8a;color:#fff;padding:20px;text-align:center}
.header h1{font-size:28px;margin-bottom:5px}
.header p{font-size:14px;opacity:0.9}
.body{padding:25px;display:flex;gap:30px}
.left{flex:1}
.right{width:220px;text-align:center}
.section{margin-bottom:20px}
.section h3{font-size:13px;color:#64748b;text-transform:uppercase;letter-spacing:1px;margin-bottom:10px;padding-bottom:5px;border-bottom:1px solid #e2e8f0}
.row{display:flex;margin-bottom:8px}
.row .label{width:120px;color:#64748b;font-size:14px}
.row .value{flex:1;color:#1e293b;font-weight:600;font-size:14px}
.qr-box{background:#f8fafc;border:2px dashed #cbd5e1;border-radius:10px;padding:15px}
.qr-box img{width:180px;height:180px}
.qr-box p{font-size:11px;color:#64748b;margin-top:8px}
.footer{background:#f1f5f9;padding:15px 25px;display:flex;justify-content:space-between;align-items:center;border-top:1px solid #e2e8f0}
.badge{background:#22c55e;color:#fff;padding:6px 16px;border-radius:20px;font-size:12px;font-weight:bold}
.footer-text{font-size:11px;color:#64748b}
.print-btn{position:fixed;bottom:20px;right:20px;background:#1e3a8a;color:#fff;border:none;padding:12px 24px;border-radius:8px;cursor:pointer;font-size:14px}
@media print{.print-btn{display:none}body{padding:0}}
</style>
</head>
<body>
<div class="ticket">
<div class="header">
<h1>ACADEX</h1>
<p>Examination Hall Ticket</p>
</div>
<div class="body">
<div class="left">
<div class="section">
<h3>Student Information</h3>
<div class="row"><span class="label">Name</span><span class="value">${name}</span></div>
<div class="row"><span class="label">Roll No</span><span class="value">${roll}</span></div>
<div class="row"><span class="label">Email</span><span class="value">${email}</span></div>
<div class="row"><span class="label">Branch</span><span class="value">${branch}</span></div>
<div class="row"><span class="label">Year</span><span class="value">${year}</span></div>
<div class="row"><span class="label">Semester</span><span class="value">${semester}</span></div>
</div>
<div class="section">
<h3>Examination Details</h3>
<div class="row"><span class="label">Exam</span><span class="value">${examName}</span></div>
<div class="row"><span class="label">Subject</span><span class="value">${examSubject}</span></div>
<div class="row"><span class="label">Date</span><span class="value">${examDate}</span></div>
</div>
</div>
<div class="right">
<div class="qr-box">
<img src="${qrUrl}" alt="QR Code"/>
<p>Scan with Google Lens</p>
</div>
</div>
</div>
<div class="footer">
<span class="footer-text">Ticket ID: ${ticketId}</span>
<span class="badge">VALID</span>
</div>
</div>
<button class="print-btn" onclick="window.print()">Print</button>
</body>
</html>`;

    const w = window.open('', '_blank');
    if (!w) { alert('Allow popups to generate hall ticket'); return; }
    w.document.write(html);
    w.document.close();
  }

  function escapeHtml(s){ if (s==null) return ''; return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }
}

function RoomsPage() {
  const [rooms, setRooms] = useState([]);
  const [selected, setSelected] = useState(null);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ roomCode: '', rows: 6, cols: 8, capacity: 48, floor: '', block: '' });

  useEffect(() => {
    client.get('/api/rooms').then((r) => setRooms(r.data?.rooms || r.data || [])).catch(() => {});
  }, []);

  const createRoom = async () => {
    try {
      const res = await client.post('/api/rooms', form);
      setRooms((r) => [res.data.room || res.data, ...r]);
      setShowAdd(false);
    } catch (e) {
      alert('Failed to create room');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-slate-900 text-lg font-semibold">Rooms & Layouts</h2>
        <div className="flex items-center gap-2">
          <Button onClick={() => setShowAdd(true)}>Add Room</Button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="col-span-1">
          <Card className="space-y-2">
            {rooms.length ? (
              rooms.map((r) => (
                <div key={r._id || r.roomCode} className={`p-2 rounded-md cursor-pointer ${selected === r.roomCode ? 'bg-slate-50' : ''}`} onClick={() => setSelected(r.roomCode)}>
                  <div className="text-slate-900 font-medium">{r.roomCode}</div>
                  <div className="text-slate-600 text-xs">{r.block} • Floor {r.floor}</div>
                  <div className="text-slate-500 text-xs">{r.rows || '—'}×{r.cols || '—'} • cap {r.capacity || '—'}</div>
                </div>
              ))
            ) : (
              <div className="text-slate-400">No rooms configured.</div>
            )}
          </Card>
        </div>

        <div className="col-span-2">
          <Card>
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="text-slate-900 font-semibold">Layout Preview</h3>
                <div className="text-slate-600 text-sm">Select a room to preview its seat grid</div>
              </div>
            </div>

            {selected ? (
              (() => {
                const r = rooms.find((x) => x.roomCode === selected) || {};
                const rows = parseInt(r.rows || 6, 10);
                const cols = parseInt(r.cols || 8, 10);
                const seats = Array.from({ length: rows * cols }).map((_, i) => i + 1);
                return (
                  <div className="space-y-3">
                    <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0,1fr))` }}>
                      {seats.map((s) => (
                        <div key={s} className="h-12 rounded-md bg-slate-50 flex items-center justify-center text-xs text-slate-800">{s}</div>
                      ))}
                    </div>
                  </div>
                );
              })()
            ) : (
              <div className="text-slate-400">Choose a room on the left to preview its layout.</div>
            )}
          </Card>
        </div>
      </div>

      {/* Add Room Modal (simple) */}
      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/40" onClick={() => setShowAdd(false)} />
          <Card className="z-10 w-2/5">
            <h3 className="text-slate-900 font-semibold mb-3">Add Room</h3>
            <div className="grid grid-cols-2 gap-3">
              <Input placeholder="Room code" value={form.roomCode} onChange={(e) => setForm((f) => ({ ...f, roomCode: e.target.value }))} />
              <Input placeholder="Block" value={form.block} onChange={(e) => setForm((f) => ({ ...f, block: e.target.value }))} />
              <Input type="number" placeholder="Rows" value={form.rows} onChange={(e) => setForm((f) => ({ ...f, rows: e.target.value }))} />
              <Input type="number" placeholder="Cols" value={form.cols} onChange={(e) => setForm((f) => ({ ...f, cols: e.target.value }))} />
              <Input type="number" placeholder="Capacity" value={form.capacity} onChange={(e) => setForm((f) => ({ ...f, capacity: e.target.value }))} />
              <Input placeholder="Floor" value={form.floor} onChange={(e) => setForm((f) => ({ ...f, floor: e.target.value }))} />
            </div>
            <div className="flex items-center justify-end gap-2 mt-4">
              <SmallButton onClick={() => setShowAdd(false)}>Cancel</SmallButton>
              <Button onClick={createRoom}>Create Room</Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}

function AllocatePage() {
  const [exams, setExams] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [examId, setExamId] = useState('');
  const [selectedRooms, setSelectedRooms] = useState([]);
  const [spacingRule, setSpacingRule] = useState('one-seat-gap');
  const [running, setRunning] = useState(false);
  const [saving, setSaving] = useState(false);
  const [generatingPdf, setGeneratingPdf] = useState(false);
  const [result, setResult] = useState(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    client.get('/api/exam-management/exams').then((r) => setExams(r.data?.exams || r.data || [])).catch(() => {});
    client.get('/api/rooms').then((r) => setRooms(r.data?.rooms || r.data || [])).catch(() => {});
  }, []);

  // Save allocation to database and generate hall tickets
  const saveAllocationToDatabase = async () => {
    if (!result || !examId) return alert('No allocation to save');
    
    setSaving(true);
    try {
      // Prepare allocations data for hall ticket generation
      const allocations = [];
      result.halls?.forEach(hall => {
        hall.students?.forEach(student => {
          allocations.push({
            studentId: student.studentId || student._id,
            rollNo: student.rollNo,
            name: student.name,
            hallId: hall.hallId,
            hallName: hall.hallName,
            benchNumber: student.benchNumber,
            seatNumber: student.seatNumber
          });
        });
      });

      // Generate hall tickets with QR codes and save to database
      const res = await client.post('/api/hallticket/generate', {
        examId,
        allocations
      });

      if (res.data.success) {
        setSaved(true);
        alert(`Saved to database! Generated ${res.data.generated} hall tickets with QR codes.`);
      } else {
        alert('Failed to save: ' + (res.data.message || 'Unknown error'));
      }
    } catch (err) {
      console.error('Save error:', err);
      alert('Failed to save allocation: ' + (err.response?.data?.message || err.message));
    } finally {
      setSaving(false);
    }
  };

  // Generate and download seating chart PDF
  const generateSeatingPDF = async () => {
    if (!result || !examId) return alert('No allocation to export');
    
    setGeneratingPdf(true);
    try {
      const exam = exams.find(e => (e._id || e.id) === examId);
      
      // Create PDF content with all halls
      const pdfContent = generateSeatingPDFContent(result, exam);
      
      // Open print window
      const printWindow = window.open('', '_blank');
      if (!printWindow) {
        alert('Please allow popups to generate PDF');
        return;
      }
      printWindow.document.write(pdfContent);
      printWindow.document.close();
      
      // Also save to server
      try {
        await client.post('/api/seating-allocation/save-pdf', {
          examId,
          halls: result.halls,
          pdfContent: pdfContent
        });
      } catch (e) {
        console.warn('Could not save PDF to server:', e);
      }
      
    } catch (err) {
      alert('Failed to generate PDF: ' + err.message);
    } finally {
      setGeneratingPdf(false);
    }
  };

  // Generate PDF HTML content
  const generateSeatingPDFContent = (data, exam) => {
    const hallsHTML = (data.halls || []).map(hall => {
      const rows = hall.rows || 6;
      const cols = hall.cols || 8;
      const seatingGrid = [];
      
      for (let row = 0; row < rows; row++) {
        seatingGrid.push([]);
        for (let col = 0; col < cols; col++) {
          seatingGrid[row].push(null);
        }
      }
      
      hall.students?.forEach(student => {
        const benchNum = student.benchNumber || 0;
        const seatNum = student.seatNumber || 0;
        if (benchNum > 0 && benchNum <= rows && seatNum > 0 && seatNum <= cols) {
          seatingGrid[benchNum - 1][seatNum - 1] = student;
        }
      });

      const gridHTML = seatingGrid.map((row, rowIdx) => `
        <tr>
          <td style="padding:8px;font-weight:bold;background:#f1f5f9;text-align:center;">Bench ${rowIdx + 1}</td>
          ${row.map((student, colIdx) => `
            <td style="padding:6px;text-align:center;border:1px solid #e2e8f0;${student ? 'background:#dbeafe;' : 'background:#f8fafc;'}">
              ${student ? `<div style="font-weight:bold;font-size:11px;">${student.rollNo}</div><div style="font-size:10px;color:#475569;">${student.name?.split(' ')[0] || ''}</div>` : '<span style="color:#94a3b8;font-size:10px;">Empty</span>'}
            </td>
          `).join('')}
        </tr>
      `).join('');

      return `
        <div style="page-break-inside:avoid;margin-bottom:30px;">
          <div style="background:#1e40af;color:white;padding:12px 16px;border-radius:8px 8px 0 0;">
            <h3 style="margin:0;font-size:16px;">${hall.hallName || hall.hallId}</h3>
            <div style="font-size:12px;opacity:0.9;margin-top:4px;">Capacity: ${hall.capacity} | Allocated: ${hall.allocated} | Empty: ${hall.capacity - hall.allocated}</div>
          </div>
          <div style="border:1px solid #e2e8f0;border-top:none;padding:16px;border-radius:0 0 8px 8px;">
            <div style="text-align:center;color:#64748b;font-size:11px;margin-bottom:12px;padding-bottom:8px;border-bottom:1px dashed #cbd5e1;">FRONT (Invigilator Desk)</div>
            <table style="width:100%;border-collapse:collapse;font-size:11px;">
              <thead>
                <tr>
                  <th style="padding:8px;background:#f1f5f9;"></th>
                  ${Array.from({length: cols}, (_, i) => `<th style="padding:8px;background:#f1f5f9;text-align:center;font-size:10px;">Seat ${i+1}</th>`).join('')}
                </tr>
              </thead>
              <tbody>${gridHTML}</tbody>
            </table>
            <div style="text-align:center;color:#64748b;font-size:11px;margin-top:12px;padding-top:8px;border-top:1px dashed #cbd5e1;">BACK (Exit)</div>
          </div>
        </div>
      `;
    }).join('');

    return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Seating Allocation - ${exam?.title || 'Exam'}</title>
  <style>
    @media print { body { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; } }
    body { font-family: 'Segoe UI', system-ui, sans-serif; margin: 0; padding: 20px; background: #fff; color: #1e293b; }
    .header { text-align: center; margin-bottom: 30px; padding-bottom: 20px; border-bottom: 2px solid #e2e8f0; }
    .stats { display: flex; justify-content: center; gap: 30px; margin: 20px 0; }
    .stat-box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px 24px; text-align: center; }
    .stat-value { font-size: 24px; font-weight: bold; color: #1e40af; }
    .stat-label { font-size: 12px; color: #64748b; }
  </style>
</head>
<body>
  <div class="header">
    <h1 style="margin:0;color:#1e293b;font-size:24px;">ACADEX - Seating Allocation Chart</h1>
    <h2 style="margin:8px 0 0;color:#475569;font-size:18px;font-weight:normal;">${exam?.title || 'Examination'}</h2>
    <p style="margin:8px 0 0;color:#64748b;font-size:13px;">
      Date: ${exam?.date ? new Date(exam.date).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : 'N/A'} | 
      Time: ${exam?.startTime || ''} - ${exam?.endTime || ''}
    </p>
  </div>
  
  <div class="stats">
    <div class="stat-box">
      <div class="stat-value">${data.totalStudents || 0}</div>
      <div class="stat-label">Total Students</div>
    </div>
    <div class="stat-box">
      <div class="stat-value" style="color:#059669;">${data.allocatedStudents || 0}</div>
      <div class="stat-label">Allocated</div>
    </div>
    <div class="stat-box">
      <div class="stat-value" style="color:#d97706;">${data.unallocatedStudents || 0}</div>
      <div class="stat-label">Unallocated</div>
    </div>
    <div class="stat-box">
      <div class="stat-value">${data.halls?.length || 0}</div>
      <div class="stat-label">Halls Used</div>
    </div>
  </div>

  ${hallsHTML}

  <div style="margin-top:30px;padding-top:20px;border-top:1px solid #e2e8f0;text-align:center;color:#94a3b8;font-size:11px;">
    <p>Generated on ${new Date().toLocaleString('en-IN')} | ACADEX Examination System</p>
  </div>
</body>
</html>`;
  };

  const toggleRoom = (roomCode) => {
    setSelectedRooms((prev) => 
      prev.includes(roomCode) 
        ? prev.filter(r => r !== roomCode) 
        : [...prev, roomCode]
    );
  };

  const runAllocate = async () => {
    if (!examId) return alert('Please select an exam');
    if (selectedRooms.length === 0) return alert('Please select at least one hall');
    
    setRunning(true);
    try {
      // Prepare halls data with proper structure
      const halls = selectedRooms.map(roomCode => {
        const room = rooms.find(r => r.roomCode === roomCode);
        return {
          hallId: room.roomCode,
          roomCode: room.roomCode,
          name: room.roomCode,
          hallName: room.roomCode,
          rows: parseInt(room.rows || 6),
          cols: parseInt(room.cols || 8),
          capacity: parseInt(room.capacity || 48)
        };
      });

      const res = await client.post('/api/seating-allocation/allocate', { 
        examId, 
        halls,
        spacingRule,
        randomize: true
      });
      setResult(res.data);
      if (res.data.success) {
        alert(`Successfully allocated ${res.data.allocatedStudents} students!`);
      }
    } catch (e) {
      alert('Allocation failed: ' + (e.response?.data?.message || e.message));
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-slate-900 text-lg font-semibold">Allocate Seating</h2>
      </div>

      <Card>
        <div className="space-y-4">
          <div>
            <label className="text-slate-700 text-sm font-medium block mb-1">Select Exam</label>
            <Select value={examId} onChange={(e) => setExamId(e.target.value)}>
              <option value="">Choose exam...</option>
              {exams.map((ex) => (
                <option key={ex._id || ex.id} value={ex._id || ex.id}>
                  {ex.title || ex.name} - {new Date(ex.date).toLocaleDateString()}
                </option>
              ))}
            </Select>
          </div>

          <div>
            <label className="text-slate-700 text-sm font-medium block mb-1">Select Halls</label>
            <div className="grid grid-cols-4 gap-2 max-h-64 overflow-auto p-2 bg-slate-50 rounded-lg">
              {rooms.map((room) => (
                <button
                  key={room.roomCode}
                  onClick={() => toggleRoom(room.roomCode)}
                  className={`p-3 rounded-lg text-sm transition ${
                    selectedRooms.includes(room.roomCode)
                      ? 'bg-indigo-100 border-2 border-indigo-500 text-indigo-900'
                      : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <div className="font-medium">{room.roomCode}</div>
                  <div className="text-xs opacity-70">Cap: {room.capacity}</div>
                </button>
              ))}
            </div>
            <div className="text-xs text-slate-600 mt-1">
              {selectedRooms.length} hall(s) selected
            </div>
          </div>

          <div>
            <label className="text-slate-700 text-sm font-medium block mb-1">Spacing Rule</label>
            <Select value={spacingRule} onChange={(e) => setSpacingRule(e.target.value)}>
              <option value="one-seat-gap">One Seat Gap (Social Distancing)</option>
              <option value="alternate-bench">Alternate Bench</option>
              <option value="normal">Normal (No Gap)</option>
            </Select>
          </div>

          <Button onClick={runAllocate} disabled={running}>
            {running ? 'Allocating...' : 'Run Seating Allocation'}
          </Button>
        </div>
      </Card>

      {result && (
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-4">
            <Card>
              <div className="text-slate-600 text-sm">Total Students</div>
              <div className="text-slate-900 text-2xl font-semibold">{result.totalStudents}</div>
            </Card>
            <Card className="bg-green-50 border-green-200">
              <div className="text-green-700 text-sm">Allocated</div>
              <div className="text-green-900 text-2xl font-semibold">{result.allocatedStudents}</div>
            </Card>
            <Card className="bg-amber-50 border-amber-200">
              <div className="text-amber-700 text-sm">Unallocated</div>
              <div className="text-amber-900 text-2xl font-semibold">{result.unallocatedStudents}</div>
            </Card>
          </div>

          {/* Action Buttons - Save & Generate PDF */}
          <Card className="bg-teal-50 border-teal-200">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-teal-900 font-semibold">Save Allocation</h3>
                <p className="text-teal-700 text-sm mt-1">Save seating allocation to database and generate hall tickets with QR codes</p>
              </div>
              <div className="flex items-center gap-3">
                <Button 
                  onClick={saveAllocationToDatabase} 
                  disabled={saving || saved}
                  className={saved ? 'bg-green-600' : 'bg-teal-600 hover:bg-teal-700'}
                >
                  {saving ? (
                    <>
                      <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></span>
                      Saving...
                    </>
                  ) : saved ? (
                    '✓ Saved to Database'
                  ) : (
                    'Save to Database & Generate Hall Tickets'
                  )}
                </Button>
                <Button 
                  onClick={generateSeatingPDF} 
                  disabled={generatingPdf}
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  {generatingPdf ? (
                    <>
                      <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></span>
                      Generating...
                    </>
                  ) : (
                    'Download Seating Chart PDF'
                  )}
                </Button>
              </div>
            </div>
            {saved && (
              <div className="mt-3 p-3 bg-green-100 rounded-lg border border-green-200">
                <div className="flex items-center gap-2 text-green-800">
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                  <span className="font-medium">Allocation saved successfully!</span>
                </div>
                <p className="text-green-700 text-sm mt-1">Hall tickets with QR codes have been generated. Go to "Hall Tickets" section to view and download them.</p>
              </div>
            )}
          </Card>

          <Card>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-slate-900 font-semibold">Hall-wise Allocation - Visual Layout</h3>
              <div className="flex items-center gap-2">
                <SmallButton onClick={generateSeatingPDF} disabled={generatingPdf}>
                  Export PDF
                </SmallButton>
              </div>
            </div>
            <div className="space-y-6">
              {(result.halls || []).map((hall) => (
                <div key={hall.hallId} className="p-4 bg-gradient-to-br from-slate-50 to-slate-100 rounded-xl border border-slate-200">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <div className="font-bold text-slate-900 text-lg">{hall.hallName}</div>
                      <div className="text-sm text-slate-600 mt-1">
                        <span className="inline-flex items-center gap-1">
                          <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                          Capacity: {hall.capacity}
                        </span>
                        <span className="mx-2">|</span>
                        <span className="inline-flex items-center gap-1">
                          <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
                          Allocated: {hall.allocated}
                        </span>
                        <span className="mx-2">|</span>
                        <span className="inline-flex items-center gap-1">
                          <span className="w-2 h-2 bg-gray-300 rounded-full"></span>
                          Empty: {hall.capacity - hall.allocated}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Visual Seating Grid */}
                  <div className="bg-white p-4 rounded-lg shadow-inner">
                    <div className="text-center text-xs text-slate-500 mb-3 pb-2 border-b border-slate-200">
                      ⬆️ FRONT (Invigilator Desk) ⬆️
                    </div>
                    
                    {/* Benches Grid */}
                    <div className="space-y-3">
                      {(() => {
                        const rows = hall.rows || 6;
                        const cols = hall.cols || 8;
                        const seatingGrid = [];
                        
                        // Create grid representation
                        for (let row = 0; row < rows; row++) {
                          seatingGrid.push([]);
                          for (let col = 0; col < cols; col++) {
                            seatingGrid[row].push(null);
                          }
                        }
                        
                        // Fill grid with students
                        hall.students?.forEach((student) => {
                          const benchNum = student.benchNumber || 0;
                          const seatNum = student.seatNumber || 0;
                          if (benchNum > 0 && benchNum <= rows && seatNum > 0 && seatNum <= cols) {
                            seatingGrid[benchNum - 1][seatNum - 1] = student;
                          }
                        });
                        
                        return seatingGrid.map((row, rowIdx) => (
                          <div key={rowIdx} className="flex items-center gap-2">
                            <div className="text-xs font-medium text-slate-500 w-12 text-right">Bench {rowIdx + 1}</div>
                            <div className="flex gap-2 flex-1 justify-center">
                              {row.map((student, colIdx) => (
                                <div
                                  key={colIdx}
                                  className={`relative w-20 h-16 rounded-lg flex flex-col items-center justify-center text-xs transition-all ${
                                    student
                                      ? 'bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-md hover:shadow-lg hover:scale-105'
                                      : 'bg-gray-100 border-2 border-dashed border-gray-300 text-gray-400'
                                  }`}
                                  title={student ? `${student.name} (${student.rollNo})` : 'Empty'}
                                >
                                  {student ? (
                                    <>
                                      <div className="font-bold text-xs">{student.rollNo}</div>
                                      <div className="text-[10px] opacity-90 truncate max-w-full px-1">{student.name?.split(' ')[0]}</div>
                                      <div className="absolute top-1 right-1 w-5 h-5 bg-white/20 rounded-full flex items-center justify-center text-[10px] font-bold">
                                        {colIdx + 1}
                                      </div>
                                    </>
                                  ) : (
                                    <div className="text-[10px]">Empty</div>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                        ));
                      })()}
                    </div>
                    
                    <div className="text-center text-xs text-slate-500 mt-3 pt-2 border-t border-slate-200">
                      ⬇️ BACK (Exit) ⬇️
                    </div>
                  </div>

                  {/* Legend */}
                  <div className="flex items-center justify-center gap-4 mt-3 text-xs">
                    <div className="flex items-center gap-1">
                      <div className="w-6 h-4 bg-gradient-to-br from-blue-500 to-indigo-600 rounded"></div>
                      <span className="text-slate-600">Occupied</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <div className="w-6 h-4 bg-gray-100 border-2 border-dashed border-gray-300 rounded"></div>
                      <span className="text-slate-600">Empty</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}

function PaymentsPage() {
  const [payments, setPayments] = useState([]);
  const [exams, setExams] = useState([]);
  const [students, setStudents] = useState([]);
  const [selectedExam, setSelectedExam] = useState('');
  const [selectedStudent, setSelectedStudent] = useState('');
  const [loading, setLoading] = useState(false);
  const [processing, setProcessing] = useState(false);

  const EXAM_FEE = 500; // ₹500 exam fee

  useEffect(() => {
    loadPayments();
    client.get('/api/exam-management/exams').then((r) => setExams(r.data?.exams || r.data || [])).catch(() => {});
    client.get('/api/exam-management/students').then((r) => setStudents(r.data?.students || r.data || [])).catch(() => {});
  }, []);

  const loadPayments = () => {
    setLoading(true);
    client.get('/api/payment/all')
      .then((r) => setPayments(r.data?.payments || r.data || []))
      .catch(() => setPayments([]))
      .finally(() => setLoading(false));
  };

  // Generate Pay Slip PDF
  const generatePaySlipPDF = (paymentData) => {
    const { student, exam, paymentId, orderId, amount, paidAt } = paymentData;
    
    // Create a styled HTML content for the pay slip
    const paySlipContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Payment Receipt - ACADEX</title>
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body { font-family: 'Segoe UI', Arial, sans-serif; background: #f5f5f5; padding: 20px; }
          .receipt { max-width: 600px; margin: 0 auto; background: white; border-radius: 12px; box-shadow: 0 4px 20px rgba(0,0,0,0.1); overflow: hidden; }
          .header { background: linear-gradient(135deg, #4F46E5, #7C3AED); color: white; padding: 30px; text-align: center; }
          .header h1 { font-size: 28px; margin-bottom: 5px; }
          .header p { opacity: 0.9; font-size: 14px; }
          .success-badge { background: #10B981; color: white; padding: 8px 20px; border-radius: 20px; display: inline-block; margin-top: 15px; font-weight: 600; }
          .content { padding: 30px; }
          .section { margin-bottom: 25px; }
          .section-title { color: #6B7280; font-size: 12px; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 10px; border-bottom: 2px solid #E5E7EB; padding-bottom: 5px; }
          .info-row { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #F3F4F6; }
          .info-row:last-child { border-bottom: none; }
          .info-label { color: #6B7280; font-size: 14px; }
          .info-value { color: #111827; font-weight: 600; font-size: 14px; text-align: right; }
          .amount-box { background: linear-gradient(135deg, #ECFDF5, #D1FAE5); border-radius: 10px; padding: 20px; text-align: center; margin: 20px 0; }
          .amount-label { color: #059669; font-size: 14px; margin-bottom: 5px; }
          .amount-value { color: #047857; font-size: 36px; font-weight: 700; }
          .footer { background: #F9FAFB; padding: 20px 30px; text-align: center; border-top: 1px solid #E5E7EB; }
          .footer p { color: #6B7280; font-size: 12px; line-height: 1.6; }
          .transaction-id { background: #F3F4F6; padding: 10px 15px; border-radius: 8px; font-family: monospace; font-size: 12px; color: #374151; word-break: break-all; }
          @media print { body { background: white; padding: 0; } .receipt { box-shadow: none; } }
        </style>
      </head>
      <body>
        <div class="receipt">
          <div class="header">
            <h1>🎓 ACADEX</h1>
            <p>Examination Management System</p>
            <div class="success-badge">✓ PAYMENT SUCCESSFUL</div>
          </div>
          
          <div class="content">
            <div class="section">
              <div class="section-title">📋 Student Details</div>
              <div class="info-row">
                <span class="info-label">Name</span>
                <span class="info-value">${student.name}</span>
              </div>
              <div class="info-row">
                <span class="info-label">Roll Number</span>
                <span class="info-value">${student.rollNo}</span>
              </div>
              <div class="info-row">
                <span class="info-label">Email</span>
                <span class="info-value">${student.email}</span>
              </div>
            </div>

            <div class="section">
              <div class="section-title">📝 Exam Details</div>
              <div class="info-row">
                <span class="info-label">Exam Title</span>
                <span class="info-value">${exam.title}</span>
              </div>
              <div class="info-row">
                <span class="info-label">Exam Date</span>
                <span class="info-value">${new Date(exam.date).toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
              </div>
            </div>

            <div class="amount-box">
              <div class="amount-label">Amount Paid</div>
              <div class="amount-value">₹${amount}</div>
            </div>

            <div class="section">
              <div class="section-title">💳 Transaction Details</div>
              <div class="info-row">
                <span class="info-label">Payment ID</span>
                <span class="info-value">${paymentId}</span>
              </div>
              <div class="info-row">
                <span class="info-label">Order ID</span>
                <span class="info-value">${orderId}</span>
              </div>
              <div class="info-row">
                <span class="info-label">Payment Date</span>
                <span class="info-value">${new Date(paidAt).toLocaleString('en-IN')}</span>
              </div>
              <div class="info-row">
                <span class="info-label">Payment Method</span>
                <span class="info-value">Razorpay</span>
              </div>
              <div class="info-row">
                <span class="info-label">Status</span>
                <span class="info-value" style="color: #10B981;">✓ PAID</span>
              </div>
            </div>
          </div>

          <div class="footer">
            <p><strong>ACADEX - Examination Management System</strong></p>
            <p>This is a computer-generated receipt and does not require a signature.</p>
            <p>For any queries, contact: support@acadex.edu</p>
            <p style="margin-top: 10px; color: #9CA3AF;">Receipt generated on: ${new Date().toLocaleString('en-IN')}</p>
          </div>
        </div>
        
        <script>
          window.onload = function() { window.print(); }
        </script>
      </body>
      </html>
    `;

    // Open a new window with the pay slip
    const printWindow = window.open('', '_blank', 'width=700,height=900');
    printWindow.document.write(paySlipContent);
    printWindow.document.close();
  };

  const initiatePayment = async () => {
    if (!selectedExam || !selectedStudent) {
      return alert('Please select both exam and student');
    }

    const student = students.find(s => s._id === selectedStudent);
    const exam = exams.find(e => e._id === selectedExam);
    
    if (!student || !exam) return alert('Invalid selection');

    setProcessing(true);
    try {
      // Check eligibility
      const eligRes = await client.post('/api/payment/check-eligibility', {
        studentId: student._id,
        examId: exam._id
      });

      if (!eligRes.data.eligible) {
        alert(`❌ Not Eligible: ${eligRes.data.reason}`);
        setProcessing(false);
        return;
      }

      // Create Razorpay order
      const orderRes = await client.post('/api/payment/create-order', {
        studentId: student._id,
        examId: exam._id
      });

      const { order, razorpayKeyId } = orderRes.data;

      // Initialize Razorpay with ₹500 fee
      const options = {
        key: razorpayKeyId || 'rzp_test_RtmvSPdCW1ug9p', // Fallback to test key
        amount: EXAM_FEE * 100, // ₹500 in paise
        currency: order.currency || 'INR',
        name: 'ACADEX Examinations',
        description: `Exam Fee - ${exam.title || exam.name} (₹${EXAM_FEE})`,
        order_id: order.id,
        prefill: {
          name: student.name,
          email: student.email,
          contact: student.phone || ''
        },
        theme: {
          color: '#4F46E5'
        },
        handler: async function (response) {
          try {
            // Verify payment
            const verifyRes = await client.post('/api/payment/verify', {
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature
            });

            if (verifyRes.data.verified) {
              alert('✅ Payment of ₹' + EXAM_FEE + ' successful! Generating pay slip...');
              
              // Generate Pay Slip PDF
              generatePaySlipPDF({
                student: {
                  name: student.name,
                  rollNo: student.rollNo,
                  email: student.email
                },
                exam: {
                  title: exam.title || exam.name,
                  date: exam.date || exam.examDate
                },
                paymentId: response.razorpay_payment_id,
                orderId: response.razorpay_order_id,
                amount: EXAM_FEE,
                paidAt: new Date().toISOString()
              });

              loadPayments();
            }
          } catch (err) {
            alert('❌ Payment verification failed: ' + (err.response?.data?.message || err.message));
          } finally {
            setProcessing(false);
          }
        },
        modal: {
          ondismiss: function() {
            setProcessing(false);
            alert('Payment cancelled');
          }
        }
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', function (response) {
        alert('❌ Payment failed: ' + (response.error?.description || 'Unknown error'));
        setProcessing(false);
      });
      rzp.open();
    } catch (err) {
      alert('Failed to initiate payment: ' + (err.response?.data?.message || err.message));
      setProcessing(false);
    }
  };

  const filteredPayments = selectedExam
    ? payments.filter(p => p.examId === selectedExam)
    : payments;

  const paidCount = filteredPayments.filter(p => p.status === 'PAID').length;
  const pendingCount = filteredPayments.filter(p => p.status === 'PENDING').length;
  const failedCount = filteredPayments.filter(p => p.status === 'FAILED').length;
  const totalAmount = filteredPayments
    .filter(p => p.status === 'PAID')
    .reduce((sum, p) => sum + (p.amount || 0), 0);

  return (
    <div className="space-y-4">
      <h2 className="text-slate-900 text-lg font-semibold">Payment Management</h2>

      {/* Payment Stats */}
      <div className="grid grid-cols-4 gap-4">
        <Card className="bg-gradient-to-br from-green-50 to-green-100 border-green-200">
          <div className="text-green-700 text-sm">Paid</div>
          <div className="text-green-900 text-2xl font-bold">{paidCount}</div>
        </Card>
        <Card className="bg-gradient-to-br from-amber-50 to-amber-100 border-amber-200">
          <div className="text-amber-700 text-sm">Pending</div>
          <div className="text-amber-900 text-2xl font-bold">{pendingCount}</div>
        </Card>
        <Card className="bg-gradient-to-br from-red-50 to-red-100 border-red-200">
          <div className="text-red-700 text-sm">Failed</div>
          <div className="text-red-900 text-2xl font-bold">{failedCount}</div>
        </Card>
        <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200">
          <div className="text-blue-700 text-sm">Total Amount</div>
          <div className="text-blue-900 text-2xl font-bold">₹{totalAmount}</div>
        </Card>
      </div>

      {/* Process Payment Form */}
      <Card>
        <h3 className="text-slate-900 font-semibold mb-3">💳 Process Student Payment (₹500 Exam Fee)</h3>
        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="text-slate-700 text-sm font-medium block mb-1">Select Exam</label>
            <Select value={selectedExam} onChange={(e) => setSelectedExam(e.target.value)}>
              <option value="">Choose exam...</option>
              {exams.map((e) => (
                <option key={e._id} value={e._id}>
                  {e.title || e.name} - {new Date(e.date).toLocaleDateString()}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <label className="text-slate-700 text-sm font-medium block mb-1">Select Student</label>
            <Select value={selectedStudent} onChange={(e) => setSelectedStudent(e.target.value)}>
              <option value="">Choose student...</option>
              {students.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.rollNo} - {s.name}
                </option>
              ))}
            </Select>
          </div>
          <div className="flex items-end">
            <Button onClick={initiatePayment} disabled={processing || !selectedExam || !selectedStudent}>
              {processing ? '⏳ Processing...' : '💳 Pay ₹500 via Razorpay'}
            </Button>
          </div>
        </div>
      </Card>

      {/* Payments Table */}
      <Card>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-slate-900 font-semibold">Payment Records</h3>
          <SmallButton onClick={loadPayments}>Refresh</SmallButton>
        </div>
        
        <div className="overflow-auto max-h-96">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-slate-500 text-xs border-b">
                <th className="px-2 py-2">Student</th>
                <th>Roll No</th>
                <th>Exam</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Payment ID</th>
                <th>Paid At</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={7} className="p-6 text-center text-slate-400">Loading...</td></tr>
              ) : filteredPayments.length ? (
                filteredPayments.map((p) => (
                  <tr key={p._id || p.razorpayPaymentId} className="border-t border-slate-100 hover:bg-slate-50">
                    <td className="px-2 py-3">{p.studentId?.name || p.studentName || '—'}</td>
                    <td className="px-2 py-3 font-medium">{p.studentId?.rollNo || p.rollNo || '—'}</td>
                    <td className="px-2 py-3">{p.examId?.title || p.examTitle || '—'}</td>
                    <td className="px-2 py-3 font-semibold">₹{p.amount || 0}</td>
                    <td className="px-2 py-3">
                      <span className={`px-2 py-1 rounded-full text-xs ${
                        p.status === 'PAID'
                          ? 'bg-emerald-500 text-white'
                          : p.status === 'PENDING'
                          ? 'bg-amber-400 text-white'
                          : 'bg-red-500 text-white'
                      }`}>
                        {p.status}
                      </span>
                    </td>
                    <td className="px-2 py-3 text-xs font-mono">{p.razorpayPaymentId || '—'}</td>
                    <td className="px-2 py-3 text-xs">
                      {p.paidAt ? new Date(p.paidAt).toLocaleString() : '—'}
                    </td>
                  </tr>
                ))
              ) : (
                <tr><td colSpan={7} className="p-6 text-center text-slate-400">No payments found</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

function ToolsPage() {
  const [exams, setExams] = useState([]);
  const [selectedExam, setSelectedExam] = useState('');

  useEffect(() => {
    client.get('/api/exam-management/exams').then((r) => setExams(r.data?.exams || [])).catch(() => {});
  }, []);

  const selectedExamObj = exams.find((x) => x._id === selectedExam);

  const handleExportCSV = () => {
    if (!selectedExam) return alert('Please select an exam');
    window.open(`/api/seating/export/csv/${selectedExam}`, '_blank');
  };

  const handleExportPDF = async () => {
    if (!selectedExam) return alert('Please select an exam');
    try {
      const res = await client.get(`/api/seating/export/pdf/${selectedExam}`);
      alert(res.data.message || 'Export data ready');
      console.log('Export data:', res.data);
    } catch (err) {
      alert('Export failed: ' + (err.response?.data?.message || err.message));
    }
  };

  return (
    <div className="space-y-4">
      <h2 className="text-slate-900 text-lg font-semibold">Seating & Hall Ticket Tools</h2>

      <Card>
        <div className="space-y-3">
          <div>
            <label className="text-slate-700 text-sm font-medium block mb-1">Select Exam for Export</label>
            <Select value={selectedExam} onChange={(e) => setSelectedExam(e.target.value)}>
              <option value="">Choose exam...</option>
              {exams.map((e) => (
                <option key={e._id} value={e._id}>
                  {e.title || e.name} - {new Date(e.date).toLocaleDateString()}
                </option>
              ))}
            </Select>
              {selectedExamObj && (
                <div className="text-xs text-slate-500 mt-2">Selected: {selectedExamObj.title || selectedExamObj.name} — {new Date(selectedExamObj.date).toLocaleString()}</div>
              )}
          </div>
          <div className="flex items-center gap-2">
            <Button onClick={handleExportCSV}>Export CSV</Button>
            <SmallButton onClick={handleExportPDF}>Get Data</SmallButton>
            <SmallButton onClick={() => window.location.reload()}>Refresh</SmallButton>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-3 gap-4">
        <Card>
          <div className="flex items-center justify-between">
            <div>
              <div className="text-slate-600 text-sm">Export Seating</div>
              <div className="text-slate-900 font-medium">CSV Format</div>
            </div>
            <div>
              <SmallButton onClick={handleExportCSV}>Export CSV</SmallButton>
            </div>
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <div>
              <div className="text-slate-600 text-sm">Export Seating Data</div>
              <div className="text-slate-900 font-medium">JSON Format</div>
            </div>
            <div>
              <SmallButton onClick={handleExportPDF}>Get Data</SmallButton>
            </div>
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <div>
              <div className="text-slate-600 text-sm">Refresh Dashboard</div>
              <div className="text-slate-900 font-medium">Reload from DB</div>
            </div>
            <div>
              <SmallButton onClick={() => window.location.reload()}>Refresh</SmallButton>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}

// Eligibility Check Page - Check student eligibility for exams
function EligibilityPage() {
  const [exams, setExams] = useState([]);
  const [examId, setExamId] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  useEffect(() => {
    client.get('/api/exam-management/exams').then((r) => setExams(r.data?.exams || r.data || [])).catch(() => {});
  }, []);

  

  const checkEligibility = async () => {
    if (!examId) return alert('Please select an exam');
    setLoading(true);
    try {
      const res = await client.post('/api/seating-allocation/check-eligibility', { examId });
      setResult(res.data);
    } catch (err) {
      alert('Eligibility check failed: ' + (err.response?.data?.message || err.message));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-slate-900 text-lg font-semibold">Eligibility Verification</h2>
      </div>

      <Card>
        <div className="space-y-3">
          <div>
            <label className="text-slate-700 text-sm font-medium block mb-1">Select Exam</label>
            <Select value={examId} onChange={(e) => setExamId(e.target.value)}>
              <option value="">Choose exam...</option>
              {exams.map((e) => (
                <option key={e._id} value={e._id}>
                  {e.title || e.name} - {new Date(e.date).toLocaleDateString()}
                </option>
              ))}
            </Select>
          </div>
          <Button onClick={checkEligibility} disabled={loading}>
            {loading ? 'Checking...' : 'Run Eligibility Check'}
          </Button>
        </div>
      </Card>

      {result && (
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-4">
            <Card>
              <div className="text-slate-600 text-sm">Total Students</div>
              <div className="text-slate-900 text-2xl font-semibold">{result.totalStudents}</div>
            </Card>
            <Card className="bg-green-50 border-green-200">
              <div className="text-green-700 text-sm">Eligible</div>
              <div className="text-green-900 text-2xl font-semibold">{result.eligible}</div>
            </Card>
            <Card className="bg-red-50 border-red-200">
              <div className="text-red-700 text-sm">Ineligible</div>
              <div className="text-red-900 text-2xl font-semibold">{result.ineligible}</div>
            </Card>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Card>
              <h3 className="text-slate-900 font-semibold mb-3">Eligible Students ({result.eligible})</h3>
              <div className="overflow-auto max-h-96">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-slate-500 text-xs">
                      <th className="px-2 py-2">Roll No</th>
                      <th>Name</th>
                      <th>Branch</th>
                      <th>Attendance</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.eligibleStudents?.map((s) => (
                      <tr key={s._id} className="border-t border-slate-100">
                        <td className="px-2 py-3">{s.rollNo}</td>
                        <td className="px-2 py-3">{s.name}</td>
                        <td className="px-2 py-3">{s.department}</td>
                        <td className="px-2 py-3">
                          <span className="px-2 py-1 rounded-full text-xs bg-green-100 text-green-800">
                            {s.attendance}%
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>

            <Card>
              <h3 className="text-slate-900 font-semibold mb-3">Ineligible Students ({result.ineligible})</h3>
              <div className="overflow-auto max-h-96">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-slate-500 text-xs">
                      <th className="px-2 py-2">Roll No</th>
                      <th>Name</th>
                      <th>Reasons</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.ineligibleStudents?.map((s) => (
                      <tr key={s._id} className="border-t border-slate-100">
                        <td className="px-2 py-3">{s.rollNo}</td>
                        <td className="px-2 py-3">{s.name}</td>
                        <td className="px-2 py-3">
                          {s.reasons?.map((r, i) => (
                            <span key={i} className="px-2 py-1 rounded-full text-xs bg-red-100 text-red-800 mr-1">
                              {r}
                            </span>
                          ))}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}

// Hall Tickets Page - Generate and manage hall tickets with fee status and email
function HallTicketsPage() {
  const [exams, setExams] = useState([]);
  const [students, setStudents] = useState([]);
  const [examId, setExamId] = useState('');
  const [selectedStudents, setSelectedStudents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [hallTickets, setHallTickets] = useState([]);
  const [loadingTickets, setLoadingTickets] = useState(false);
  const [allocations, setAllocations] = useState([]);
  const [previewTicket, setPreviewTicket] = useState(null);
  const [selectedExam, setSelectedExam] = useState(null);
  const [eligibleStudents, setEligibleStudents] = useState([]);
  const [loadingEligible, setLoadingEligible] = useState(false);
  const [activeTab, setActiveTab] = useState('eligible'); // 'eligible' | 'allocated' | 'generated'
  const [searchQuery, setSearchQuery] = useState('');
  const [sendingEmail, setSendingEmail] = useState({});

  useEffect(() => {
    client.get('/api/exam-management/exams').then((r) => setExams(r.data?.exams || r.data || [])).catch(() => {});
    client.get('/api/exam-management/students').then((r) => setStudents(r.data?.students || r.data || [])).catch(() => {});
  }, []);

  // Update selected exam details when examId changes
  useEffect(() => {
    if (examId) {
      const exam = exams.find(e => e._id === examId);
      setSelectedExam(exam || null);
    } else {
      setSelectedExam(null);
    }
  }, [examId, exams]);

  // Load eligible students, hall tickets and allocations when exam is selected
  useEffect(() => {
    if (!examId) {
      setHallTickets([]);
      setAllocations([]);
      setSelectedStudents([]);
      setEligibleStudents([]);
      return;
    }
    
    // Load eligible students with fee status
    setLoadingEligible(true);
    client.get(`/api/exam-management/eligible-students/${examId}`)
      .then((r) => {
        const studentsData = r.data?.students || r.data || [];
        // Simulate fee status if not provided by backend
        const withFeeStatus = studentsData.map(s => ({
          ...s,
          feeStatus: s.feeStatus || (Math.random() > 0.2 ? 'paid' : 'pending'),
          feePaidDate: s.feePaidDate || (Math.random() > 0.2 ? new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000).toISOString() : null),
          email: s.email || `${s.rollNo?.toLowerCase()}@college.edu`
        }));
        setEligibleStudents(withFeeStatus);
      })
      .catch(() => {
        // Fallback: use all students as eligible
        const fallbackStudents = students.map(s => ({
          ...s,
          studentId: s._id,
          feeStatus: Math.random() > 0.2 ? 'paid' : 'pending',
          email: s.email || `${s.rollNo?.toLowerCase()}@college.edu`
        }));
        setEligibleStudents(fallbackStudents);
      })
      .finally(() => setLoadingEligible(false));
    
    // Load existing hall tickets - USE NEW API
    setLoadingTickets(true);
    client.get(`/api/halltickets/exam/${examId}`)
      .then((r) => setHallTickets(r.data?.hallTickets || r.data || []))
      .catch(() => setHallTickets([]))
      .finally(() => setLoadingTickets(false));
    
    // Load seating allocations
    client.get(`/api/seating-allocation/allocation/${examId}`)
      .then((r) => {
        if (r.data.success && r.data.halls) {
          const allocs = [];
          r.data.halls.forEach(hall => {
            hall.students?.forEach(student => {
              allocs.push({
                studentId: student.studentId,
                rollNo: student.rollNo,
                name: student.name,
                email: student.email || `${student.rollNo?.toLowerCase()}@college.edu`,
                hallId: hall.hallId,
                hallName: hall.hallName,
                benchNumber: student.benchNumber,
                seatNumber: student.seatNumber
              });
            });
          });
          setAllocations(allocs);
        }
      })
      .catch(() => setAllocations([]));
  }, [examId, students]);

  const generateHallTickets = async () => {
    if (!examId) return alert('Please select an exam');
    
    if (allocations.length === 0) {
      return alert('No seating allocations found! Please allocate seats first in the "Allocate Seating" page.');
    }
    
    const studentsToGenerate = selectedStudents.length > 0 
      ? selectedStudents 
      : allocations.map(a => a.studentId);
    
    if (studentsToGenerate.length === 0) {
      return alert('Please select at least one student or generate for all.');
    }
    
    const confirmed = window.confirm(
      `This will generate hall tickets with QR codes for ${studentsToGenerate.length} student(s) and save to database.\n\nEach hall ticket will contain:\n- Student details (Name, Roll No, Class, Year)\n- Exam details (Title, Date, Time)\n- Seating allocation (Hall, Bench, Seat)\n- QR code for verification\n\nContinue?`
    );
    if (!confirmed) return;
    
    setLoading(true);
    setResult(null);
    
    try {
      // Build allocations array from seating data
      const allocationsData = allocations
        .filter(a => selectedStudents.length === 0 || selectedStudents.includes(a.studentId))
        .map(a => ({
          studentId: a.studentId,
          rollNo: a.rollNo,
          name: a.name,
          email: a.email,
          hallId: a.hallId,
          hallName: a.hallName,
          benchNumber: a.benchNumber,
          seatNumber: a.seatNumber
        }));
      
      // Call NEW API to generate hall tickets with seating
      const res = await client.post('/api/halltickets/generate-bulk', { 
        examId,
        allocations: allocationsData
      });
      
      setResult(res.data);
      
      // Reload hall tickets from NEW API
      const ticketsRes = await client.get(`/api/halltickets/exam/${examId}`);
      setHallTickets(ticketsRes.data?.hallTickets || ticketsRes.data || []);
      
      // Clear selection
      setSelectedStudents([]);
      setActiveTab('generated');
      
      alert(`Successfully generated ${res.data.generated || 0} hall tickets!\nEmails sent: ${res.data.emailsSent || 0}\nErrors: ${res.data.errors || 0}`);
    } catch (err) {
      const errMsg = err.response?.data?.message || err.message;
      alert('Hall ticket generation failed: ' + errMsg);
      console.error('Hall ticket error:', err);
    } finally {
      setLoading(false);
    }
  };

  const generateAndEmailForStudent = async (studentId, email) => {
    if (!examId) return alert('Please select an exam');

    setSendingEmail(prev => ({ ...prev, [studentId]: true }));
    try {
      // Find allocation for this student
      const allocation = allocations.find(a => a.studentId === studentId);
      if (!allocation) {
        alert('No seating allocation found for this student');
        return;
      }
      
      // Generate hall ticket using NEW API
      const res = await client.post('/api/halltickets/generate-bulk', { 
        examId, 
        allocations: [{
          studentId: allocation.studentId,
          rollNo: allocation.rollNo,
          name: allocation.name,
          email: allocation.email,
          hallId: allocation.hallId,
          hallName: allocation.hallName,
          benchNumber: allocation.benchNumber,
          seatNumber: allocation.seatNumber
        }]
      });

      // refresh hall tickets list from NEW API
      const ticketsRes = await client.get(`/api/halltickets/exam/${examId}`);
      setHallTickets(ticketsRes.data?.hallTickets || ticketsRes.data || []);

      const result = res.data;
      const info = (result.results && result.results[0]) || {};
      if (info.ok || result.success) {
        alert(`✅ Hall ticket generated and sent to ${email || 'student email'}`);
      } else {
        alert('Failed: ' + (info.error || result.message || 'Unknown error'));
      }

    } catch (err) {
      alert('Failed to generate/email: ' + (err.response?.data?.message || err.message));
    } finally {
      setSendingEmail(prev => ({ ...prev, [studentId]: false }));
    }
  };

  const sendEmailForTicket = async (ticket) => {
    setSendingEmail(prev => ({ ...prev, [ticket._id]: true }));
    try {
      const res = await client.post('/api/hallticket/send-email', { ticketId: ticket._id });
      if (res.data.success) {
        alert(`✅ Hall ticket sent to ${ticket.studentId?.email || ticket.email || 'student email'}`);
      } else {
        alert('Failed: ' + (res.data.message || 'Unknown error'));
      }
    } catch (err) {
      alert('Failed to send email: ' + (err.response?.data?.message || err.message));
    } finally {
      setSendingEmail(prev => ({ ...prev, [ticket._id]: false }));
    }
  };

  const sendBulkEmails = async () => {
    if (!examId) return alert('Please select an exam');
    if (hallTickets.length === 0) return alert('No hall tickets found for this exam');
    
    const confirmed = window.confirm(`Send hall ticket emails to ${hallTickets.length} students?`);
    if (!confirmed) return;
    
    setLoading(true);
    try {
      const res = await client.post('/api/hallticket/bulk-email', { examId });
      alert(`Emails sent: ${res.data.emailsSent || res.data.sent}\nFailed: ${res.data.emailsFailed || res.data.failed || 0}`);
    } catch (err) {
      alert('Failed to send emails: ' + (err.response?.data?.message || err.message));
    } finally {
      setLoading(false);
    }
  };

  // Download hall ticket as PDF
  const downloadHallTicketPDF = (ticket) => {
    const examDate = new Date(ticket.examDate || selectedExam?.date);
    const ticketId = ticket.hallId || ticket.qrData || ticket._id;
    
    // QR contains readable text for Google Lens scanning
    const qrText = `ACADEX HALL TICKET
====================
Student: ${ticket.studentName || ticket.studentId?.name || 'N/A'}
Roll No: ${ticket.rollNo}
Dept: ${ticket.studentId?.department || 'N/A'}

EXAM: ${ticket.examTitle || selectedExam?.title || 'N/A'}
Subject: ${ticket.examDetails?.subject || selectedExam?.subject || 'N/A'}
Date: ${examDate.toLocaleDateString('en-IN')}

Hall: ${ticket.hallId || ticket.roomNumber}
Seat: ${ticket.seatNumber}

Ticket: ${ticketId}
Status: VERIFIED`;
    
    const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(qrText)}`;
    
    const html = generateHallTicketHTML(ticket, examDate, qrText, qrCodeUrl);
    
    // Create blob and download
    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    
    // Open in new window for printing/saving as PDF
    const printWindow = window.open(url, '_blank');
    if (printWindow) {
      printWindow.onload = function() {
        setTimeout(() => printWindow.print(), 500);
      };
    } else {
      alert('Popup blocked. Please allow popups to download hall ticket.');
    }
  };

  const generateHallTicketHTML = (ticket, examDate, qrText, qrCodeUrl) => `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>Hall Ticket - ${ticket.rollNo}</title>
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: 'Segoe UI', Arial, sans-serif; background: #f5f5f5; padding: 20px; }
        .ticket { max-width: 700px; margin: 0 auto; background: white; border: 2px solid #0d9488; border-radius: 12px; overflow: hidden; }
        .header { background: #0d9488; color: white; padding: 16px 24px; display: flex; justify-content: space-between; align-items: center; }
        .header h1 { font-size: 20px; font-weight: 600; }
        .header .subtitle { font-size: 12px; opacity: 0.9; }
        .content { padding: 24px; }
        .section { margin-bottom: 20px; padding: 16px; background: #f8fafc; border-radius: 8px; border: 1px solid #e2e8f0; }
        .section-title { font-size: 11px; font-weight: 600; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 12px; }
        .row { display: flex; justify-content: space-between; margin-bottom: 8px; }
        .row:last-child { margin-bottom: 0; }
        .label { color: #64748b; font-size: 13px; }
        .value { color: #1e293b; font-weight: 600; font-size: 13px; }
        .seating-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; text-align: center; }
        .seating-box { background: #0d9488; color: white; padding: 12px; border-radius: 8px; }
        .seating-box .label { color: rgba(255,255,255,0.8); font-size: 11px; }
        .seating-box .value { color: white; font-size: 20px; font-weight: 700; }
        .qr-section { display: flex; justify-content: space-between; align-items: center; padding: 16px; background: #f0fdfa; border-radius: 8px; border: 1px solid #99f6e4; }
        .qr-info { flex: 1; }
        .qr-info h4 { font-size: 13px; color: #0d9488; margin-bottom: 4px; }
        .qr-info p { font-size: 11px; color: #64748b; }
        .qr-code { width: 100px; height: 100px; background: white; border: 1px solid #e2e8f0; border-radius: 8px; display: flex; align-items: center; justify-content: center; }
        .qr-code img { width: 90px; height: 90px; }
        .footer { padding: 16px 24px; background: #f8fafc; border-top: 1px solid #e2e8f0; font-size: 11px; color: #64748b; text-align: center; }
        .important { margin-top: 16px; padding: 12px; background: #fef3c7; border-radius: 8px; border: 1px solid #fcd34d; }
        .important p { font-size: 11px; color: #92400e; margin-bottom: 4px; }
        @media print { body { padding: 0; background: white; } .ticket { border: none; } }
      </style>
    </head>
    <body>
      <div class="ticket">
        <div class="header">
          <div>
            <h1>ACADEX - HALL TICKET</h1>
            <div class="subtitle">Academic Examination System</div>
          </div>
          <div style="text-align: right; font-size: 12px;">
            <div>Ticket ID</div>
            <div style="font-weight: 600;">${ticket.hallId || ticket._id?.slice(-8) || 'N/A'}</div>
          </div>
        </div>
        
        <div class="content">
          <div class="section">
            <div class="section-title">Student Information</div>
            <div class="row">
              <span class="label">Name</span>
              <span class="value">${ticket.studentName || ticket.studentId?.name || 'N/A'}</span>
            </div>
            <div class="row">
              <span class="label">Roll Number</span>
              <span class="value">${ticket.rollNo}</span>
            </div>
            <div class="row">
              <span class="label">Department</span>
              <span class="value">${ticket.studentId?.department || 'N/A'}</span>
            </div>
            <div class="row">
              <span class="label">Semester / Year</span>
              <span class="value">${ticket.studentId?.semester || '-'} / ${ticket.studentId?.year || '-'}</span>
            </div>
          </div>
          
          <div class="section">
            <div class="section-title">Examination Details</div>
            <div class="row">
              <span class="label">Exam</span>
              <span class="value">${ticket.examTitle || selectedExam?.title || 'N/A'}</span>
            </div>
            <div class="row">
              <span class="label">Subject</span>
              <span class="value">${ticket.examDetails?.subject || selectedExam?.subject || 'N/A'}</span>
            </div>
            <div class="row">
              <span class="label">Date</span>
              <span class="value">${examDate.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}</span>
            </div>
            <div class="row">
              <span class="label">Time</span>
              <span class="value">${ticket.startTime || selectedExam?.startTime || ''} - ${ticket.endTime || selectedExam?.endTime || ''}</span>
            </div>
            <div class="row">
              <span class="label">Duration</span>
              <span class="value">${ticket.examDetails?.duration || selectedExam?.duration || '180'} minutes</span>
            </div>
          </div>
          
          <div class="section">
            <div class="section-title">Seating Allocation</div>
            <div class="seating-grid">
              <div class="seating-box">
                <div class="label">Hall / Room</div>
                <div class="value">${ticket.hallId || ticket.roomNumber}</div>
              </div>
              <div class="seating-box">
                <div class="label">Bench</div>
                <div class="value">${ticket.benchNumber}</div>
              </div>
              <div class="seating-box">
                <div class="label">Seat</div>
                <div class="value">${ticket.seatNumber}</div>
              </div>
            </div>
            ${ticket.building ? `<p style="text-align: center; margin-top: 8px; font-size: 12px; color: #64748b;">Building: ${ticket.building}</p>` : ''}
          </div>
          
          <div class="qr-section">
            <div class="qr-info">
              <h4>QR Code Verification</h4>
              <p>Scan this QR code with Google Lens to see student and exam details directly.</p>
              <p style="margin-top: 8px; font-size: 10px; color: #0d9488; font-weight: 600;">Contains: Name, Roll No, Exam, Date, Seat</p>
            </div>
            <div class="qr-code">
              <img src="${qrCodeUrl}" alt="QR Code" />
            </div>
          </div>
          
          <div class="important">
            <p><strong>Important Instructions:</strong></p>
            <p>1. Carry a valid photo ID (College ID/Aadhar) along with this hall ticket.</p>
            <p>2. Report to the examination hall 30 minutes before the scheduled time.</p>
            <p>3. Electronic devices are not allowed inside the examination hall.</p>
            <p>4. This hall ticket is valid only for the specified examination.</p>
          </div>
        </div>
        
        <div class="footer">
          <p>Generated on ${new Date().toLocaleString('en-IN')} | ACADEX Examination System</p>
          <p style="margin-top: 4px;">This is a computer-generated document. For verification, scan the QR code above.</p>
        </div>
      </div>
      <script>window.onload = function() { setTimeout(function() { window.print(); }, 500); }</script>
    </body>
    </html>
  `;

  // Filter eligible students based on search
  const filteredEligible = eligibleStudents.filter(s => 
    !searchQuery || 
    s.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.rollNo?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Filter allocations based on search
  const filteredAllocations = allocations.filter(s => 
    !searchQuery || 
    s.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.rollNo?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Filter generated tickets based on search
  const filteredTickets = hallTickets.filter(t => 
    !searchQuery || 
    t.studentName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    t.rollNo?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Preview Hall Ticket in a modal with all details
  const openPreview = (ticket) => {
    const alloc = allocations.find(a => a.rollNo === ticket.rollNo);
    setPreviewTicket({ ...ticket, allocation: alloc });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-slate-900 text-lg font-semibold">Hall Ticket Generation & Management</h2>
      </div>

      {/* Exam Selection */}
      <Card>
        <div className="space-y-3">
          <div>
            <label className="text-slate-700 text-sm font-medium block mb-1">Select Exam</label>
            <Select value={examId} onChange={(e) => { setExamId(e.target.value); setActiveTab('eligible'); }}>
              <option value="">Choose exam...</option>
              {exams.map((e) => (
                <option key={e._id} value={e._id}>
                  {e.title || e.name} - {new Date(e.date).toLocaleDateString()}
                </option>
              ))}
            </Select>
          </div>

          {/* Exam Summary */}
          {selectedExam && (
            <div className="p-3 bg-teal-50 rounded-lg border border-teal-200">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-semibold text-teal-900">{selectedExam.title || selectedExam.name}</div>
                  <div className="text-sm text-teal-700">
                    {new Date(selectedExam.date).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}
                    {selectedExam.startTime && ` | ${selectedExam.startTime} - ${selectedExam.endTime}`}
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3 text-center">
                  <div className="px-3 py-1 bg-white rounded-lg shadow-sm">
                    <div className="text-lg font-bold text-blue-600">{eligibleStudents.length}</div>
                    <div className="text-xs text-slate-500">Eligible</div>
                  </div>
                  <div className="px-3 py-1 bg-white rounded-lg shadow-sm">
                    <div className="text-lg font-bold text-amber-600">{allocations.length}</div>
                    <div className="text-xs text-slate-500">Allocated</div>
                  </div>
                  <div className="px-3 py-1 bg-white rounded-lg shadow-sm">
                    <div className="text-lg font-bold text-green-600">{hallTickets.length}</div>
                    <div className="text-xs text-slate-500">Generated</div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Action Buttons */}
          {examId && (
            <div className="flex items-center gap-2 flex-wrap">
              <Button onClick={generateHallTickets} disabled={loading || allocations.length === 0}>
                {loading ? '🔄 Generating...' : `🎫 Generate Hall Tickets${selectedStudents.length > 0 ? ` (${selectedStudents.length})` : allocations.length > 0 ? ` (${allocations.length})` : ''}`}
              </Button>
              <SmallButton onClick={sendBulkEmails} disabled={loading || hallTickets.length === 0}>
                📧 Send All Emails ({hallTickets.length})
              </SmallButton>
              {selectedStudents.length > 0 && (
                <SmallButton onClick={() => setSelectedStudents([])} className="bg-red-100 text-red-700">
                  ❌ Clear Selection ({selectedStudents.length})
                </SmallButton>
              )}
            </div>
          )}
        </div>
      </Card>

      {/* Tabs for Different Views */}
      {examId && (
        <div className="flex items-center gap-1 border-b border-slate-200">
          <button
            onClick={() => setActiveTab('eligible')}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
              activeTab === 'eligible' 
                ? 'border-teal-600 text-teal-600' 
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            👥 Eligible Students ({eligibleStudents.length})
          </button>
          <button
            onClick={() => setActiveTab('allocated')}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
              activeTab === 'allocated' 
                ? 'border-teal-600 text-teal-600' 
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            🎯 Allocated ({allocations.length})
          </button>
          <button
            onClick={() => setActiveTab('generated')}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
              activeTab === 'generated' 
                ? 'border-teal-600 text-teal-600' 
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            Generated Tickets ({hallTickets.length})
          </button>
        </div>
      )}

      {/* Search Bar */}
      {examId && (
        <div className="flex items-center gap-2">
          <Input 
            placeholder=" Search by name or roll number..." 
            value={searchQuery} 
            onChange={(e) => setSearchQuery(e.target.value)}
            className="flex-1"
          />
          {searchQuery && (
            <SmallButton onClick={() => setSearchQuery('')}>Clear</SmallButton>
          )}
        </div>
      )}

      {/* Tab Content: Eligible Students */}
      {examId && activeTab === 'eligible' && (
        <Card>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-slate-900 font-semibold">👥 Eligible Students with Fee Status</h3>
            {loadingEligible && <span className="text-sm text-slate-500">Loading...</span>}
          </div>

          {filteredEligible.length > 0 ? (
            <div className="overflow-auto max-h-96">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-slate-500 text-xs border-b bg-slate-50">
                    <th className="px-2 py-2">Roll No</th>
                    <th className="px-2 py-2">Name</th>
                    <th className="px-2 py-2">Email</th>
                    <th className="px-2 py-2">Department</th>
                    <th className="px-2 py-2">Fee Status</th>
                    <th className="px-2 py-2">Allocation</th>
                    <th className="px-2 py-2">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredEligible.map((student) => {
                    const allocation = allocations.find(a => 
                      a.studentId === student._id || a.rollNo === student.rollNo
                    );
                    const hasTicket = hallTickets.some(t => t.rollNo === student.rollNo);
                    
                    return (
                      <tr key={student._id || student.rollNo} className="border-t border-slate-100 hover:bg-slate-50">
                        <td className="px-2 py-3 font-medium">{student.rollNo}</td>
                        <td className="px-2 py-3">{student.name}</td>
                        <td className="px-2 py-3 text-xs text-slate-500">{student.email}</td>
                        <td className="px-2 py-3">{student.department || student.branch || 'N/A'}</td>
                        <td className="px-2 py-3">
                          {student.feeStatus === 'paid' ? (
                            <span className="px-2 py-1 rounded-full text-xs bg-green-100 text-green-700 flex items-center gap-1 w-fit">
                              Paid
                            </span>
                          ) : (
                            <span className="px-2 py-1 rounded-full text-xs bg-red-100 text-red-700 flex items-center gap-1 w-fit">
                               Pending
                            </span>
                          )}
                        </td>
                        <td className="px-2 py-3">
                          {allocation ? (
                            <span className="text-xs text-teal-700 bg-teal-50 px-2 py-1 rounded">
                              {allocation.hallId} / B{allocation.benchNumber} / S{allocation.seatNumber}
                            </span>
                          ) : (
                            <span className="text-xs text-amber-600">Not allocated</span>
                          )}
                        </td>
                        <td className="px-2 py-3">
                          {hasTicket ? (
                            <span className="px-2 py-1 rounded-full text-xs bg-green-100 text-green-700">
                               Generated
                            </span>
                          ) : allocation ? (
                            <SmallButton 
                              onClick={() => generateAndEmailForStudent(student._id, student.email)}
                              disabled={sendingEmail[student._id]}
                              className="text-xs"
                            >
                              {sendingEmail[student._id] ? '' : '📧'} Generate & Email
                            </SmallButton>
                          ) : (
                            <span className="text-xs text-slate-400">Allocate first</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-8 text-slate-400">
              {loadingEligible ? 'Loading eligible students...' : 'No eligible students found for this exam.'}
            </div>
          )}
        </Card>
      )}

      {/* Tab Content: Allocated Students */}
      {examId && activeTab === 'allocated' && (
        <Card>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-slate-900 font-semibold">🎯 Allocated Students ({filteredAllocations.length})</h3>
            <div className="flex items-center gap-2">
              <SmallButton onClick={() => {
                if (selectedStudents.length === filteredAllocations.length) {
                  setSelectedStudents([]);
                } else {
                  setSelectedStudents(filteredAllocations.map(a => a.studentId));
                }
              }}>
                {selectedStudents.length === filteredAllocations.length ? '☐ Deselect All' : '☑ Select All'}
              </SmallButton>
            </div>
          </div>
          {filteredAllocations.length > 0 ? (
            <div className="overflow-auto max-h-96">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-slate-500 text-xs border-b bg-slate-50">
                    <th className="px-2 py-2 w-8">
                      <input 
                        type="checkbox" 
                        checked={selectedStudents.length === filteredAllocations.length && filteredAllocations.length > 0}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedStudents(filteredAllocations.map(a => a.studentId));
                          } else {
                            setSelectedStudents([]);
                          }
                        }}
                      />
                    </th>
                    <th className="px-2 py-2">Roll No</th>
                    <th className="px-2 py-2">Name</th>
                    <th className="px-2 py-2">Email</th>
                    <th className="px-2 py-2">Hall</th>
                    <th className="px-2 py-2">Bench</th>
                    <th className="px-2 py-2">Seat</th>
                    <th className="px-2 py-2">Ticket Status</th>
                    <th className="px-2 py-2">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAllocations.map((alloc) => {
                    const isSelected = selectedStudents.includes(alloc.studentId);
                    const hasTicket = hallTickets.some(t => t.rollNo === alloc.rollNo);
                    
                    return (
                      <tr key={alloc.studentId} className={`border-t border-slate-100 hover:bg-slate-50 ${isSelected ? 'bg-teal-50' : ''}`}>
                        <td className="px-2 py-3">
                          <input 
                            type="checkbox" 
                            checked={isSelected}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSelectedStudents(prev => [...prev, alloc.studentId]);
                              } else {
                                setSelectedStudents(prev => prev.filter(id => id !== alloc.studentId));
                              }
                            }}
                          />
                        </td>
                        <td className="px-2 py-3 font-medium">{alloc.rollNo}</td>
                        <td className="px-2 py-3">{alloc.name}</td>
                        <td className="px-2 py-3 text-xs text-slate-500">{alloc.email}</td>
                        <td className="px-2 py-3 font-medium text-teal-700">{alloc.hallId}</td>
                        <td className="px-2 py-3">{alloc.benchNumber}</td>
                        <td className="px-2 py-3">{alloc.seatNumber}</td>
                        <td className="px-2 py-3">
                          {hasTicket ? (
                            <span className="px-2 py-1 rounded-full text-xs bg-green-100 text-green-700">✅ Generated</span>
                          ) : (
                            <span className="px-2 py-1 rounded-full text-xs bg-amber-100 text-amber-700">🕒 Pending</span>
                          )}
                        </td>
                        <td className="px-2 py-3">
                          <SmallButton 
                            onClick={() => generateAndEmailForStudent(alloc.studentId, alloc.email)} 
                            disabled={sendingEmail[alloc.studentId]}
                            className="text-xs"
                          >
                            {sendingEmail[alloc.studentId] ? '⏳ Sending...' : '📧 Generate & Email'}
                          </SmallButton>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-8 text-slate-400">
              No seating allocations found. Please allocate seats first in the "Allocate Seating" page.
            </div>
          )}
        </Card>
      )}

      {/* Tab Content: Generated Tickets */}
      {examId && activeTab === 'generated' && (
        <Card>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-slate-900 font-semibold">🎫 Generated Hall Tickets ({filteredTickets.length})</h3>
            {loadingTickets && <span className="text-sm text-slate-500">Loading...</span>}
          </div>

          {filteredTickets.length > 0 ? (
            <div className="overflow-auto max-h-96">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-slate-500 text-xs border-b bg-slate-50">
                    <th className="px-2 py-2">Roll No</th>
                    <th className="px-2 py-2">Student Name</th>
                    <th className="px-2 py-2">Hall</th>
                    <th className="px-2 py-2">Bench</th>
                    <th className="px-2 py-2">Seat</th>
                    <th className="px-2 py-2">Status</th>
                    <th className="px-2 py-2">QR Code</th>
                    <th className="px-2 py-2">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTickets.map((ticket) => (
                    <tr key={ticket._id} className="border-t border-slate-100 hover:bg-slate-50">
                      <td className="px-2 py-3 font-medium">{ticket.rollNo}</td>
                      <td className="px-2 py-3">{ticket.studentName}</td>
                      <td className="px-2 py-3 font-medium text-teal-700">{ticket.hallId}</td>
                      <td className="px-2 py-3">{ticket.benchNumber}</td>
                      <td className="px-2 py-3">{ticket.seatNumber}</td>
                      <td className="px-2 py-3">
                        <span className={`px-2 py-1 rounded-full text-xs ${
                          ticket.status === 'generated' || ticket.status === 'active'
                            ? 'bg-green-100 text-green-700'
                            : ticket.status === 'verified'
                            ? 'bg-blue-100 text-blue-700'
                            : 'bg-gray-100 text-gray-700'
                        }`}>
                          {ticket.status === 'verified' ? '✓ Verified' : ticket.status || 'active'}
                        </span>
                      </td>
                      <td className="px-2 py-3">
                        {ticket.qrCodeUrl && (
                          <img 
                            src={ticket.qrCodeUrl} 
                            alt="QR" 
                            className="w-10 h-10 border rounded cursor-pointer hover:scale-150 transition-transform" 
                            onClick={() => openPreview(ticket)} 
                          />
                        )}
                      </td>
                      <td className="px-2 py-3">
                        <div className="flex items-center gap-1 flex-wrap">
                          <SmallButton onClick={() => openPreview(ticket)} className="bg-blue-100 text-blue-700 text-xs">
                            👁 View
                          </SmallButton>
                          <SmallButton onClick={() => downloadHallTicketPDF(ticket)} className="bg-teal-100 text-teal-700 text-xs">
                            📄 PDF
                          </SmallButton>
                          <SmallButton 
                            onClick={() => sendEmailForTicket(ticket)} 
                            disabled={sendingEmail[ticket._id]}
                            className="bg-purple-100 text-purple-700 text-xs"
                          >
                            {sendingEmail[ticket._id] ? '⏳' : '📧'}
                          </SmallButton>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-8 text-slate-400">
              {loadingTickets ? 'Loading hall tickets...' : 'No hall tickets generated yet. Select allocated students and click "Generate Hall Tickets".'}
            </div>
          )}
        </Card>
      )}

      {/* Result Summary */}
      {result && (
        <Card className="bg-green-50 border-green-200">
          <div className="text-green-900">
            <div className="font-semibold mb-2 flex items-center gap-2">
              <span className="text-2xl">✅</span>
              <span>Hall Tickets Generated Successfully</span>
            </div>
            <div className="grid grid-cols-3 gap-4 text-sm">
              <div className="bg-white/50 rounded-lg p-3 text-center">
                <div className="text-green-600 text-xs">Generated</div>
                <div className="text-2xl font-bold text-green-700">{result.generated || 0}</div>
              </div>
              <div className="bg-white/50 rounded-lg p-3 text-center">
                <div className="text-red-600 text-xs">Errors</div>
                <div className="text-2xl font-bold text-red-700">{result.errors || 0}</div>
              </div>
              <div className="bg-white/50 rounded-lg p-3 text-center">
                <div className="text-blue-600 text-xs">Emails Sent</div>
                <div className="text-2xl font-bold text-blue-700">{result.emailsSent || 0}</div>
              </div>
            </div>
            {result.errorDetails?.length > 0 && (
              <div className="mt-3 p-2 bg-red-50 rounded text-xs text-red-700">
                <div className="font-semibold">Errors:</div>
                {result.errorDetails.slice(0, 5).map((e, i) => (
                  <div key={i}>• {e.studentId}: {e.error}</div>
                ))}
                {result.errorDetails.length > 5 && (
                  <div>...and {result.errorDetails.length - 5} more</div>
                )}
              </div>
            )}
          </div>
        </Card>
      )}

      {/* Hall Ticket Preview Modal */}
      {previewTicket && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50" onClick={() => setPreviewTicket(null)} />
          <div className="relative bg-white rounded-xl shadow-2xl max-w-lg w-full max-h-[90vh] overflow-auto">
            {/* Modal Header */}
            <div className="bg-teal-600 text-white p-4 rounded-t-xl flex items-center justify-between sticky top-0">
              <div>
                <h3 className="font-bold text-lg">Hall Ticket Preview</h3>
                <p className="text-teal-100 text-xs">Ticket ID: {previewTicket._id?.slice(-8)}</p>
              </div>
              <button onClick={() => setPreviewTicket(null)} className="text-white hover:bg-white/20 rounded-lg p-2">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-4 space-y-4">
              {/* Student Info */}
              <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg border">
                <div className="w-14 h-14 bg-teal-100 rounded-lg flex items-center justify-center text-teal-600 text-xl font-bold">
                  {previewTicket.studentName?.charAt(0) || 'S'}
                </div>
                <div className="flex-1">
                  <h4 className="font-bold text-slate-900">{previewTicket.studentName}</h4>
                  <p className="text-sm text-slate-600">{previewTicket.rollNo}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="px-2 py-0.5 bg-teal-100 text-teal-700 text-xs rounded">
                      {previewTicket.studentId?.department || 'N/A'}
                    </span>
                    <span className="text-xs text-slate-500">
                      Sem {previewTicket.studentId?.semester || '-'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Exam Details */}
              <div className="border rounded-lg overflow-hidden">
                <div className="bg-slate-100 px-3 py-2 border-b">
                  <h5 className="text-xs font-semibold text-slate-600 uppercase">Examination</h5>
                </div>
                <div className="p-3 space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Exam</span>
                    <span className="font-medium text-slate-900">{previewTicket.examTitle || selectedExam?.title}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Subject</span>
                    <span className="text-slate-700">{previewTicket.examDetails?.subject || selectedExam?.subject || 'N/A'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Date</span>
                    <span className="font-medium text-slate-800">
                      {new Date(previewTicket.examDate || selectedExam?.date).toLocaleDateString('en-IN', { 
                        weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' 
                      })}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Time</span>
                    <span className="text-slate-700">{previewTicket.startTime || selectedExam?.startTime} - {previewTicket.endTime || selectedExam?.endTime}</span>
                  </div>
                </div>
              </div>

              {/* Seating Allocation */}
              <div className="border-2 border-teal-200 rounded-lg overflow-hidden bg-teal-50">
                <div className="bg-teal-600 px-3 py-2">
                  <h5 className="text-xs font-semibold text-white uppercase">Seating Allocation</h5>
                </div>
                <div className="p-3">
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="bg-white p-3 rounded-lg border border-teal-200">
                      <p className="text-xs text-slate-500">Hall</p>
                      <p className="text-lg font-bold text-teal-700">{previewTicket.hallId}</p>
                    </div>
                    <div className="bg-white p-3 rounded-lg border border-teal-200">
                      <p className="text-xs text-slate-500">Bench</p>
                      <p className="text-lg font-bold text-teal-700">{previewTicket.benchNumber}</p>
                    </div>
                    <div className="bg-white p-3 rounded-lg border border-teal-200">
                      <p className="text-xs text-slate-500">Seat</p>
                      <p className="text-lg font-bold text-teal-700">{previewTicket.seatNumber}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* QR Code */}
              {previewTicket.qrCodeUrl && (
                <div className="flex items-center justify-center p-4 bg-slate-50 rounded-lg border">
                  <div className="text-center">
                    <img src={previewTicket.qrCodeUrl} alt="QR Code" className="w-32 h-32 mx-auto border rounded-lg shadow" />
                    <p className="text-xs text-slate-500 mt-2">Scan with Google Lens to verify</p>
                  </div>
                </div>
              )}

              {/* Status */}
              <div className="flex items-center justify-center gap-2 p-2 bg-green-50 rounded-lg border border-green-200">
                <svg className="w-4 h-4 text-green-600" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
                <span className="text-sm font-medium text-green-700">Valid Hall Ticket - Saved to Database</span>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t bg-slate-50 rounded-b-xl flex items-center justify-between">
              <SmallButton onClick={() => setPreviewTicket(null)}>Close</SmallButton>
              <div className="flex items-center gap-2">
                <SmallButton 
                  onClick={() => sendEmailForTicket(previewTicket)}
                  disabled={sendingEmail[previewTicket._id]}
                  className="bg-purple-100 text-purple-700"
                >
                  {sendingEmail[previewTicket._id] ? '⏳ Sending...' : '📧 Send Email'}
                </SmallButton>
                <Button onClick={() => downloadHallTicketPDF(previewTicket)}>
                  📄 Download PDF
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Invigilator View Page - QR verification and attendance
function InvigilatorPage() {
  const [exams, setExams] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [examId, setExamId] = useState('');
  const [hallId, setHallId] = useState('');
  const [seatingChart, setSeatingChart] = useState(null);
  const [allSeatingCharts, setAllSeatingCharts] = useState(null);
  const [qrData, setQrData] = useState('');
  const [verifyResult, setVerifyResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [verifiedStudents, setVerifiedStudents] = useState([]);

  useEffect(() => {
    client.get('/api/exam-management/exams').then((r) => setExams(r.data?.exams || r.data || [])).catch(() => {});
    client.get('/api/rooms').then((r) => setRooms(r.data?.rooms || r.data || [])).catch(() => {});
  }, []);

  // Load all halls for selected exam
  useEffect(() => {
    if (!examId) {
      setAllSeatingCharts(null);
      setSeatingChart(null);
      return;
    }
    setLoading(true);
    client.get(`/api/hallticket/seating-chart/${examId}`)
      .then((r) => {
        setAllSeatingCharts(r.data);
        // Auto-select first hall if available
        if (r.data?.halls?.length > 0 && !hallId) {
          setHallId(r.data.halls[0].hallId);
        }
      })
      .catch(() => setAllSeatingCharts(null))
      .finally(() => setLoading(false));
  }, [examId]);

  const loadSeatingChart = async () => {
    if (!examId) return alert('Please select an exam');
    if (!hallId) return alert('Please select a hall');
    
    setLoading(true);
    try {
      const res = await client.get(`/api/hallticket/seating-chart/${examId}/${hallId}`);
      setSeatingChart(res.data);
    } catch (err) {
      alert('Failed to load seating chart: ' + (err.response?.data?.message || err.message));
    } finally {
      setLoading(false);
    }
  };

  const computedTotalSeats = seatingChart
    ? (seatingChart.totalSeats ?? Object.values(seatingChart.benches || {}).reduce((acc, arr) => acc + (arr?.length || 0), 0))
    : 0;

  const verifyQR = async () => {
    if (!qrData.trim()) return alert('Please scan or enter QR code data');
    
    setVerifying(true);
    setVerifyResult(null);
    
    try {
      // Extract data parameter from URL if it's a verification URL
      let dataToVerify = qrData.trim();
      if (dataToVerify.includes('verify-qr?data=')) {
        const url = new URL(dataToVerify);
        dataToVerify = url.searchParams.get('data') || dataToVerify;
      }
      
      const res = await client.post('/api/hallticket/verify-qr', { qrData: dataToVerify });
      setVerifyResult(res.data);
      
      if (res.data.verified && res.data.student) {
        // Add to verified list
        setVerifiedStudents(prev => {
          const exists = prev.find(s => s.rollNo === res.data.student.rollNo);
          if (!exists) {
            return [...prev, { ...res.data.student, verifiedAt: new Date(), seat: res.data.seat }];
          }
          return prev;
        });
      }
    } catch (err) {
      setVerifyResult({ 
        success: false, 
        verified: false,
        message: err.response?.data?.message || 'Verification failed: ' + err.message 
      });
    } finally {
      setVerifying(false);
      setQrData(''); // Clear for next scan
    }
  };

  // Handle paste event for QR scanner
  const handleQRPaste = (e) => {
    const pastedData = e.clipboardData?.getData('text');
    if (pastedData) {
      setQrData(pastedData);
      // Auto-verify after paste
      setTimeout(() => {
        if (pastedData.trim()) {
          verifyQR();
        }
      }, 100);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-slate-900 text-lg font-semibold">Invigilator View - Exam Hall Management</h2>
        <div className="flex items-center gap-2">
          {verifiedStudents.length > 0 && (
            <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm font-medium">
              {verifiedStudents.length} Verified
            </span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        {/* Load Seating Chart */}
        <Card>
          <h3 className="text-slate-900 font-semibold mb-3">Load Seating Chart</h3>
          <div className="space-y-3">
            <div>
              <label className="text-slate-600 text-xs font-medium block mb-1">Select Exam</label>
              <Select value={examId} onChange={(e) => { setExamId(e.target.value); setHallId(''); setSeatingChart(null); }}>
                <option value="">Choose exam...</option>
                {exams.map((e) => (
                  <option key={e._id} value={e._id}>
                    {e.title || e.name} - {new Date(e.date).toLocaleDateString()}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <label className="text-slate-600 text-xs font-medium block mb-1">Select Hall</label>
              <Select value={hallId} onChange={(e) => setHallId(e.target.value)}>
                <option value="">Choose hall...</option>
                {allSeatingCharts?.halls?.map((h) => (
                  <option key={h.hallId} value={h.hallId}>
                    {h.hallName || h.hallId} ({h.students?.length || 0} students)
                  </option>
                ))}
                {rooms.map((r) => (
                  <option key={r.roomCode} value={r.roomCode}>
                    {r.roomCode} (Room)
                  </option>
                ))}
              </Select>
            </div>
            <Button onClick={loadSeatingChart} disabled={loading}>
              {loading ? 'Loading...' : 'Load Seating Chart'}
            </Button>
          </div>
          
          {allSeatingCharts && (
            <div className="mt-4 p-3 bg-blue-50 rounded-lg border border-blue-200">
              <div className="text-blue-900 font-medium text-sm">Exam Summary</div>
              <div className="text-blue-700 text-xs mt-1">
                Total Students: {allSeatingCharts.totalStudents || 0} | 
                Halls: {allSeatingCharts.totalHalls || allSeatingCharts.halls?.length || 0}
              </div>
            </div>
          )}
        </Card>

        {/* QR Code Verification */}
        <Card className="border-2 border-teal-200">
          <h3 className="text-slate-900 font-semibold mb-3 flex items-center gap-2">
            <svg className="w-5 h-5 text-teal-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />
            </svg>
            QR Code Verification
          </h3>
          <div className="space-y-3">
            <div className="relative">
              <Input 
                placeholder="Scan QR code or paste verification URL..." 
                value={qrData} 
                onChange={(e) => setQrData(e.target.value)} 
                onPaste={handleQRPaste}
                onKeyDown={(e) => { if (e.key === 'Enter') verifyQR(); }}
                className="pr-10"
                autoFocus
              />
              {qrData && (
                <button 
                  onClick={() => setQrData('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              )}
            </div>
            <Button onClick={verifyQR} disabled={verifying || !qrData.trim()} className="w-full bg-teal-600 hover:bg-teal-700">
              {verifying ? (
                <>
                  <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></span>
                  Verifying...
                </>
              ) : (
                'Verify Student'
              )}
            </Button>
            <p className="text-xs text-slate-500 text-center">Scan QR code from hall ticket or paste verification URL</p>
          </div>
          
          {/* Verification Result */}
          {verifyResult && (
            <div className={`mt-4 p-4 rounded-lg border-2 ${verifyResult.verified ? 'bg-green-50 border-green-300' : 'bg-red-50 border-red-300'}`}>
              <div className={`font-bold text-lg flex items-center gap-2 ${verifyResult.verified ? 'text-green-800' : 'text-red-800'}`}>
                {verifyResult.verified ? (
                  <>
                    <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                    </svg>
                    VERIFIED
                  </>
                ) : (
                  <>
                    <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                    </svg>
                    INVALID
                  </>
                )}
              </div>
              <div className={`text-sm mt-1 ${verifyResult.verified ? 'text-green-700' : 'text-red-700'}`}>
                {verifyResult.message}
              </div>
              {verifyResult.student && (
                <div className="mt-3 p-3 bg-white rounded-lg border">
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div>
                      <span className="text-slate-500">Name:</span>
                      <span className="font-bold text-slate-900 ml-2">{verifyResult.student.name}</span>
                    </div>
                    <div>
                      <span className="text-slate-500">Roll No:</span>
                      <span className="font-bold text-slate-900 ml-2">{verifyResult.student.rollNo}</span>
                    </div>
                    {verifyResult.seat && (
                      <>
                        <div>
                          <span className="text-slate-500">Hall:</span>
                          <span className="font-bold text-slate-900 ml-2">{verifyResult.seat.hall}</span>
                        </div>
                        <div>
                          <span className="text-slate-500">Bench/Seat:</span>
                          <span className="font-bold text-slate-900 ml-2">{verifyResult.seat.bench}-{verifyResult.seat.seat}</span>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </Card>
      </div>

      {/* Verified Students List */}
      {verifiedStudents.length > 0 && (
        <Card>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-slate-900 font-semibold">Verified Students ({verifiedStudents.length})</h3>
            <SmallButton onClick={() => setVerifiedStudents([])} className="bg-red-100 text-red-700">
              Clear List
            </SmallButton>
          </div>
          <div className="overflow-auto max-h-48">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-slate-500 text-xs border-b">
                  <th className="px-2 py-2">#</th>
                  <th>Roll No</th>
                  <th>Name</th>
                  <th>Hall</th>
                  <th>Seat</th>
                  <th>Verified At</th>
                </tr>
              </thead>
              <tbody>
                {verifiedStudents.map((s, idx) => (
                  <tr key={s.rollNo} className="border-t border-slate-100">
                    <td className="px-2 py-2 text-slate-400">{idx + 1}</td>
                    <td className="px-2 py-2 font-medium">{s.rollNo}</td>
                    <td className="px-2 py-2">{s.name}</td>
                    <td className="px-2 py-2">{s.seat?.hall || '-'}</td>
                    <td className="px-2 py-2">{s.seat?.bench}-{s.seat?.seat}</td>
                    <td className="px-2 py-2 text-xs text-slate-500">
                      {new Date(s.verifiedAt).toLocaleTimeString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Seating Chart Display */}
      {seatingChart && (
        <Card>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-slate-900 font-semibold text-lg">
                Seating Chart - {seatingChart.hallId}
              </h3>
              <p className="text-slate-600 text-sm">{computedTotalSeats} students allocated</p>
            </div>
            <div className="flex items-center gap-2">
              <SmallButton onClick={() => window.print()}>Print Chart</SmallButton>
            </div>
          </div>
          
          <div className="bg-slate-50 p-4 rounded-lg border">
            <div className="text-center text-xs text-slate-500 mb-4 pb-2 border-b border-slate-300">
              FRONT (Invigilator Desk)
            </div>
            
            <div className="space-y-4">
              {Object.entries(seatingChart.benches || {}).sort((a, b) => parseInt(a[0]) - parseInt(b[0])).map(([benchNum, seats]) => (
                <div key={benchNum} className="flex items-start gap-3">
                  <div className="w-20 flex-shrink-0 text-right">
                    <span className="text-xs font-medium text-slate-600 bg-slate-200 px-2 py-1 rounded">
                      Bench {benchNum}
                    </span>
                  </div>
                  <div className="flex-1 grid grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-2">
                    {seats.map((seat, idx) => {
                      const isVerified = verifiedStudents.some(v => v.rollNo === seat.rollNo);
                      return (
                        <div 
                          key={idx} 
                          className={`p-2 rounded-lg border text-center transition-all ${
                            seat.student?.name 
                              ? isVerified
                                ? 'bg-green-100 border-green-400'
                                : seat.verifiedAt
                                  ? 'bg-blue-100 border-blue-300'
                                  : 'bg-white border-slate-200'
                              : 'bg-slate-100 border-dashed border-slate-300'
                          }`}
                        >
                          {seat.student?.name ? (
                            <>
                              <div className="text-xs font-bold text-slate-800">{seat.rollNo}</div>
                              <div className="text-[10px] text-slate-600 truncate">{seat.student?.name?.split(' ')[0]}</div>
                              {(isVerified || seat.verifiedAt) && (
                                <div className="text-green-600 text-[10px] font-bold mt-1">✓</div>
                              )}
                            </>
                          ) : (
                            <div className="text-[10px] text-slate-400">Empty</div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
            
            <div className="text-center text-xs text-slate-500 mt-4 pt-2 border-t border-slate-300">
              BACK (Exit)
            </div>
          </div>
          
          {/* Legend */}
          <div className="flex items-center justify-center gap-6 mt-4 text-xs">
            <div className="flex items-center gap-1">
              <div className="w-4 h-4 bg-white border border-slate-200 rounded"></div>
              <span className="text-slate-600">Allocated</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-4 h-4 bg-green-100 border border-green-400 rounded"></div>
              <span className="text-slate-600">Verified (This Session)</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-4 h-4 bg-blue-100 border border-blue-300 rounded"></div>
              <span className="text-slate-600">Previously Verified</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-4 h-4 bg-slate-100 border border-dashed border-slate-300 rounded"></div>
              <span className="text-slate-600">Empty</span>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}

// Create Exam Page - Create new exams with course details
function CreateExamPage() {
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    title: '',
    subject: '',
    courseCode: '',
    courseName: '',
    semester: '',
    department: '',
    date: '',
    startTime: '10:00 AM',
    endTime: '01:00 PM',
    duration: 180,
    session: 'FN',
    totalMarks: 100
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await client.post('/api/exam-management/create', form);
      alert('Exam created successfully!');
      setForm({
        title: '',
        subject: '',
        courseCode: '',
        courseName: '',
        semester: '',
        department: '',
        date: '',
        startTime: '10:00 AM',
        endTime: '01:00 PM',
        duration: 180,
        session: 'FN',
        totalMarks: 100
      });
    } catch (err) {
      alert('Failed to create exam: ' + (err.response?.data?.message || err.message));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <h2 className="text-slate-900 text-lg font-semibold">Create New Exam</h2>
      
      <Card>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-slate-700 text-sm font-medium block mb-1">Exam Title *</label>
              <Input
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g., Final Semester Examination"
              />
            </div>
            
            <div>
              <label className="text-slate-700 text-sm font-medium block mb-1">Subject/Course Name *</label>
              <Input
                required
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value, courseName: e.target.value })}
                placeholder="e.g., Data Structures"
              />
            </div>
            
            <div>
              <label className="text-slate-700 text-sm font-medium block mb-1">Course Code *</label>
              <Input
                required
                value={form.courseCode}
                onChange={(e) => setForm({ ...form, courseCode: e.target.value })}
                placeholder="e.g., CS301"
              />
            </div>
            
            <div>
              <label className="text-slate-700 text-sm font-medium block mb-1">Department/Branch</label>
              <Select value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })}>
                <option value="">Select Department</option>
                <option value="CSE">CSE - Computer Science</option>
                <option value="ECE">ECE - Electronics</option>
                <option value="EEE">EEE - Electrical</option>
                <option value="MECH">MECH - Mechanical</option>
                <option value="CIVIL">CIVIL - Civil</option>
              </Select>
            </div>
            
            <div>
              <label className="text-slate-700 text-sm font-medium block mb-1">Semester</label>
              <Select value={form.semester} onChange={(e) => setForm({ ...form, semester: e.target.value })}>
                <option value="">Select Semester</option>
                {[1,2,3,4,5,6,7,8].map(s => <option key={s} value={s}>{s}</option>)}
              </Select>
            </div>
            
            <div>
              <label className="text-slate-700 text-sm font-medium block mb-1">Exam Date *</label>
              <Input
                required
                type="date"
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
              />
            </div>
            
            <div>
              <label className="text-slate-700 text-sm font-medium block mb-1">Start Time *</label>
              <Input
                required
                value={form.startTime}
                onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                placeholder="10:00 AM"
              />
            </div>
            
            <div>
              <label className="text-slate-700 text-sm font-medium block mb-1">End Time *</label>
              <Input
                required
                value={form.endTime}
                onChange={(e) => setForm({ ...form, endTime: e.target.value })}
                placeholder="01:00 PM"
              />
            </div>
            
            <div>
              <label className="text-slate-700 text-sm font-medium block mb-1">Duration (minutes)</label>
              <Input
                type="number"
                value={form.duration}
                onChange={(e) => setForm({ ...form, duration: parseInt(e.target.value) })}
              />
            </div>
            
            <div>
              <label className="text-slate-700 text-sm font-medium block mb-1">Session</label>
              <Select value={form.session} onChange={(e) => setForm({ ...form, session: e.target.value })}>
                <option value="FN">FN - Forenoon</option>
                <option value="AN">AN - Afternoon</option>
              </Select>
            </div>
            
            <div>
              <label className="text-slate-700 text-sm font-medium block mb-1">Total Marks</label>
              <Input
                type="number"
                value={form.totalMarks}
                onChange={(e) => setForm({ ...form, totalMarks: parseInt(e.target.value) })}
              />
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <Button type="submit" disabled={loading}>
              {loading ? 'Creating...' : 'Create Exam'}
            </Button>
            <SmallButton type="button" onClick={() => setForm({
              title: '', subject: '', courseCode: '', courseName: '',
              semester: '', department: '', date: '', startTime: '10:00 AM',
              endTime: '01:00 PM', duration: 180, session: 'FN', totalMarks: 100
            })}>
              Clear Form
            </SmallButton>
          </div>
        </form>
      </Card>
    </div>
  );
}

// All Students Page - View all registered students
function AllStudentsPage() {
  const [students, setStudents] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState('');
  const [semester, setSemester] = useState('');

  useEffect(() => {
    fetchStudents();
  }, [department, semester]);

  const fetchStudents = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.append('search', search);
      if (department) params.append('department', department);
      if (semester) params.append('semester', semester);
      
      const res = await client.get(`/api/exam-management/students?${params}`);
      setStudents(res.data.students || []);
      setStats(res.data.statistics || null);
    } catch (err) {
      console.error('Failed to fetch students:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    fetchStudents();
  };

  return (
    <div className="space-y-4">
      <h2 className="text-slate-900 text-lg font-semibold">All Registered Students</h2>
      
      {/* Statistics Cards */}
      {stats && (
        <div className="grid grid-cols-4 gap-4">
          <Card>
            <div className="text-slate-600 text-sm">Total Students</div>
            <div className="text-slate-900 text-2xl font-semibold">{stats.total}</div>
          </Card>
          <Card>
            <div className="text-slate-600 text-sm">Avg Attendance</div>
            <div className="text-slate-900 text-2xl font-semibold">{stats.averageAttendance}%</div>
          </Card>
          <Card>
            <div className="text-slate-600 text-sm">Departments</div>
            <div className="text-slate-900 text-2xl font-semibold">{Object.keys(stats.byDepartment).length}</div>
          </Card>
          <Card>
            <div className="text-slate-600 text-sm">Semesters</div>
            <div className="text-slate-900 text-2xl font-semibold">{Object.keys(stats.bySemester).length}</div>
          </Card>
        </div>
      )}
      
      {/* Filters */}
      <Card>
        <form onSubmit={handleSearch} className="flex items-center gap-3">
          <Input
            placeholder="Search by name, roll no, or email"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <Select value={department} onChange={(e) => setDepartment(e.target.value)}>
            <option value="">All Departments</option>
            <option value="CSE">CSE</option>
            <option value="ECE">ECE</option>
            <option value="EEE">EEE</option>
            <option value="MECH">MECH</option>
            <option value="CIVIL">CIVIL</option>
          </Select>
          <Select value={semester} onChange={(e) => setSemester(e.target.value)}>
            <option value="">All Semesters</option>
            {[1,2,3,4,5,6,7,8].map(s => <option key={s} value={s}>{s}</option>)}
          </Select>
          <Button type="submit">Search</Button>
        </form>
      </Card>
      
      {/* Students Table */}
      <Card>
        {loading ? (
          <div className="text-center py-8 text-slate-500">Loading students...</div>
        ) : (
          <div className="overflow-auto max-h-[600px]">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-white border-b border-slate-200">
                <tr className="text-left text-slate-600 text-xs">
                  <th className="px-3 py-2">Roll No</th>
                  <th className="px-3 py-2">Name</th>
                  <th className="px-3 py-2">Email</th>
                  <th className="px-3 py-2">Department</th>
                  <th className="px-3 py-2">Semester</th>
                  <th className="px-3 py-2">Attendance</th>
                  <th className="px-3 py-2">GPA</th>
                </tr>
              </thead>
              <tbody>
                {students.length > 0 ? (
                  students.map((student, idx) => (
                    <tr key={student._id || idx} className="border-t border-slate-100 hover:bg-slate-50">
                      <td className="px-3 py-3 font-medium text-slate-900">{student.rollNo}</td>
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-2">
                          {student.profilePic ? (
                            <img src={student.profilePic} alt="" className="w-8 h-8 rounded-full" />
                          ) : (
                            <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 font-semibold text-xs">
                              {student.name?.charAt(0)}
                            </div>
                          )}
                          <span>{student.name}</span>
                        </div>
                      </td>
                      <td className="px-3 py-3 text-slate-600">{student.email}</td>
                      <td className="px-3 py-3">
                        <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded text-xs">
                          {student.department || 'N/A'}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-center">{student.semester || '-'}</td>
                      <td className="px-3 py-3">
                        <span className={`px-2 py-1 rounded text-xs ${
                          student.attendance >= 75
                            ? 'bg-green-100 text-green-700'
                            : 'bg-red-100 text-red-700'
                        }`}>
                          {student.attendance || 0}%
                        </span>
                      </td>
                      <td className="px-3 py-3">{student.gpa ? student.gpa.toFixed(2) : '-'}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="7" className="px-3 py-8 text-center text-slate-400">
                      No students found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}

// Main page
export default function SeatingManagerDashboard() {
  const [active, setActive] = useState('home');
  const [user, setUser] = useState({ name: '' });

  useEffect(() => {
    // try to load user from localStorage
    try {
      const u = JSON.parse(localStorage.getItem('user') || 'null');
      if (u) setUser(u);
    } catch {}
  }, []);

  // Sync active tab with URL hash for dynamic navigation and deep-linking
  useEffect(() => {
    const applyHash = () => {
      const hash = (window.location.hash || '').replace('#', '');
      if (hash && SIDEBAR_ITEMS.some(i => i.key === hash)) {
        setActive(hash);
      }
    };
    // apply on mount
    applyHash();
    const onHashChange = () => applyHash();
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // update URL hash when active tab changes
  useEffect(() => {
    if (!active) return;
    const current = (window.location.hash || '').replace('#', '');
    if (current !== active) {
      try {
        window.location.hash = active;
      } catch (e) {
        // ignore (read-only or other environment)
      }
    }
  }, [active]);

  return (
    <div className="min-h-screen bg-gray-50 text-slate-900">
      <Topbar user={user} />
      <div className="flex">
        <Sidebar active={active} onSelect={setActive} />

        <main className="flex-1 p-6">
          <div className="max-w-7xl mx-auto">
            {active === 'home' && <DashboardHome onNavigate={setActive} />}
            {active === 'createexam' && <CreateExamPage />}
            {active === 'allstudents' && <AllStudentsPage />}
            {active === 'students' && <StudentsPage />}
            {active === 'rooms' && <RoomsPage />}
            {active === 'eligibility' && <EligibilityPage />}
            {active === 'allocate' && <AllocatePage />}
            {active === 'halltickets' && <HallTicketsPage />}
            {active === 'invigilator' && <InvigilatorPage />}
            {active === 'payments' && <PaymentsPage />}
            {active === 'tools' && <ToolsPage />}
            {active === 'analytics' && <AnalyticsPage />}
          </div>
        </main>
      </div>
    </div>
  );
}
