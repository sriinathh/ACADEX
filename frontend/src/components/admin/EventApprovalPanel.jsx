// src/components/admin/EventApprovalPanel.jsx
import React, {
  useEffect,
  useMemo,
  useState,
  useCallback,
} from "react";
import client from "../../api/client";

// --------------- FILTER OPTIONS ----------------
const STATUS_FILTERS = [
  { key: "all", label: "All Status" },
  { key: "pending", label: "Pending" },
  { key: "approved", label: "Approved" },
  { key: "rejected", label: "Rejected" },
];

const TYPE_FILTERS = [
  { key: "all", label: "All Types" },
  { key: "tech", label: "Tech Event" },
  { key: "cultural", label: "Cultural" },
  { key: "sports", label: "Sports" },
  { key: "club", label: "Club Activity" },
  { key: "academic", label: "Academic" },
];

const DEPT_FILTERS = [
  { key: "all", label: "All Departments" },
  { key: "CSE", label: "CSE" },
  { key: "ECE", label: "ECE" },
  { key: "EEE", label: "EEE" },
  { key: "MECH", label: "Mechanical" },
  { key: "CIVIL", label: "Civil" },
];

const SORT_OPTIONS = [
  { key: "date_new", label: "Newest First" },
  { key: "date_old", label: "Oldest First" },
  { key: "title_asc", label: "Title (A-Z)" },
  { key: "title_desc", label: "Title (Z-A)" },
];

// -------------------------------------
// Highlight search
function Highlight({ text, query }) {
  if (!query) return text;
  const index = text.toLowerCase().indexOf(query.toLowerCase());
  if (index === -1) return text;
  return (
    <>
      {text.slice(0, index)}
      <span className="bg-yellow-200">
        {text.slice(index, index + query.length)}
      </span>
      {text.slice(index + query.length)}
    </>
  );
}

// ------------------------------------
// Slide-over event details viewer
function EventDetailsSlideOver({ event, onClose, onApprove, onReject }) {
  if (!event) return null;

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex justify-end z-50">
      <div className="w-full max-w-lg bg-white h-full shadow-xl animate-slideLeft border-l border-slate-200">
        {/* HEADER */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
          <h3 className="text-lg font-semibold text-slate-800">
            Event Details
          </h3>
          <button
            onClick={onClose}
            className="text-slate-500 text-xl hover:text-slate-700"
          >
            ✕
          </button>
        </div>

        {/* BODY */}
        <div className="p-6 overflow-y-auto space-y-6">
          {/* Event Title */}
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              {event.title}
            </h2>
            <p className="text-sm text-slate-500">{event.department} Dept</p>
          </div>

          {/* Poster */}
          {event.poster && (
            <img
              src={event.poster}
              alt="Event Poster"
              className="w-full rounded-xl border border-slate-200"
            />
          )}

          {/* Info */}
          <div className="space-y-2 text-sm text-slate-700">
            <p><strong>Type:</strong> {event.type}</p>
            <p><strong>Status:</strong> {event.status}</p>
            <p>
              <strong>Date:</strong>{" "}
              {event.date
                ? new Date(event.date).toLocaleString()
                : "—"}
            </p>
            <p><strong>Venue:</strong> {event.venue || "—"}</p>
            <p><strong>Organizer:</strong> {event.organizer || "—"}</p>
            <p className="whitespace-pre-line">
              <strong>Description:</strong> {event.description}
            </p>
          </div>

          {/* TIMELINE */}
          <div>
            <h4 className="font-semibold text-slate-800 mb-1">Timeline</h4>
            <div className="border-l-2 border-slate-300 pl-4 space-y-3 text-sm">
              {event.timeline && event.timeline.length > 0 ? (
                event.timeline.map((step, i) => (
                  <div key={i}>
                    <p className="font-medium text-slate-700">{step.title}</p>
                    <p className="text-slate-400 text-xs">
                      {new Date(step.time).toLocaleString()}
                    </p>
                  </div>
                ))
              ) : (
                <p className="text-slate-500 text-xs">No timeline available.</p>
              )}
            </div>
          </div>

          {/* APPROVAL BUTTONS */}
          <div className="flex items-center justify-between mt-4">
            <button
              onClick={() => onReject(event._id)}
              className="px-4 py-2 bg-rose-50 text-rose-600 border border-rose-200 rounded-xl hover:bg-rose-100"
            >
              Reject
            </button>
            <button
              onClick={() => onApprove(event._id)}
              className="px-4 py-2 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700"
            >
              Approve
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ================================================================
// MAIN COMPONENT: EventApprovalPanel
// ================================================================
export default function EventApprovalPanel({
  poll,
  pollInterval,
  query,
  adminId,
}) {
  const [events, setEvents] = useState([]);
  const [filtered, setFiltered] = useState([]);

  const [status, setStatus] = useState("all");
  const [type, setType] = useState("all");
  const [dept, setDept] = useState("all");
  const [sort, setSort] = useState("date_new");

  const [page, setPage] = useState(1);
  const pageSize = 8;

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [slideEvent, setSlideEvent] = useState(null);

  const [lastUpdated, setLastUpdated] = useState(null);

  // ---------------------------------------
  const fetchEvents = async () => {
    setLoading(true);
    setError("");

    try {
      const res = await client.get("/api/admin/events", {
        params: {
          q: query || "",
          status: status === "all" ? undefined : status,
          type: type === "all" ? undefined : type,
          department: dept === "all" ? undefined : dept,
        },
      });

      setEvents(res.data || []);
      setLastUpdated(new Date().toISOString());
    } catch (err) {
      console.error(err);
      setError("Failed to load events.");
    }

    setLoading(false);
  };

  // initial load + filters
  useEffect(() => {
    fetchEvents();
  }, [query, status, type, dept]);

  // polling
  useEffect(() => {
    if (!poll) return;
    const id = setInterval(fetchEvents, pollInterval);
    return () => clearInterval(id);
  }, [poll, pollInterval, query, status, type, dept]);

  // Sort + process
  useEffect(() => {
    let list = [...events];

    // sorting
    list.sort((a, b) => {
      if (sort === "date_new") {
        return new Date(b.createdAt) - new Date(a.createdAt);
      }
      if (sort === "date_old") {
        return new Date(a.createdAt) - new Date(b.createdAt);
      }
      if (sort === "title_asc") {
        return a.title.localeCompare(b.title);
      }
      if (sort === "title_desc") {
        return b.title.localeCompare(a.title);
      }
      return 0;
    });

    setFiltered(list);
  }, [events, sort]);

  // Pagination
  const totalPages = Math.ceil(filtered.length / pageSize);
  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  // Approve Event
  const handleApprove = async (id) => {
    await client.put(`/api/admin/events/${id}/approve`, {
      adminId,
    });
    fetchEvents();
    setSlideEvent(null);
  };

  // Reject Event
  const handleReject = async (id) => {
    await client.put(`/api/admin/events/${id}/reject`, {
      adminId,
    });
    fetchEvents();
    setSlideEvent(null);
  };

  // Analytics summary
  const stats = useMemo(() => {
    return {
      total: filtered.length,
      pending: filtered.filter((e) => e.status === "pending").length,
      approved: filtered.filter((e) => e.status === "approved").length,
      rejected: filtered.filter((e) => e.status === "rejected").length,
    };
  }, [filtered]);

  const formattedTime = useMemo(() => {
    if (!lastUpdated) return "Never";
    try {
      return new Date(lastUpdated).toLocaleTimeString();
    } catch {
      return "Unknown";
    }
  }, [lastUpdated]);

  // Small StatCard
  const StatCard = ({ label, value, accent }) => {
    const colors =
      accent === "green"
        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
        : accent === "blue"
        ? "bg-indigo-50 text-indigo-700 border-indigo-200"
        : accent === "rose"
        ? "bg-rose-50 text-rose-700 border-rose-200"
        : "bg-slate-50 text-slate-600 border-slate-200";

    return (
      <div className={`px-4 py-3 border rounded-xl ${colors}`}>
        <div className="text-[11px] font-medium">{label}</div>
        <div className="text-lg font-bold">{value}</div>
      </div>
    );
  };

  // ---------------------------------------------
  // RENDER
  return (
    <div className="space-y-5">
      {/* HEADER */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            Event Approvals
          </h3>
          <p className="text-[11px] text-slate-500">
            Approve or reject events submitted by students/faculty.
          </p>
        </div>

        <div className="text-[11px] text-slate-500">
          Last synced:{" "}
          <span className="font-semibold text-slate-800">
            {formattedTime}
          </span>
        </div>
      </div>

      {/* Analytics Summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCard label="Total" value={stats.total} accent="blue" />
        <StatCard label="Pending" value={stats.pending} accent="rose" />
        <StatCard label="Approved" value={stats.approved} accent="green" />
        <StatCard label="Rejected" value={stats.rejected} accent="" />
      </div>

      {/* FILTERS */}
      <div className="flex flex-wrap items-center gap-3 text-[11px]">
        <select
          value={status}
          onChange={(e) => {
            setPage(1);
            setStatus(e.target.value);
          }}
          className="px-3 py-1 border rounded-xl bg-white"
        >
          {STATUS_FILTERS.map((s) => (
            <option key={s.key} value={s.key}>
              {s.label}
            </option>
          ))}
        </select>

        <select
          value={type}
          onChange={(e) => {
            setPage(1);
            setType(e.target.value);
          }}
          className="px-3 py-1 border rounded-xl bg-white"
        >
          {TYPE_FILTERS.map((s) => (
            <option key={s.key} value={s.key}>
              {s.label}
            </option>
          ))}
        </select>

        <select
          value={dept}
          onChange={(e) => {
            setPage(1);
            setDept(e.target.value);
          }}
          className="px-3 py-1 border rounded-xl bg-white"
        >
          {DEPT_FILTERS.map((s) => (
            <option key={s.key} value={s.key}>
              {s.label}
            </option>
          ))}
        </select>

        <select
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          className="px-3 py-1 border rounded-xl bg-white"
        >
          {SORT_OPTIONS.map((s) => (
            <option key={s.key} value={s.key}>
              {s.label}
            </option>
          ))}
        </select>
      </div>

      {/* ERROR */}
      {error && (
        <div className="text-xs px-3 py-2 rounded-xl bg-rose-50 text-rose-600 border border-rose-200">
          {error}
        </div>
      )}

      {/* EVENTS TABLE */}
      <div className="border border-slate-200 rounded-2xl bg-white overflow-hidden">
        {/* Table Head */}
        <div className="grid grid-cols-12 px-4 py-2 text-[10px] font-semibold text-slate-500 bg-slate-50 border-b border-slate-100">
          <div className="col-span-4">Event</div>
          <div className="col-span-2">Dept</div>
          <div className="col-span-2">Type</div>
          <div className="col-span-2">Status</div>
          <div className="col-span-2 text-right">Actions</div>
        </div>

        {/* Rows */}
        {loading ? (
          <div className="px-4 py-3 text-xs text-slate-500">
            Loading events…
          </div>
        ) : paginated.length === 0 ? (
          <div className="px-4 py-3 text-xs text-slate-500">
            No matching events found.
          </div>
        ) : (
          paginated.map((ev) => (
            <div
              key={ev._id}
              className="grid grid-cols-12 px-4 py-3 border-b border-slate-50 hover:bg-slate-50 cursor-pointer text-[11px]"
              onClick={() => setSlideEvent(ev)}
            >
              {/* Title */}
              <div className="col-span-4 font-semibold text-slate-800">
                <Highlight text={ev.title} query={query} />
              </div>

              {/* Department */}
              <div className="col-span-2 text-slate-600">
                {ev.department}
              </div>

              {/* Type */}
              <div className="col-span-2 capitalize text-slate-600">
                {ev.type}
              </div>

              {/* Status */}
              <div className="col-span-2">
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] border ${
                    ev.status === "pending"
                      ? "bg-amber-50 text-amber-700 border-amber-200"
                      : ev.status === "approved"
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : "bg-rose-50 text-rose-700 border-rose-200"
                  }`}
                >
                  {ev.status}
                </span>
              </div>

              {/* Actions */}
              <div
                className="col-span-2 text-right space-x-2"
                onClick={(e) => e.stopPropagation()}
              >
                {ev.status === "pending" && (
                  <>
                    <button
                      onClick={() => handleReject(ev._id)}
                      className="text-rose-600 hover:text-rose-800"
                    >
                      Reject
                    </button>
                    <button
                      onClick={() => handleApprove(ev._id)}
                      className="text-emerald-600 hover:text-emerald-800"
                    >
                      Approve
                    </button>
                  </>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* PAGINATION */}
      {totalPages > 1 && (
        <div className="flex justify-between items-center text-[11px] mt-2">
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

      {/* Slide-over */}
      {slideEvent && (
        <EventDetailsSlideOver
          event={slideEvent}
          onClose={() => setSlideEvent(null)}
          onApprove={handleApprove}
          onReject={handleReject}
        />
      )}
    </div>
  );
}
