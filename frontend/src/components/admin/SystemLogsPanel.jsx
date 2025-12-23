// src/components/admin/SystemLogsPanel.jsx
import React, { useEffect, useMemo, useState } from "react";
import client from "../../api/client";

/**
 * SystemLogsPanel
 *
 * Expected backend APIs:
 * GET    /api/admin/logs
 *   query params: q, level, source, from, to, limit
 *
 * PUT    /api/admin/logs/:id/resolve       { adminId }
 * PUT    /api/admin/logs/:id/mark-important{ adminId }
 *
 * Log shape (example):
 * {
 *   _id,
 *   level: "info" | "warning" | "error" | "security",
 *   source: "auth" | "payments" | "events" | "seating" | "ai" | "system" | ...
 *   message,
 *   details,     // object or string
 *   meta,        // { ip, userAgent, userId, userName, ... }
 *   createdAt,
 *   resolved: boolean,
 *   important: boolean
 * }
 */

const LEVEL_FILTERS = [
  { key: "all", label: "All Levels" },
  { key: "info", label: "Info" },
  { key: "warning", label: "Warning" },
  { key: "error", label: "Error" },
  { key: "security", label: "Security" },
];

const SOURCE_FILTERS = [
  { key: "all", label: "All Modules" },
  { key: "auth", label: "Auth / Login" },
  { key: "payments", label: "Payments" },
  { key: "events", label: "Events" },
  { key: "exams", label: "Exams" },
  { key: "seating", label: "Seating" },
  { key: "notes", label: "Notes" },
  { key: "ai", label: "AI / Chatbot" },
  { key: "system", label: "System Core" },
];

const SORT_OPTIONS = [
  { key: "newest", label: "Newest First" },
  { key: "oldest", label: "Oldest First" },
  { key: "severity", label: "Severity (High → Low)" },
];

const TIME_RANGES = [
  { label: "All time", value: "all" },
  { label: "Today", value: "today" },
  { label: "Last 7 days", value: "7" },
  { label: "Last 30 days", value: "30" },
];

// Simple highlight helper
function Highlight({ text, query }) {
  if (!query) return text;
  if (!text) return "";
  const lower = text.toLowerCase();
  const q = query.toLowerCase();
  const idx = lower.indexOf(q);
  if (idx === -1) return text;
  return (
    <>
      {text.slice(0, idx)}
      <span className="bg-yellow-200">
        {text.slice(idx, idx + q.length)}
      </span>
      {text.slice(idx + q.length)}
    </>
  );
}

// Badge color by level
function levelBadgeClasses(level) {
  switch (level) {
    case "info":
      return "bg-sky-50 text-sky-700 border-sky-200";
    case "warning":
      return "bg-amber-50 text-amber-700 border-amber-200";
    case "error":
      return "bg-rose-50 text-rose-700 border-rose-200";
    case "security":
      return "bg-purple-50 text-purple-700 border-purple-200";
    default:
      return "bg-slate-50 text-slate-600 border-slate-200";
  }
}

// Slide-over full log details
function LogSlideOver({ log, onClose, onResolve, onMarkImportant }) {
  if (!log) return null;

  const createdStr = log.createdAt
    ? new Date(log.createdAt).toLocaleString()
    : "—";

  const levelClasses = levelBadgeClasses(log.level);

  const resolvedLabel = log.resolved ? "Resolved" : "Unresolved";

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex justify-end z-50">
      <div className="w-full max-w-lg bg-white h-full border-l border-slate-200 shadow-2xl animate-slideLeft flex flex-col">
        {/* HEADER */}
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">
              Log Details
            </h3>
            <p className="text-xs text-slate-500">
              {log.source?.toUpperCase() || "SYSTEM"} • {createdStr}
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 text-xl"
          >
            ✕
          </button>
        </div>

        {/* BODY */}
        <div className="p-6 overflow-y-auto space-y-5 text-sm">
          {/* LEVEL + STATUS */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span
              className={`inline-flex items-center px-2 py-1 rounded-full border font-medium capitalize ${levelClasses}`}
            >
              Level: {log.level}
            </span>
            <span
              className={`inline-flex items-center px-2 py-1 rounded-full border text-[11px] ${
                log.resolved
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                  : "bg-amber-50 text-amber-700 border-amber-200"
              }`}
            >
              {resolvedLabel}
            </span>
            {log.important && (
              <span className="inline-flex items-center px-2 py-1 rounded-full border border-indigo-200 bg-indigo-50 text-indigo-700 text-[11px]">
                ★ Important
              </span>
            )}
          </div>

          {/* MESSAGE */}
          <div>
            <h4 className="text-xs font-semibold text-slate-700 mb-1">
              Message
            </h4>
            <p className="text-sm text-slate-900 whitespace-pre-line">
              {log.message}
            </p>
          </div>

          {/* DETAILS */}
          <div>
            <h4 className="text-xs font-semibold text-slate-700 mb-1">
              Details
            </h4>
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs whitespace-pre-wrap">
              {typeof log.details === "string"
                ? log.details
                : JSON.stringify(log.details, null, 2)}
            </div>
          </div>

          {/* META */}
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="border border-slate-200 rounded-xl p-3">
              <p className="text-[11px] text-slate-500">IP Address</p>
              <p className="font-semibold text-slate-800 mt-1">
                {log.meta?.ip || "—"}
              </p>
            </div>
            <div className="border border-slate-200 rounded-xl p-3">
              <p className="text-[11px] text-slate-500">User Agent</p>
              <p className="font-semibold text-slate-800 mt-1 break-words">
                {log.meta?.userAgent || "—"}
              </p>
            </div>
            <div className="border border-slate-200 rounded-xl p-3">
              <p className="text-[11px] text-slate-500">User</p>
              <p className="font-semibold text-slate-800 mt-1">
                {log.meta?.userName || "System"}
              </p>
              {log.meta?.userEmail && (
                <p className="text-[11px] text-slate-500">
                  {log.meta.userEmail}
                </p>
              )}
            </div>
            <div className="border border-slate-200 rounded-xl p-3">
              <p className="text-[11px] text-slate-500">User ID</p>
              <p className="font-semibold text-slate-800 mt-1">
                {log.meta?.userId || "—"}
              </p>
            </div>
          </div>

          {/* ACTIONS */}
          <div className="flex flex-wrap items-center justify-between gap-2 mt-4">
            <button
              onClick={() => onResolve(log._id)}
              className="px-3 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
            >
              Mark as Resolved
            </button>
            <button
              onClick={() => onMarkImportant(log._id)}
              className="px-3 py-2 rounded-xl bg-indigo-50 text-indigo-700 text-xs font-semibold border border-indigo-200 hover:bg-indigo-100"
            >
              Toggle Important
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// MAIN PANEL
export default function SystemLogsPanel({
  poll,
  pollInterval,
  query,
  adminId,
  limit,
  showFilters,
}) {
  const [logs, setLogs] = useState([]);
  const [filtered, setFiltered] = useState([]);

  const [level, setLevel] = useState("all");
  const [source, setSource] = useState("all");
  const [timeRange, setTimeRange] = useState("all");
  const [sort, setSort] = useState("newest");
  const [showOnlyImportant, setShowOnlyImportant] = useState(false);
  const [showOnlyUnresolved, setShowOnlyUnresolved] = useState(false);

  const [page, setPage] = useState(1);
  const pageSize = limit || 12;

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [lastUpdated, setLastUpdated] = useState(null);
  const [slideLog, setSlideLog] = useState(null);

  const fetchLogs = async () => {
    setLoading(true);
    setError("");

    let from;
    if (timeRange === "today") {
      const d = new Date();
      from = new Date(d.getFullYear(), d.getMonth(), d.getDate()).toISOString();
    } else if (timeRange === "7") {
      from = new Date(Date.now() - 7 * 86400000).toISOString();
    } else if (timeRange === "30") {
      from = new Date(Date.now() - 30 * 86400000).toISOString();
    }

    try {
      const res = await client.get("/api/admin/logs", {
        params: {
          q: query || "",
          level: level === "all" ? undefined : level,
          source: source === "all" ? undefined : source,
          from,
          limit: 500, // get more and filter client-side
        },
      });

      setLogs(res.data || []);
      setLastUpdated(new Date().toISOString());
    } catch (err) {
      console.error("Failed to load logs", err);
      setError("Failed to load logs.");
    } finally {
      setLoading(false);
    }
  };

  // Initial + filters
  useEffect(() => {
    fetchLogs();
  }, [query, level, source, timeRange]);

  // Polling
  useEffect(() => {
    if (!poll) return;
    const id = setInterval(fetchLogs, pollInterval);
    return () => clearInterval(id);
  }, [poll, pollInterval, query, level, source, timeRange]);

  // Post-filters & sort
  useEffect(() => {
    let list = [...logs];

    if (showOnlyImportant) {
      list = list.filter((l) => l.important);
    }

    if (showOnlyUnresolved) {
      list = list.filter((l) => !l.resolved);
    }

    // sort
    list.sort((a, b) => {
      if (sort === "newest")
        return new Date(b.createdAt) - new Date(a.createdAt);
      if (sort === "oldest")
        return new Date(a.createdAt) - new Date(b.createdAt);
      if (sort === "severity") {
        const rank = { security: 4, error: 3, warning: 2, info: 1 };
        return (rank[b.level] || 0) - (rank[a.level] || 0);
      }
      return 0;
    });

    setFiltered(list);
    setPage(1);
  }, [logs, sort, showOnlyImportant, showOnlyUnresolved]);

  const totalPages = Math.ceil(filtered.length / pageSize);
  const pageData = filtered.slice((page - 1) * pageSize, page * pageSize);

  const formattedLastUpdated = useMemo(() => {
    if (!lastUpdated) return "Never";
    try {
      return new Date(lastUpdated).toLocaleTimeString();
    } catch {
      return "Unknown";
    }
  }, [lastUpdated]);

  // Stats summary
  const stats = useMemo(() => {
    const total = filtered.length;
    const errorCount = filtered.filter((l) => l.level === "error").length;
    const warnCount = filtered.filter((l) => l.level === "warning").length;
    const securityCount = filtered.filter((l) => l.level === "security").length;
    const unresolved = filtered.filter((l) => !l.resolved).length;
    return { total, errorCount, warnCount, securityCount, unresolved };
  }, [filtered]);

  // Actions
  const resolveLog = async (id) => {
    try {
      await client.put(`/api/admin/logs/${id}/resolve`, { adminId });
      fetchLogs();
    } catch (err) {
      console.error(err);
      alert("Failed to mark as resolved");
    }
  };

  const markImportant = async (id) => {
    try {
      await client.put(`/api/admin/logs/${id}/mark-important`, { adminId });
      fetchLogs();
    } catch (err) {
      console.error(err);
      alert("Failed to toggle important");
    }
  };

  const exportCSV = () => {
    if (!filtered.length) return;

    const header =
      "Time,Level,Source,Message,Resolved,Important,User,IP\n";
    const rows = filtered
      .map((l) =>
        [
          new Date(l.createdAt).toLocaleString(),
          l.level,
          l.source,
          JSON.stringify(l.message),
          l.resolved ? "yes" : "no",
          l.important ? "yes" : "no",
          l.meta?.userName || "System",
          l.meta?.ip || "",
        ].join(",")
      )
      .join("\n");

    const blob = new Blob([header + rows], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "system_logs.csv";
    a.click();
  };

  // ROW
  const Row = ({ log }) => {
    const timeStr = new Date(log.createdAt).toLocaleTimeString();
    const levelCls = levelBadgeClasses(log.level);

    return (
      <div
        className="grid grid-cols-12 gap-1 px-4 py-2 border-b border-slate-50 hover:bg-slate-50 text-[11px] cursor-pointer"
        onClick={() => setSlideLog(log)}
      >
        {/* time */}
        <div className="col-span-2 text-slate-600">{timeStr}</div>

        {/* level */}
        <div className="col-span-2">
          <span
            className={`inline-flex px-2 py-0.5 rounded-full border text-[10px] capitalize ${levelCls}`}
          >
            {log.level}
          </span>
        </div>

        {/* source */}
        <div className="col-span-2 text-slate-600 capitalize">
          {log.source || "system"}
        </div>

        {/* message */}
        <div className="col-span-4 text-slate-800 truncate">
          <Highlight text={log.message} query={query} />
        </div>

        {/* actions */}
        <div
          className="col-span-2 text-right space-x-2"
          onClick={(e) => e.stopPropagation()}
        >
          {!log.resolved && (
            <button
              onClick={() => resolveLog(log._id)}
              className="text-emerald-600 hover:text-emerald-800"
            >
              Resolve
            </button>
          )}
          <button
            onClick={() => markImportant(log._id)}
            className={`${
              log.important
                ? "text-indigo-700"
                : "text-slate-500 hover:text-indigo-700"
            }`}
          >
            ★
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {/* HEADER */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            System Logs
          </h3>
          <p className="text-[11px] text-slate-500">
            Audit trail of actions, errors and security events across the
            platform.
          </p>
        </div>
        <div className="flex items-center gap-2 text-[11px]">
          <span className="text-slate-500">
            Last update:{" "}
            <span className="font-semibold text-slate-800">
              {formattedLastUpdated}
            </span>
          </span>
          <button
            onClick={fetchLogs}
            className="px-2 py-1 rounded-xl bg-slate-50 border border-slate-200 hover:bg-slate-100"
          >
            Refresh
          </button>
        </div>
      </div>

      {/* STATS SUMMARY */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 text-xs">
        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
          <div className="text-[11px] text-slate-500">Total Logs</div>
          <div className="text-lg font-bold text-slate-900">
            {stats.total}
          </div>
        </div>
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200">
          <div className="text-[11px] text-slate-500">Errors</div>
          <div className="text-lg font-bold text-rose-700">
            {stats.errorCount}
          </div>
        </div>
        <div className="p-3 rounded-xl bg-amber-50 border border-amber-200">
          <div className="text-[11px] text-slate-500">Warnings</div>
          <div className="text-lg font-bold text-amber-700">
            {stats.warnCount}
          </div>
        </div>
        <div className="p-3 rounded-xl bg-purple-50 border border-purple-200">
          <div className="text-[11px] text-slate-500">Security</div>
          <div className="text-lg font-bold text-purple-700">
            {stats.securityCount}
          </div>
        </div>
        <div className="p-3 rounded-xl bg-slate-900 text-white border border-slate-900">
          <div className="text-[11px] text-slate-200">Unresolved</div>
          <div className="text-lg font-bold">{stats.unresolved}</div>
        </div>
      </div>

      {/* FILTER BAR */}
      {showFilters && (
        <div className="flex flex-wrap items-center gap-3 text-[11px]">
          <select
            value={level}
            onChange={(e) => setLevel(e.target.value)}
            className="px-3 py-1 rounded-xl border border-slate-200 bg-white"
          >
            {LEVEL_FILTERS.map((l) => (
              <option key={l.key} value={l.key}>
                {l.label}
              </option>
            ))}
          </select>

          <select
            value={source}
            onChange={(e) => setSource(e.target.value)}
            className="px-3 py-1 rounded-xl border border-slate-200 bg-white"
          >
            {SOURCE_FILTERS.map((s) => (
              <option key={s.key} value={s.key}>
                {s.label}
              </option>
            ))}
          </select>

          <select
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value)}
            className="px-3 py-1 rounded-xl border border-slate-200 bg-white"
          >
            {TIME_RANGES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="px-3 py-1 rounded-xl border border-slate-200 bg-white"
          >
            {SORT_OPTIONS.map((s) => (
              <option key={s.key} value={s.key}>
                {s.label}
              </option>
            ))}
          </select>

          <label className="flex items-center gap-1 text-slate-600 ml-2">
            <input
              type="checkbox"
              className="accent-indigo-500"
              checked={showOnlyImportant}
              onChange={(e) => setShowOnlyImportant(e.target.checked)}
            />
            <span>Important only</span>
          </label>

          <label className="flex items-center gap-1 text-slate-600">
            <input
              type="checkbox"
              className="accent-amber-500"
              checked={showOnlyUnresolved}
              onChange={(e) => setShowOnlyUnresolved(e.target.checked)}
            />
            <span>Unresolved only</span>
          </label>

          <button
            onClick={exportCSV}
            className="ml-auto px-3 py-1 rounded-xl bg-slate-800 text-white hover:bg-slate-900"
          >
            Export CSV
          </button>
        </div>
      )}

      {/* ERROR */}
      {error && (
        <div className="px-3 py-2 text-xs bg-rose-50 text-rose-700 rounded-xl border border-rose-200">
          {error}
        </div>
      )}

      {/* LOGS TABLE */}
      <div className="border border-slate-200 rounded-2xl bg-white overflow-hidden">
        <div className="grid grid-cols-12 px-4 py-2 bg-slate-50 border-b border-slate-100 text-[10px] font-semibold text-slate-600">
          <div className="col-span-2">Time</div>
          <div className="col-span-2">Level</div>
          <div className="col-span-2">Source</div>
          <div className="col-span-4">Message</div>
          <div className="col-span-2 text-right">Actions</div>
        </div>

        {loading ? (
          <div className="p-4 text-center text-xs text-slate-500">
            Loading logs…
          </div>
        ) : pageData.length === 0 ? (
          <div className="p-4 text-center text-xs text-slate-500">
            No logs found.
          </div>
        ) : (
          pageData.map((log) => <Row key={log._id} log={log} />)
        )}
      </div>

      {/* PAGINATION */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between text-[11px] mt-2">
          <button
            disabled={page === 1}
            onClick={() => setPage((p) => p - 1)}
            className="px-3 py-1 bg-slate-100 rounded-xl disabled:opacity-40"
          >
            Prev
          </button>
          <span className="text-slate-600">
            Page {page} of {totalPages}
          </span>
          <button
            disabled={page === totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="px-3 py-1 bg-slate-100 rounded-xl disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}

      {/* SLIDE-OVER */}
      {slideLog && (
        <LogSlideOver
          log={slideLog}
          onClose={() => setSlideLog(null)}
          onResolve={resolveLog}
          onMarkImportant={markImportant}
        />
      )}
    </div>
  );
}
