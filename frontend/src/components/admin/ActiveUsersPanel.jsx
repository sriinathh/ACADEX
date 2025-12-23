// src/components/admin/ActiveUsersPanel.jsx
import React, { useEffect, useMemo, useState } from "react";
import client from "../../api/client";

/**
 * ActiveUsersPanel
 *
 * Props:
 *  - poll: boolean              // enable/disable polling
 *  - pollInterval: number       // ms
 *  - query: string              // global search from topbar
 *
 * Endpoint it expects:
 *  GET /api/admin/active-users
 *  Optional query params: q, role, status
 *
 * Sample response shape (you can adjust backend to match):
 * {
 *   onlineCount: 23,
 *   studentsOnline: 18,
 *   facultyOnline: 5,
 *   activeInLast5Min: 15,
 *   activeInLast30Min: 21,
 *   sessions: [
 *     {
 *       sessionId: "...",
 *       userId: "...",
 *       name: "Srinath",
 *       email: "sri@example.com",
 *       role: "student" | "faculty" | "admin",
 *       lastSeen: "2025-12-02T11:30:00.000Z",
 *       device: "web" | "mobile",
 *       ip: "192.168.1.10",
 *       location: "Hyderabad, IN",
 *       status: "active" | "idle"
 *     },
 *     ...
 *   ]
 * }
 */

const ROLE_FILTERS = [
  { key: "all", label: "All roles" },
  { key: "student", label: "Students" },
  { key: "faculty", label: "Faculty" },
  { key: "admin", label: "Admins" },
];

const STATUS_FILTERS = [
  { key: "all", label: "All states" },
  { key: "active", label: "Active now" },
  { key: "idle", label: "Idle" },
];

const DEVICE_FILTERS = [
  { key: "all", label: "All devices" },
  { key: "web", label: "Web" },
  { key: "mobile", label: "Mobile" },
];

function InfoChip({ label, value, accent }) {
  const color =
    accent === "green"
      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
      : accent === "blue"
      ? "bg-sky-50 text-sky-700 border-sky-200"
      : accent === "amber"
      ? "bg-amber-50 text-amber-700 border-amber-200"
      : "bg-slate-50 text-slate-600 border-slate-200";

  return (
    <div className={`px-3 py-2 rounded-2xl border text-xs ${color}`}>
      <div className="text-[11px] font-medium">{label}</div>
      <div className="text-sm font-semibold">{value}</div>
    </div>
  );
}

function SessionRow({ s }) {
  const lastSeenStr = s.lastSeen
    ? new Date(s.lastSeen).toLocaleTimeString()
    : "—";

  const statusColor =
    s.status === "active"
      ? "bg-emerald-100 text-emerald-700 border-emerald-200"
      : "bg-slate-100 text-slate-600 border-slate-200";

  return (
    <div className="grid grid-cols-12 gap-2 px-3 py-2 text-[11px] border-b border-slate-50 hover:bg-slate-50/70 transition">
      <div className="col-span-4 flex flex-col">
        <span className="font-semibold text-slate-800 truncate">
          {s.name || "Unknown user"}
        </span>
        <span className="text-slate-500 truncate">{s.email}</span>
      </div>

      <div className="col-span-2 flex flex-col">
        <span className="capitalize text-slate-700 font-medium">
          {s.role || "user"}
        </span>
        <span
          className={`inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded-full border ${statusColor}`}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          {s.status || "active"}
        </span>
      </div>

      <div className="col-span-2 flex flex-col">
        <span className="text-slate-700 font-medium">{lastSeenStr}</span>
        <span className="text-slate-400">Last seen</span>
      </div>

      <div className="col-span-2 flex flex-col">
        <span className="capitalize text-slate-700 font-medium">
          {s.device || "web"}
        </span>
        <span className="text-slate-400">Device</span>
      </div>

      <div className="col-span-2 flex flex-col text-right">
        <span className="text-slate-700 font-medium">
          {s.location || "Unknown"}
        </span>
        <span className="text-slate-400">{s.ip || "—"}</span>
      </div>
    </div>
  );
}

function MiniBar({ label, value, total, accent }) {
  const percentage = total > 0 ? Math.round((value / total) * 100) : 0;
  const barColor =
    accent === "indigo"
      ? "bg-indigo-500"
      : accent === "sky"
      ? "bg-sky-500"
      : accent === "emerald"
      ? "bg-emerald-500"
      : "bg-slate-400";

  return (
    <div className="flex flex-col gap-1 text-[11px]">
      <div className="flex items-center justify-between">
        <span className="text-slate-500">{label}</span>
        <span className="font-semibold text-slate-800">
          {value} ({percentage}%)
        </span>
      </div>
      <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
        <div
          className={`h-full ${barColor} rounded-full transition-all`}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}

export default function ActiveUsersPanel({ poll, pollInterval, query }) {
  const [summary, setSummary] = useState({
    onlineCount: 0,
    studentsOnline: 0,
    facultyOnline: 0,
    activeInLast5Min: 0,
    activeInLast30Min: 0,
  });
  const [sessions, setSessions] = useState([]);

  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [deviceFilter, setDeviceFilter] = useState("all");

  const [viewMode, setViewMode] = useState("table"); // "table" | "cards"
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);

  const fetchActiveUsers = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await client.get("/api/admin/active-users", {
        params: {
          q: query || "",
          role: roleFilter === "all" ? undefined : roleFilter,
          status: statusFilter === "all" ? undefined : statusFilter,
          device: deviceFilter === "all" ? undefined : deviceFilter,
        },
      });

      const data = res.data || {};
      setSummary({
        onlineCount: data.onlineCount ?? 0,
        studentsOnline: data.studentsOnline ?? 0,
        facultyOnline: data.facultyOnline ?? 0,
        activeInLast5Min: data.activeInLast5Min ?? 0,
        activeInLast30Min: data.activeInLast30Min ?? 0,
      });
      setSessions(data.sessions || []);
      setLastUpdated(new Date().toISOString());
    } catch (err) {
      console.error("Failed to fetch active users", err);
      setError("Unable to load active user data.");
    } finally {
      setLoading(false);
    }
  };

  // initial + filter/query change
  useEffect(() => {
    fetchActiveUsers();
  }, [query, roleFilter, statusFilter, deviceFilter]);

  // polling
  useEffect(() => {
    if (!poll) return;
    const id = setInterval(fetchActiveUsers, pollInterval);
    return () => clearInterval(id);
  }, [poll, pollInterval, query, roleFilter, statusFilter, deviceFilter]);

  const filteredSessions = useMemo(() => {
    return sessions;
  }, [sessions]);

  const counts = useMemo(() => {
    const total = summary.onlineCount || filteredSessions.length || 0;
    const admins = filteredSessions.filter((s) => s.role === "admin").length;
    const students = filteredSessions.filter((s) => s.role === "student")
      .length;
    const faculty = filteredSessions.filter((s) => s.role === "faculty")
      .length;

    const web = filteredSessions.filter((s) => s.device === "web").length;
    const mobile = filteredSessions.filter((s) => s.device === "mobile")
      .length;

    return {
      total,
      admins,
      students,
      faculty,
      web,
      mobile,
    };
  }, [filteredSessions, summary.onlineCount]);

  const formattedLastUpdated = useMemo(() => {
    if (!lastUpdated) return "Never";
    try {
      return new Date(lastUpdated).toLocaleTimeString();
    } catch {
      return "Unknown";
    }
  }, [lastUpdated]);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            Live Active Users
          </h3>
          <p className="text-[11px] text-slate-500">
            Realtime view of online students, faculty and admins.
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
            type="button"
            onClick={fetchActiveUsers}
            className="px-2 py-1 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100"
          >
            Refresh
          </button>
        </div>
      </div>

      {/* Top summary chips */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <InfoChip
          label="Total Online"
          value={summary.onlineCount}
          accent="green"
        />
        <InfoChip
          label="Students Online"
          value={summary.studentsOnline}
          accent="blue"
        />
        <InfoChip
          label="Faculty Online"
          value={summary.facultyOnline}
          accent="amber"
        />
        <InfoChip
          label="Active (last 5 min)"
          value={summary.activeInLast5Min}
        />
      </div>

      {/* Role & device distribution */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border border-slate-200 rounded-2xl bg-white p-4">
        <div className="space-y-2">
          <h4 className="text-xs font-semibold text-slate-800">
            Online by Role
          </h4>
          <MiniBar
            label="Students"
            value={counts.students}
            total={counts.total}
            accent="indigo"
          />
          <MiniBar
            label="Faculty"
            value={counts.faculty}
            total={counts.total}
            accent="sky"
          />
          <MiniBar
            label="Admins"
            value={counts.admins}
            total={counts.total}
            accent="emerald"
          />
        </div>
        <div className="space-y-2">
          <h4 className="text-xs font-semibold text-slate-800">
            Online by Device
          </h4>
          <MiniBar
            label="Web"
            value={counts.web}
            total={counts.total}
            accent="indigo"
          />
          <MiniBar
            label="Mobile"
            value={counts.mobile}
            total={counts.total}
            accent="sky"
          />
        </div>
      </div>

      {/* Filters + View mode */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-[11px]">
        <div className="flex flex-wrap gap-2">
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="border border-slate-200 bg-white rounded-xl px-2 py-1"
          >
            {ROLE_FILTERS.map((r) => (
              <option key={r.key} value={r.key}>
                {r.label}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="border border-slate-200 bg-white rounded-xl px-2 py-1"
          >
            {STATUS_FILTERS.map((r) => (
              <option key={r.key} value={r.key}>
                {r.label}
              </option>
            ))}
          </select>
          <select
            value={deviceFilter}
            onChange={(e) => setDeviceFilter(e.target.value)}
            className="border border-slate-200 bg-white rounded-xl px-2 py-1"
          >
            {DEVICE_FILTERS.map((r) => (
              <option key={r.key} value={r.key}>
                {r.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-1 bg-slate-50 border border-slate-200 rounded-xl p-1">
          <button
            type="button"
            onClick={() => setViewMode("table")}
            className={`px-2 py-1 rounded-lg ${
              viewMode === "table"
                ? "bg-white shadow text-slate-800"
                : "text-slate-500"
            }`}
          >
            Table
          </button>
          <button
            type="button"
            onClick={() => setViewMode("cards")}
            className={`px-2 py-1 rounded-lg ${
              viewMode === "cards"
                ? "bg-white shadow text-slate-800"
                : "text-slate-500"
            }`}
          >
            Cards
          </button>
        </div>
      </div>

      {/* Error message */}
      {error && (
        <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
          {error}
        </div>
      )}

      {/* Sessions list */}
      <div className="border border-slate-200 rounded-2xl bg-white overflow-hidden">
        {/* header */}
        <div className="px-3 py-2 border-b border-slate-200 bg-slate-50 text-[11px] flex items-center justify-between">
          <span className="font-semibold text-slate-600">
            Active Sessions ({filteredSessions.length})
          </span>
          <span className="text-slate-400">
            {loading ? "Updating…" : "Live"}
          </span>
        </div>

        {loading && !filteredSessions.length ? (
          <div className="p-4 text-xs text-slate-400 text-center">
            Loading sessions…
          </div>
        ) : !filteredSessions.length ? (
          <div className="p-4 text-xs text-slate-400 text-center">
            No active sessions right now.
          </div>
        ) : viewMode === "table" ? (
          <div className="max-h-72 overflow-y-auto">
            {/* header row */}
            <div className="grid grid-cols-12 gap-2 px-3 py-2 text-[10px] font-semibold text-slate-500 border-b border-slate-100 bg-slate-50/80">
              <div className="col-span-4">User</div>
              <div className="col-span-2">Role / Status</div>
              <div className="col-span-2">Last Seen</div>
              <div className="col-span-2">Device</div>
              <div className="col-span-2 text-right">Location / IP</div>
            </div>
            {filteredSessions.map((s) => (
              <SessionRow key={s.sessionId || s.userId} s={s} />
            ))}
          </div>
        ) : (
          // cards mode
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 p-3 max-h-72 overflow-y-auto text-[11px]">
            {filteredSessions.map((s) => {
              const lastSeenStr = s.lastSeen
                ? new Date(s.lastSeen).toLocaleTimeString()
                : "—";

              return (
                <div
                  key={s.sessionId || s.userId}
                  className="border border-slate-200 rounded-2xl p-3 flex flex-col gap-2 hover:bg-slate-50 transition"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="text-sm font-semibold text-slate-900 truncate">
                        {s.name || "Unknown"}
                      </div>
                      <div className="text-slate-500 truncate">
                        {s.email}
                      </div>
                    </div>
                    <span className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-xs font-semibold text-slate-700">
                      {(s.name || "U").charAt(0).toUpperCase()}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200 capitalize">
                      {s.role || "user"}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1 text-[10px] capitalize">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                      {s.status || "active"}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-slate-50 text-slate-500 border border-slate-200 text-[10px] capitalize">
                      {s.device || "web"}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-[10px] text-slate-500">
                    <span>Last seen: {lastSeenStr}</span>
                    <span className="text-right">
                      {s.location || "Unknown"} • {s.ip || "—"}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
