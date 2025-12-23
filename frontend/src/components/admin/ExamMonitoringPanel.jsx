// src/components/admin/ExamMonitoringPanel.jsx
import React, {
  useEffect,
  useMemo,
  useState,
} from "react";
import client from "../../api/client";

/**
 * Expected backend endpoint:
 * GET /api/admin/exams
 *  query params: q, status, department, mode
 *
 * Sample exam object shape:
 * {
 *   _id: "EX-001",
 *   name: "CSE 3-1 Mid 1",
 *   code: "CS301",
 *   department: "CSE",
 *   date: "2025-12-02T10:00:00Z",
 *   endTime: "2025-12-02T12:00:00Z",
 *   status: "upcoming" | "in-progress" | "completed" | "cancelled",
 *   mode: "offline" | "online",
 *   room: "Block A - 204",
 *   link: "https://exam-portal.com/..",
 *   invigilator: "Dr. X",
 *   studentsCount: 120,
 *   flagsCount: 3,
 *   suspiciousCount: 1,
 *   timeline: [{ title, time }]
 * }
 */

// FILTER OPTIONS
const STATUS_FILTERS = [
  { key: "all", label: "All Status" },
  { key: "upcoming", label: "Upcoming" },
  { key: "in-progress", label: "In Progress" },
  { key: "completed", label: "Completed" },
  { key: "cancelled", label: "Cancelled" },
];

const DEPT_FILTERS = [
  { key: "all", label: "All Departments" },
  { key: "CSE", label: "CSE" },
  { key: "ECE", label: "ECE" },
  { key: "EEE", label: "EEE" },
  { key: "MECH", label: "Mechanical" },
  { key: "CIVIL", label: "Civil" },
];

const MODE_FILTERS = [
  { key: "all", label: "All Modes" },
  { key: "offline", label: "Offline" },
  { key: "online", label: "Online" },
];

const SORT_OPTIONS = [
  { key: "time_asc", label: "Time (Earliest)" },
  { key: "time_desc", label: "Time (Latest)" },
  { key: "flags_desc", label: "Flags (High → Low)" },
  { key: "students_desc", label: "Students (High → Low)" },
];

// Highlight helper
function Highlight({ text, query }) {
  if (!query) return text;
  const lower = text.toLowerCase();
  const q = query.toLowerCase();
  const index = lower.indexOf(q);
  if (index === -1) return text;
  return (
    <>
      {text.slice(0, index)}
      <span className="bg-yellow-200">
        {text.slice(index, index + q.length)}
      </span>
      {text.slice(index + q.length)}
    </>
  );
}

// Mini stat card
function StatCard({ label, value, accent }) {
  const colors =
    accent === "green"
      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
      : accent === "blue"
      ? "bg-indigo-50 text-indigo-700 border-indigo-200"
      : accent === "amber"
      ? "bg-amber-50 text-amber-700 border-amber-200"
      : accent === "rose"
      ? "bg-rose-50 text-rose-700 border-rose-200"
      : "bg-slate-50 text-slate-600 border-slate-200";

  return (
    <div className={`px-4 py-3 rounded-2xl border text-xs ${colors}`}>
      <div className="text-[11px] font-medium">{label}</div>
      <div className="text-lg font-bold mt-1">{value}</div>
    </div>
  );
}

// Slide-over exam details
function ExamDetailsSlideOver({
  exam,
  onClose,
  onStatusChange,
  onClearFlags,
}) {
  if (!exam) return null;

  const startStr = exam.date
    ? new Date(exam.date).toLocaleString()
    : "—";
  const endStr = exam.endTime
    ? new Date(exam.endTime).toLocaleString()
    : "—";

  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex justify-end">
      <div className="w-full max-w-lg bg-white h-full border-l border-slate-200 shadow-2xl animate-slideLeft flex flex-col">
        {/* HEADER */}
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-slate-800">
            Exam Details
          </h3>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 text-xl"
          >
            ✕
          </button>
        </div>

        {/* BODY */}
        <div className="p-6 overflow-y-auto space-y-5">
          {/* Header info */}
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              {exam.name}
            </h2>
            <p className="text-sm text-slate-500">
              {exam.code} • {exam.department} Dept
            </p>
          </div>

          {/* Status & Mode */}
          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            <span
              className={`px-2 py-1 rounded-full border capitalize ${
                exam.status === "in-progress"
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                  : exam.status === "upcoming"
                  ? "bg-amber-50 text-amber-700 border-amber-200"
                  : exam.status === "completed"
                  ? "bg-slate-100 text-slate-700 border-slate-200"
                  : "bg-rose-50 text-rose-700 border-rose-200"
              }`}
            >
              Status: {exam.status}
            </span>
            <span className="px-2 py-1 rounded-full border bg-slate-50 text-slate-700 capitalize">
              Mode: {exam.mode}
            </span>
            {exam.flagsCount > 0 && (
              <span className="px-2 py-1 rounded-full border bg-rose-50 text-rose-700 border-rose-200">
                Flags: {exam.flagsCount}
              </span>
            )}
          </div>

          {/* Times */}
          <div className="grid grid-cols-2 gap-3 text-xs text-slate-600">
            <div className="border border-slate-200 rounded-xl p-3">
              <div className="font-semibold text-slate-800">Start Time</div>
              <div>{startStr}</div>
            </div>
            <div className="border border-slate-200 rounded-xl p-3">
              <div className="font-semibold text-slate-800">End Time</div>
              <div>{endStr}</div>
            </div>
          </div>

          {/* Counts */}
          <div className="grid grid-cols-2 gap-3 text-xs text-slate-700">
            <div className="border border-slate-200 rounded-xl p-3">
              <div className="text-[11px] text-slate-500">
                Registered Students
              </div>
              <div className="text-lg font-semibold mt-1">
                {exam.studentsCount ?? 0}
              </div>
            </div>
            <div className="border border-slate-200 rounded-xl p-3">
              <div className="text-[11px] text-slate-500">
                Suspicious Events
              </div>
              <div className="text-lg font-semibold mt-1 text-rose-600">
                {exam.suspiciousCount ?? 0}
              </div>
            </div>
          </div>

          {/* Location / Room */}
          <div className="space-y-1 text-sm text-slate-700">
            <p>
              <strong>Invigilator:</strong> {exam.invigilator || "—"}
            </p>
            {exam.mode === "offline" ? (
              <p>
                <strong>Room:</strong> {exam.room || "—"}
              </p>
            ) : (
              <p>
                <strong>Exam Link:</strong>{" "}
                {exam.link ? (
                  <a
                    href={exam.link}
                    target="_blank"
                    rel="noreferrer"
                    className="text-indigo-600 underline"
                  >
                    {exam.link}
                  </a>
                ) : (
                  "—"
                )}
              </p>
            )}
          </div>

          {/* Timeline */}
          <div>
            <h4 className="text-sm font-semibold text-slate-800 mb-2">
              Exam Timeline
            </h4>
            <div className="border-l-2 border-slate-200 pl-4 space-y-3 text-xs">
              {exam.timeline && exam.timeline.length ? (
                exam.timeline.map((t, i) => (
                  <div key={i}>
                    <div className="font-semibold text-slate-800">
                      {t.title}
                    </div>
                    <div className="text-slate-500">
                      {new Date(t.time).toLocaleString()}
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-slate-500">
                  No timeline data available.
                </div>
              )}
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-wrap items-center justify-between gap-2 mt-4">
            <div className="flex gap-2">
              {exam.status !== "in-progress" && (
                <button
                  onClick={() => onStatusChange(exam._id, "in-progress")}
                  className="px-3 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                >
                  Mark In-Progress
                </button>
              )}
              {exam.status !== "completed" && (
                <button
                  onClick={() => onStatusChange(exam._id, "completed")}
                  className="px-3 py-2 rounded-xl bg-slate-800 text-white text-xs font-semibold hover:bg-slate-900"
                >
                  Mark Completed
                </button>
              )}
              {exam.status !== "cancelled" && (
                <button
                  onClick={() => onStatusChange(exam._id, "cancelled")}
                  className="px-3 py-2 rounded-xl bg-rose-50 text-rose-700 text-xs font-semibold border border-rose-200 hover:bg-rose-100"
                >
                  Cancel Exam
                </button>
              )}
            </div>

            {exam.flagsCount > 0 && (
              <button
                onClick={() => onClearFlags(exam._id)}
                className="px-3 py-2 rounded-xl bg-white text-xs border border-slate-300 hover:bg-slate-50"
              >
                Mark as Clean (Reset Flags)
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================
// MAIN PANEL COMPONENT
// ============================================================
export default function ExamMonitoringPanel({
  poll,
  pollInterval,
  query,
  adminId,
}) {
  const [exams, setExams] = useState([]);
  const [filtered, setFiltered] = useState([]);

  const [status, setStatus] = useState("all");
  const [department, setDepartment] = useState("all");
  const [mode, setMode] = useState("all");
  const [sort, setSort] = useState("time_asc");

  const [page, setPage] = useState(1);
  const pageSize = 8;

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [slideExam, setSlideExam] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);

  const fetchExams = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await client.get("/api/admin/exams", {
        params: {
          q: query || "",
          status: status === "all" ? undefined : status,
          department: department === "all" ? undefined : department,
          mode: mode === "all" ? undefined : mode,
        },
      });
      setExams(res.data || []);
      setLastUpdated(new Date().toISOString());
    } catch (err) {
      console.error("Failed to load exams", err);
      setError("Failed to load exams.");
    } finally {
      setLoading(false);
    }
  };

  // initial + filter change
  useEffect(() => {
    fetchExams();
  }, [query, status, department, mode]);

  // polling
  useEffect(() => {
    if (!poll) return;
    const id = setInterval(fetchExams, pollInterval);
    return () => clearInterval(id);
  }, [poll, pollInterval, query, status, department, mode]);

  // process/sort
  useEffect(() => {
    let list = [...exams];
    list.sort((a, b) => {
      if (sort === "time_asc") {
        return new Date(a.date) - new Date(b.date);
      }
      if (sort === "time_desc") {
        return new Date(b.date) - new Date(a.date);
      }
      if (sort === "flags_desc") {
        return (b.flagsCount || 0) - (a.flagsCount || 0);
      }
      if (sort === "students_desc") {
        return (b.studentsCount || 0) - (a.studentsCount || 0);
      }
      return 0;
    });
    setFiltered(list);
  }, [exams, sort]);

  const totalPages = Math.ceil(filtered.length / pageSize);
  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  // Summary stats
  const stats = useMemo(() => {
    let upcoming = 0;
    let inProgress = 0;
    let completed = 0;
    let cancelled = 0;
    let totalFlags = 0;

    filtered.forEach((e) => {
      if (e.status === "upcoming") upcoming++;
      if (e.status === "in-progress") inProgress++;
      if (e.status === "completed") completed++;
      if (e.status === "cancelled") cancelled++;
      totalFlags += e.flagsCount || 0;
    });

    return {
      total: filtered.length,
      upcoming,
      inProgress,
      completed,
      cancelled,
      totalFlags,
    };
  }, [filtered]);

  const formattedLastUpdated = useMemo(() => {
    if (!lastUpdated) return "Never";
    try {
      return new Date(lastUpdated).toLocaleTimeString();
    } catch {
      return "Unknown";
    }
  }, [lastUpdated]);

  // Actions
  const handleStatusChange = async (examId, newStatus) => {
    try {
      await client.put(`/api/admin/exams/${examId}/status`, {
        status: newStatus,
        adminId,
      });
      fetchExams();
    } catch (err) {
      console.error(err);
      alert("Failed to update exam status");
    }
  };

  const handleClearFlags = async (examId) => {
    try {
      await client.put(`/api/admin/exams/${examId}/clear-flags`, {
        adminId,
      });
      fetchExams();
    } catch (err) {
      console.error(err);
      alert("Failed to clear flags");
    }
  };

  // Row component
  const ExamRow = ({ e }) => {
    const dateStr = e.date ? new Date(e.date).toLocaleTimeString() : "—";
    const flags = e.flagsCount || 0;

    return (
      <div
        className="grid grid-cols-12 px-4 py-2 text-[11px] border-b border-slate-50 hover:bg-slate-50 cursor-pointer"
        onClick={() => setSlideExam(e)}
      >
        {/* name */}
        <div className="col-span-4 font-semibold text-slate-800">
          <Highlight text={e.name} query={query} />
          <div className="text-slate-500 text-[10px]">
            {e.code} • {e.department}
          </div>
        </div>
        {/* status */}
        <div className="col-span-2 flex flex-col gap-1">
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] border capitalize w-max ${
              e.status === "in-progress"
                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                : e.status === "upcoming"
                ? "bg-amber-50 text-amber-700 border-amber-200"
                : e.status === "completed"
                ? "bg-slate-100 text-slate-700 border-slate-200"
                : "bg-rose-50 text-rose-700 border-rose-200"
            }`}
          >
            {e.status}
          </span>
          <span className="capitalize text-slate-500 text-[10px]">
            {e.mode}
          </span>
        </div>
        {/* time */}
        <div className="col-span-2 text-slate-600">
          {dateStr}
          <div className="text-[10px] text-slate-400">Start</div>
        </div>
        {/* students/flags */}
        <div className="col-span-2 text-slate-600">
          {e.studentsCount ?? 0} students
          <div className="text-[10px] text-rose-500">
            {flags} flags
          </div>
        </div>
        {/* actions */}
        <div
          className="col-span-2 text-right space-x-2"
          onClick={(ev) => ev.stopPropagation()}
        >
          {e.status !== "in-progress" && (
            <button
              className="text-emerald-600 hover:text-emerald-800"
              onClick={() => handleStatusChange(e._id, "in-progress")}
            >
              Start
            </button>
          )}
          {e.status !== "completed" && (
            <button
              className="text-slate-600 hover:text-slate-800"
              onClick={() => handleStatusChange(e._id, "completed")}
            >
              End
            </button>
          )}
        </div>
      </div>
    );
  };

  // RENDER
  return (
    <div className="space-y-5">
      {/* HEADER */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            Exam Monitoring
          </h3>
          <p className="text-[11px] text-slate-500">
            Track exam sessions, suspicious flags and live activity.
          </p>
        </div>
        <div className="text-[11px] text-slate-500">
          Last update:{" "}
          <span className="font-semibold text-slate-800">
            {formattedLastUpdated}
          </span>
        </div>
      </div>

      {/* SUMMARY STATS */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <StatCard label="Total Exams" value={stats.total} accent="blue" />
        <StatCard label="Upcoming" value={stats.upcoming} accent="amber" />
        <StatCard
          label="In-Progress"
          value={stats.inProgress}
          accent="green"
        />
        <StatCard
          label="Completed"
          value={stats.completed}
          accent=""
        />
        <StatCard
          label="Total Flags"
          value={stats.totalFlags}
          accent="rose"
        />
      </div>

      {/* FILTERS */}
      <div className="flex flex-wrap items-center gap-3 text-[11px]">
        <select
          value={status}
          onChange={(e) => {
            setPage(1);
            setStatus(e.target.value);
          }}
          className="px-3 py-1 border border-slate-200 rounded-xl bg-white"
        >
          {STATUS_FILTERS.map((s) => (
            <option key={s.key} value={s.key}>
              {s.label}
            </option>
          ))}
        </select>

        <select
          value={department}
          onChange={(e) => {
            setPage(1);
            setDepartment(e.target.value);
          }}
          className="px-3 py-1 border border-slate-200 rounded-xl bg-white"
        >
          {DEPT_FILTERS.map((d) => (
            <option key={d.key} value={d.key}>
              {d.label}
            </option>
          ))}
        </select>

        <select
          value={mode}
          onChange={(e) => {
            setPage(1);
            setMode(e.target.value);
          }}
          className="px-3 py-1 border border-slate-200 rounded-xl bg-white"
        >
          {MODE_FILTERS.map((m) => (
            <option key={m.key} value={m.key}>
              {m.label}
            </option>
          ))}
        </select>

        <select
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          className="px-3 py-1 border border-slate-200 rounded-xl bg-white"
        >
          {SORT_OPTIONS.map((s) => (
            <option key={s.key} value={s.key}>
              {s.label}
            </option>
          ))}
        </select>

        <button
          onClick={fetchExams}
          className="px-3 py-1 border border-slate-200 rounded-xl bg-slate-50 hover:bg-slate-100"
        >
          Refresh
        </button>
      </div>

      {/* ERROR */}
      {error && (
        <div className="text-xs px-3 py-2 rounded-xl bg-rose-50 text-rose-700 border border-rose-200">
          {error}
        </div>
      )}

      {/* TABLE */}
      <div className="border border-slate-200 rounded-2xl bg-white overflow-hidden">
        <div className="grid grid-cols-12 px-4 py-2 text-[10px] font-semibold text-slate-500 bg-slate-50 border-b border-slate-100">
          <div className="col-span-4">Exam</div>
          <div className="col-span-2">Status / Mode</div>
          <div className="col-span-2">Start Time</div>
          <div className="col-span-2">Students / Flags</div>
          <div className="col-span-2 text-right">Actions</div>
        </div>

        {loading ? (
          <div className="p-4 text-center text-xs text-slate-500">
            Loading exams…
          </div>
        ) : paginated.length === 0 ? (
          <div className="p-4 text-center text-xs text-slate-500">
            No exams found for selected filters.
          </div>
        ) : (
          paginated.map((e) => <ExamRow key={e._id} e={e} />)
        )}
      </div>

      {/* PAGINATION */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between text-[11px] mt-2">
          <button
            disabled={page === 1}
            onClick={() => setPage((p) => p - 1)}
            className="px-3 py-1 rounded-xl bg-slate-100 disabled:opacity-40"
          >
            Prev
          </button>
          <span className="text-slate-600">
            Page {page} of {totalPages}
          </span>
          <button
            disabled={page === totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="px-3 py-1 rounded-xl bg-slate-100 disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}

      {/* SLIDE-OVER */}
      {slideExam && (
        <ExamDetailsSlideOver
          exam={slideExam}
          onClose={() => setSlideExam(null)}
          onStatusChange={handleStatusChange}
          onClearFlags={handleClearFlags}
        />
      )}
    </div>
  );
}
