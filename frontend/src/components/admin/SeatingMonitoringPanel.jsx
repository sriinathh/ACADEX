// src/components/admin/SeatingMonitoringPanel.jsx
import React, { useEffect, useMemo, useState } from "react";
import client from "../../api/client";

/**
 * SeatingMonitoringPanel
 *
 * Expected backend endpoint:
 * GET /api/admin/seating
 *  query params: q, block, status, examId
 *
 * Sample Seating Layout object:
 * {
 *   _id: "ROOM-A-204",
 *   room: "A-204",
 *   block: "Block A",
 *   floor: 2,
 *   capacity: 60,
 *   occupied: 54,
 *   freeSeats: 6,
 *   status: "ok" | "over-booked" | "under-utilized" | "attention",
 *   examName: "CSE 3-1 Mid 1",
 *   examCode: "CS301",
 *   examId: "EX-001",
 *   examTime: "2025-12-02T10:00:00Z",
 *   anomaliesCount: 2,
 *   anomalies: [
 *     { title: "Two students with same roll number", time: "..." },
 *     { title: "More occupied than capacity", time: "..." }
 *   ],
 *   lastVerifiedAt: "2025-12-02T09:00:00Z",
 *   invigilator: "Dr. X"
 * }
 */

const BLOCK_FILTERS = [
  { key: "all", label: "All Blocks" },
  { key: "A", label: "Block A" },
  { key: "B", label: "Block B" },
  { key: "C", label: "Block C" },
  { key: "D", label: "Block D" },
];

const STATUS_FILTERS = [
  { key: "all", label: "All Status" },
  { key: "ok", label: "OK" },
  { key: "attention", label: "Needs Attention" },
  { key: "over-booked", label: "Over-booked" },
  { key: "under-utilized", label: "Under-utilized" },
];

const VIEW_MODES = [
  { key: "table", label: "Table View" },
  { key: "cards", label: "Cards View" },
];

// highlight helper
function Highlight({ text, query }) {
  if (!query) return text;
  const lower = (text || "").toLowerCase();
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

// stat chip
function StatChip({ label, value, accent }) {
  const color =
    accent === "green"
      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
      : accent === "blue"
      ? "bg-sky-50 text-sky-700 border-sky-200"
      : accent === "amber"
      ? "bg-amber-50 text-amber-700 border-amber-200"
      : accent === "rose"
      ? "bg-rose-50 text-rose-700 border-rose-200"
      : "bg-slate-50 text-slate-600 border-slate-200";

  return (
    <div className={`px-4 py-3 rounded-2xl border text-xs ${color}`}>
      <div className="text-[11px] font-medium">{label}</div>
      <div className="text-lg font-bold mt-1">{value}</div>
    </div>
  );
}

// small bar for occupancy percentage
function OccupancyBar({ occupied, capacity }) {
  const total = capacity || 0;
  const value = occupied || 0;
  const percent = total > 0 ? Math.round((value / total) * 100) : 0;
  const barColor =
    percent >= 95
      ? "bg-rose-500"
      : percent >= 80
      ? "bg-amber-500"
      : "bg-emerald-500";

  return (
    <div className="space-y-1 text-[10px]">
      <div className="flex items-center justify-between">
        <span className="text-slate-500">Occupancy</span>
        <span className="font-semibold text-slate-800">
          {percent}% ({value}/{total})
        </span>
      </div>
      <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
        <div
          className={`h-full ${barColor} rounded-full transition-all`}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}

// slide-over for room details
function SeatRoomSlideOver({ layout, onClose, onMarkVerified, onMarkAttention }) {
  if (!layout) return null;

  const examTimeStr = layout.examTime
    ? new Date(layout.examTime).toLocaleString()
    : "—";
  const lastVerifiedStr = layout.lastVerifiedAt
    ? new Date(layout.lastVerifiedAt).toLocaleString()
    : "Never";

  const statusColor =
    layout.status === "ok"
      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
      : layout.status === "over-booked"
      ? "bg-rose-50 text-rose-700 border-rose-200"
      : layout.status === "under-utilized"
      ? "bg-amber-50 text-amber-700 border-amber-200"
      : "bg-slate-100 text-slate-700 border-slate-200";

  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex justify-end">
      <div className="w-full max-w-lg bg-white h-full border-l border-slate-200 shadow-2xl animate-slideLeft flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold text-slate-800">
              Room Seating
            </h3>
            <p className="text-xs text-slate-500">
              {layout.block} • Room {layout.room}
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 text-xl"
          >
            ✕
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-5 text-sm">
          {/* Basic info */}
          <div className="space-y-1">
            <p className="text-xs text-slate-500">Exam</p>
            <h2 className="text-base font-semibold text-slate-900">
              {layout.examName || "No exam mapped"}
            </h2>
            {layout.examCode && (
              <p className="text-xs text-slate-500">
                {layout.examCode} • {layout.examId}
              </p>
            )}
          </div>

          {/* Status + capacity */}
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="border border-slate-200 rounded-xl p-3 space-y-2">
              <div className={`inline-flex items-center gap-1 px-2 py-1 rounded-full border ${statusColor} text-[10px] capitalize`}>
                Status: {layout.status}
              </div>
              <div className="space-y-1">
                <p>
                  Capacity:{" "}
                  <span className="font-semibold">{layout.capacity}</span>
                </p>
                <p>
                  Occupied:{" "}
                  <span className="font-semibold text-slate-800">
                    {layout.occupied}
                  </span>
                </p>
                <p>
                  Free Seats:{" "}
                  <span className="font-semibold text-emerald-700">
                    {layout.freeSeats}
                  </span>
                </p>
              </div>
            </div>

            <div className="border border-slate-200 rounded-xl p-3 space-y-2">
              <p className="text-xs text-slate-500">Meta</p>
              <p>
                Block: <span className="font-semibold">{layout.block}</span>
              </p>
              <p>
                Floor: <span className="font-semibold">{layout.floor ?? "—"}</span>
              </p>
              <p>
                Invigilator:{" "}
                <span className="font-semibold">
                  {layout.invigilator || "—"}
                </span>
              </p>
            </div>
          </div>

          {/* Time info */}
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="border border-slate-200 rounded-xl p-3">
              <p className="text-[11px] text-slate-500">Exam Time</p>
              <p className="font-semibold text-slate-800 mt-1">
                {examTimeStr}
              </p>
            </div>
            <div className="border border-slate-200 rounded-xl p-3">
              <p className="text-[11px] text-slate-500">Last Verified</p>
              <p className="font-semibold text-slate-800 mt-1">
                {lastVerifiedStr}
              </p>
            </div>
          </div>

          {/* Occupancy bar */}
          <OccupancyBar
            occupied={layout.occupied}
            capacity={layout.capacity}
          />

          {/* Anomalies */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-semibold text-slate-800">
                Anomalies
              </h4>
              <span className="text-xs px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
                {layout.anomaliesCount ?? 0} issues
              </span>
            </div>
            <div className="border border-slate-200 rounded-xl max-h-40 overflow-y-auto">
              {layout.anomalies && layout.anomalies.length ? (
                layout.anomalies.map((a, i) => (
                  <div
                    key={i}
                    className="px-3 py-2 border-b border-slate-50 text-xs"
                  >
                    <div className="font-semibold text-slate-800">
                      {a.title}
                    </div>
                    <div className="text-slate-500">
                      {a.time ? new Date(a.time).toLocaleString() : "—"}
                    </div>
                  </div>
                ))
              ) : (
                <div className="px-3 py-2 text-xs text-slate-500">
                  No anomalies recorded.
                </div>
              )}
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-wrap items-center justify-between gap-2 mt-4">
            <button
              onClick={() => onMarkAttention(layout._id)}
              className="px-3 py-2 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 text-xs hover:bg-rose-100"
            >
              Mark Needs Attention
            </button>
            <button
              onClick={() => onMarkVerified(layout._id)}
              className="px-3 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
            >
              Mark Verified
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ================== MAIN PANEL ==========================
export default function SeatingMonitoringPanel({
  poll,
  pollInterval,
  query,
  adminId,
}) {
  const [layouts, setLayouts] = useState([]);
  const [filtered, setFiltered] = useState([]);

  const [block, setBlock] = useState("all");
  const [status, setStatus] = useState("all");
  const [view, setView] = useState("table"); // table | cards
  const [capacityMin, setCapacityMin] = useState("");
  const [capacityMax, setCapacityMax] = useState("");

  const [page, setPage] = useState(1);
  const pageSize = 8;

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [slideRoom, setSlideRoom] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);

  // Fetch
  const fetchLayouts = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await client.get("/api/admin/seating", {
        params: {
          q: query || "",
          block: block === "all" ? undefined : block,
          status: status === "all" ? undefined : status,
        },
      });
      setLayouts(res.data || []);
      setLastUpdated(new Date().toISOString());
    } catch (err) {
      console.error("Failed to load seating data", err);
      setError("Failed to load seating data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLayouts();
  }, [query, block, status]);

  useEffect(() => {
    if (!poll) return;
    const id = setInterval(fetchLayouts, pollInterval);
    return () => clearInterval(id);
  }, [poll, pollInterval, query, block, status]);

  // Filter by capacity range
  useEffect(() => {
    let list = [...layouts];

    const min = capacityMin ? Number(capacityMin) : null;
    const max = capacityMax ? Number(capacityMax) : null;

    if (!isNaN(min) && min !== null) {
      list = list.filter((l) => (l.capacity || 0) >= min);
    }
    if (!isNaN(max) && max !== null) {
      list = list.filter((l) => (l.capacity || 0) <= max);
    }

    setFiltered(list);
  }, [layouts, capacityMin, capacityMax]);

  const totalPages = Math.ceil(filtered.length / pageSize);
  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  // Summary stats
  const stats = useMemo(() => {
    const rooms = filtered.length;
    let totalCapacity = 0;
    let totalOccupied = 0;
    let anomalies = 0;

    filtered.forEach((l) => {
      totalCapacity += l.capacity || 0;
      totalOccupied += l.occupied || 0;
      anomalies += l.anomaliesCount || 0;
    });

    const free = totalCapacity - totalOccupied;
    return { rooms, totalCapacity, totalOccupied, free, anomalies };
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
  const markVerified = async (id) => {
    try {
      await client.put(`/api/admin/seating/${id}/verify`, { adminId });
      fetchLayouts();
      setSlideRoom(null);
    } catch (err) {
      console.error(err);
      alert("Failed to mark as verified");
    }
  };

  const markAttention = async (id) => {
    try {
      await client.put(`/api/admin/seating/${id}/attention`, { adminId });
      fetchLayouts();
      setSlideRoom(null);
    } catch (err) {
      console.error(err);
      alert("Failed to update status");
    }
  };

  // Row
  const Row = ({ l }) => {
    const percent =
      l.capacity > 0 ? Math.round((l.occupied / l.capacity) * 100) : 0;
    const over =
      l.occupied > l.capacity ? "text-rose-600 font-semibold" : "text-slate-700";

    const badgeColor =
      l.status === "ok"
        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
        : l.status === "over-booked"
        ? "bg-rose-50 text-rose-700 border-rose-200"
        : l.status === "under-utilized"
        ? "bg-amber-50 text-amber-700 border-amber-200"
        : "bg-slate-50 text-slate-700 border-slate-200";

    const examTimeStr = l.examTime
      ? new Date(l.examTime).toLocaleTimeString()
      : "—";

    return (
      <div
        className="grid grid-cols-12 gap-2 px-4 py-2 border-b border-slate-50 hover:bg-slate-50 cursor-pointer text-[11px]"
        onClick={() => setSlideRoom(l)}
      >
        {/* room */}
        <div className="col-span-3 font-semibold text-slate-800">
          Room {l.room}
          <div className="text-[10px] text-slate-500">{l.block}</div>
        </div>
        {/* exam */}
        <div className="col-span-3 text-slate-700">
          <Highlight text={l.examName || "No exam mapped"} query={query} />
          <div className="text-[10px] text-slate-500">
            {l.examCode || ""} {l.examTime && `• ${examTimeStr}`}
          </div>
        </div>
        {/* capacity/occ */}
        <div className="col-span-3">
          <div className={over}>
            {l.occupied}/{l.capacity} seats
          </div>
          <div className="text-[10px] text-slate-500">
            {percent}% occupied • {l.freeSeats} free
          </div>
        </div>
        {/* status */}
        <div className="col-span-2">
          <span
            className={`px-2 py-0.5 rounded-full border text-[10px] capitalize ${badgeColor}`}
          >
            {l.status}
          </span>
          {l.anomaliesCount > 0 && (
            <div className="text-[10px] text-rose-500 mt-1">
              {l.anomaliesCount} anomalies
            </div>
          )}
        </div>
        {/* actions */}
        <div
          className="col-span-1 text-right space-y-1"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            onClick={() => markVerified(l._id)}
            className="block ml-auto text-[10px] text-emerald-600 hover:text-emerald-800"
          >
            Verify
          </button>
          <button
            onClick={() => markAttention(l._id)}
            className="block ml-auto text-[10px] text-rose-600 hover:text-rose-800"
          >
            Flag
          </button>
        </div>
      </div>
    );
  };

  // Card
  const Card = ({ l }) => {
    const percent =
      l.capacity > 0 ? Math.round((l.occupied / l.capacity) * 100) : 0;
    const barColor =
      percent >= 95
        ? "bg-rose-500"
        : percent >= 80
        ? "bg-amber-500"
        : "bg-emerald-500";

    const badgeColor =
      l.status === "ok"
        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
        : l.status === "over-booked"
        ? "bg-rose-50 text-rose-700 border-rose-200"
        : l.status === "under-utilized"
        ? "bg-amber-50 text-amber-700 border-amber-200"
        : "bg-slate-50 text-slate-700 border-slate-200";

    const examTimeStr = l.examTime
      ? new Date(l.examTime).toLocaleTimeString()
      : "—";

    return (
      <div
        className="border border-slate-200 rounded-2xl p-3 bg-white hover:bg-slate-50 cursor-pointer text-[11px] flex flex-col gap-2"
        onClick={() => setSlideRoom(l)}
      >
        <div className="flex items-center justify-between">
          <div>
            <div className="font-semibold text-slate-900">
              Room {l.room}
            </div>
            <div className="text-[10px] text-slate-500">{l.block}</div>
          </div>
          <span
            className={`px-2 py-0.5 rounded-full border text-[10px] capitalize ${badgeColor}`}
          >
            {l.status}
          </span>
        </div>

        <div>
          <div className="text-slate-700">
            <Highlight
              text={l.examName || "No exam mapped"}
              query={query}
            />
          </div>
          <div className="text-[10px] text-slate-500">
            {l.examCode || ""} {l.examTime && `• ${examTimeStr}`}
          </div>
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between text-[10px] text-slate-600">
            <span>
              Seats:{" "}
              <span className="font-semibold">
                {l.occupied}/{l.capacity}
              </span>
            </span>
            <span>{l.freeSeats} free</span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
            <div
              className={`h-full ${barColor} rounded-full`}
              style={{ width: `${percent}%` }}
            />
          </div>
        </div>

        <div className="flex items-center justify-between text-[10px] text-slate-600 mt-1">
          <span>
            Invigilator:{" "}
            <span className="font-semibold">
              {l.invigilator || "—"}
            </span>
          </span>
          {l.anomaliesCount > 0 && (
            <span className="text-rose-500">
              {l.anomaliesCount} anomalies
            </span>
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
            Seating Monitoring
          </h3>
          <p className="text-[11px] text-slate-500">
            Track room-level seating, occupancy and anomalies.
          </p>
        </div>
        <div className="text-[11px] text-slate-500">
          Last update:{" "}
          <span className="font-semibold text-slate-800">
            {formattedLastUpdated}
          </span>
        </div>
      </div>

      {/* SUMMARY */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <StatChip label="Rooms" value={stats.rooms} accent="blue" />
        <StatChip
          label="Total Seats"
          value={stats.totalCapacity}
          accent=""
        />
        <StatChip
          label="Occupied"
          value={stats.totalOccupied}
          accent="green"
        />
        <StatChip label="Free" value={stats.free} accent="amber" />
        <StatChip
          label="Anomalies"
          value={stats.anomalies}
          accent="rose"
        />
      </div>

      {/* FILTERS */}
      <div className="flex flex-wrap items-center gap-3 text-[11px]">
        <select
          value={block}
          onChange={(e) => {
            setPage(1);
            setBlock(e.target.value);
          }}
          className="px-3 py-1 border border-slate-200 rounded-xl bg-white"
        >
          {BLOCK_FILTERS.map((b) => (
            <option key={b.key} value={b.key}>
              {b.label}
            </option>
          ))}
        </select>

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

        <div className="flex items-center gap-1 text-[10px]">
          <span className="text-slate-500">Capacity:</span>
          <input
            type="number"
            placeholder="min"
            value={capacityMin}
            onChange={(e) => {
              setPage(1);
              setCapacityMin(e.target.value);
            }}
            className="w-16 px-2 py-1 border border-slate-200 rounded-lg text-[10px]"
          />
          <span>-</span>
          <input
            type="number"
            placeholder="max"
            value={capacityMax}
            onChange={(e) => {
              setPage(1);
              setCapacityMax(e.target.value);
            }}
            className="w-16 px-2 py-1 border border-slate-200 rounded-lg text-[10px]"
          />
        </div>

        {/* View toggle */}
        <div className="flex items-center gap-1 bg-slate-50 border border-slate-200 rounded-xl p-1 ml-auto">
          {VIEW_MODES.map((v) => (
            <button
              key={v.key}
              onClick={() => setView(v.key)}
              className={`px-2 py-1 rounded-lg ${
                view === v.key
                  ? "bg-white shadow text-slate-800"
                  : "text-slate-500"
              }`}
            >
              {v.label}
            </button>
          ))}
        </div>

        <button
          onClick={fetchLayouts}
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

      {/* LIST */}
      {view === "table" ? (
        <div className="border border-slate-200 rounded-2xl bg-white overflow-hidden">
          <div className="grid grid-cols-12 gap-2 px-4 py-2 text-[10px] font-semibold text-slate-500 bg-slate-50 border-b border-slate-100">
            <div className="col-span-3">Room</div>
            <div className="col-span-3">Exam</div>
            <div className="col-span-3">Seats</div>
            <div className="col-span-2">Status</div>
            <div className="col-span-1 text-right">Actions</div>
          </div>

          {loading ? (
            <div className="p-4 text-center text-xs text-slate-500">
              Loading seating data…
            </div>
          ) : paginated.length === 0 ? (
            <div className="p-4 text-center text-xs text-slate-500">
              No seating layouts found.
            </div>
          ) : (
            paginated.map((l) => <Row key={l._id} l={l} />)
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {loading ? (
            <div className="p-4 text-center text-xs text-slate-500 col-span-full">
              Loading seating data…
            </div>
          ) : paginated.length === 0 ? (
            <div className="p-4 text-center text-xs text-slate-500 col-span-full">
              No seating layouts found.
            </div>
          ) : (
            paginated.map((l) => <Card key={l._id} l={l} />)
          )}
        </div>
      )}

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
      {slideRoom && (
        <SeatRoomSlideOver
          layout={slideRoom}
          onClose={() => setSlideRoom(null)}
          onMarkVerified={markVerified}
          onMarkAttention={markAttention}
        />
      )}
    </div>
  );
}
