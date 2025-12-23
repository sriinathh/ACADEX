// src/components/admin/NotesModerationPanel.jsx
import React, { useEffect, useMemo, useState } from "react";
import client from "../../api/client";

/**
 * NotesModerationPanel
 *
 * Backend expected:
 * GET    /api/admin/notes
 *        query params: q, branch, year, type, status
 * PUT    /api/admin/notes/:id/status   { status, adminId }
 * DELETE /api/admin/notes/:id          body: { adminId }
 *
 * Note structure:
 * {
 *   _id,
 *   title,
 *   description,
 *   branch,
 *   year,
 *   subject,
 *   fileUrl,
 *   fileType: "pdf" | "image",
 *   uploaderId,
 *   uploaderName,
 *   uploaderEmail,
 *   uploaderRole: "student" | "faculty",
 *   approvalStatus: "pending" | "approved" | "rejected",
 *   reported: boolean,
 *   reportReason,
 *   downloads,
 *   createdAt,
 *   updatedAt
 * }
 */

const BRANCHES = ["All", "CSE", "ECE", "EEE", "MECH", "CIVIL"];
const YEARS = ["All", "1", "2", "3", "4"];
const TYPES = ["All", "pdf", "image"];
const STATUSES = ["All", "pending", "approved", "rejected"];

const SORT_OPTIONS = [
  { key: "newest", label: "Newest First" },
  { key: "oldest", label: "Oldest First" },
  { key: "downloads_high", label: "Downloads (High → Low)" },
  { key: "downloads_low", label: "Downloads (Low → High)" },
];

// small helper to highlight search query
function Highlight({ text, query }) {
  if (!query) return text;
  const t = text || "";
  const lower = t.toLowerCase();
  const q = query.toLowerCase();
  const idx = lower.indexOf(q);
  if (idx === -1) return t;
  return (
    <>
      {t.slice(0, idx)}
      <span className="bg-yellow-200">{t.slice(idx, idx + q.length)}</span>
      {t.slice(idx + q.length)}
    </>
  );
}

// file preview modal (pdf / image)
function FilePreviewModal({ fileUrl, fileType, onClose }) {
  if (!fileUrl) return null;

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50">
      <div className="bg-white w-full max-w-4xl rounded-2xl shadow-2xl overflow-hidden">
        {/* header */}
        <div className="flex items-center justify-between px-4 py-3 border-b">
          <h3 className="text-sm font-semibold text-slate-800">
            File Preview
          </h3>
          <button
            onClick={onClose}
            className="text-slate-500 hover:text-slate-700 text-lg"
          >
            ✕
          </button>
        </div>

        {/* body */}
        <div className="p-4 bg-slate-50 h-[80vh] overflow-auto">
          {fileType === "pdf" ? (
            <iframe
              src={fileUrl}
              title="PDF Preview"
              className="w-full h-full border rounded-xl"
            />
          ) : (
            <img
              src={fileUrl}
              alt="Note preview"
              className="max-w-full max-h-full mx-auto rounded-xl shadow"
            />
          )}
        </div>
      </div>
    </div>
  );
}

export default function NotesModerationPanel({
  poll,
  pollInterval,
  query,
  adminId,
}) {
  const [notes, setNotes] = useState([]);
  const [filtered, setFiltered] = useState([]);

  const [branch, setBranch] = useState("All");
  const [year, setYear] = useState("All");
  const [type, setType] = useState("All");
  const [status, setStatus] = useState("All");
  const [sort, setSort] = useState("newest");

  const [page, setPage] = useState(1);
  const pageSize = 8;

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [preview, setPreview] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);

  const fetchNotes = async () => {
    setLoading(true);
    setError("");

    try {
      const res = await client.get("/api/admin/notes", {
        params: {
          q: query || "",
          branch: branch === "All" ? undefined : branch,
          year: year === "All" ? undefined : year,
          type: type === "All" ? undefined : type,
          status: status === "All" ? undefined : status,
        },
      });
      setNotes(res.data || []);
      setLastUpdated(new Date().toISOString());
    } catch (err) {
      console.error("Failed to load notes", err);
      setError("Failed to load notes.");
    } finally {
      setLoading(false);
    }
  };

  // initial + filter/query change
  useEffect(() => {
    fetchNotes();
  }, [query, branch, year, type, status]);

  // polling
  useEffect(() => {
    if (!poll) return;
    const id = setInterval(fetchNotes, pollInterval);
    return () => clearInterval(id);
  }, [poll, pollInterval]);

  // sort + cache filtered list
  useEffect(() => {
    let list = [...notes];

    list.sort((a, b) => {
      if (sort === "newest")
        return new Date(b.createdAt) - new Date(a.createdAt);
      if (sort === "oldest")
        return new Date(a.createdAt) - new Date(b.createdAt);
      if (sort === "downloads_high")
        return (b.downloads || 0) - (a.downloads || 0);
      if (sort === "downloads_low")
        return (a.downloads || 0) - (b.downloads || 0);
      return 0;
    });

    setFiltered(list);
    setPage(1);
  }, [sort, notes]);

  const totalPages = Math.ceil(filtered.length / pageSize);
  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  const formattedLastUpdated = useMemo(() => {
    if (!lastUpdated) return "Never";
    try {
      return new Date(lastUpdated).toLocaleTimeString();
    } catch {
      return "Unknown";
    }
  }, [lastUpdated]);

  // actions
  const updateStatus = async (id, newStatus) => {
    try {
      await client.put(`/api/admin/notes/${id}/status`, {
        status: newStatus,
        adminId,
      });
      fetchNotes();
    } catch (err) {
      console.error(err);
      alert("Failed to update note status");
    }
  };

  const deleteNote = async (id) => {
    if (!window.confirm("Delete this note permanently?")) return;
    try {
      await client.delete(`/api/admin/notes/${id}`, {
        data: { adminId },
      });
      fetchNotes();
    } catch (err) {
      console.error(err);
      alert("Failed to delete note");
    }
  };

  const exportCSV = () => {
    if (!filtered.length) return;

    const header =
      "Title,Subject,Branch,Year,Type,Status,Uploader,Downloads,CreatedAt\n";

    const rows = filtered
      .map((n) =>
        [
          JSON.stringify(n.title || ""),
          JSON.stringify(n.subject || ""),
          n.branch || "",
          n.year || "",
          n.fileType || "",
          n.approvalStatus || "",
          JSON.stringify(n.uploaderName || ""),
          n.downloads || 0,
          n.createdAt ? new Date(n.createdAt).toLocaleString() : "",
        ].join(",")
      )
      .join("\n");

    const blob = new Blob([header + rows], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "notes_moderation.csv";
    a.click();
  };

  // single row
  const NoteRow = ({ n }) => {
    const createdStr = n.createdAt
      ? new Date(n.createdAt).toLocaleDateString()
      : "—";

    const statusBadge =
      n.approvalStatus === "pending"
        ? "bg-amber-50 text-amber-700 border-amber-200"
        : n.approvalStatus === "approved"
        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
        : "bg-rose-50 text-rose-700 border-rose-200";

    return (
      <div
        className="grid grid-cols-12 px-4 py-2 text-[11px] border-b border-slate-100 hover:bg-slate-50 cursor-pointer"
        onClick={() => setPreview(n)}
      >
        {/* Title / subject */}
        <div className="col-span-4">
          <div className="font-semibold text-slate-900 truncate">
            <Highlight text={n.title} query={query} />
          </div>
          <div className="text-[10px] text-slate-500">
            {n.subject} • Y{n.year} • {n.branch}
          </div>
        </div>

        {/* Uploader */}
        <div className="col-span-3">
          <div className="text-slate-800 font-medium truncate">
            <Highlight text={n.uploaderName} query={query} />
          </div>
          <div className="text-[10px] text-slate-500 truncate">
            {n.uploaderEmail}
          </div>
          <div className="text-[10px] text-slate-500 capitalize">
            {n.uploaderRole}
          </div>
        </div>

        {/* Status + Type */}
        <div className="col-span-2">
          <span
            className={`px-2 py-0.5 rounded-full border text-[10px] capitalize ${statusBadge}`}
          >
            {n.approvalStatus}
          </span>
          <div className="text-[10px] text-slate-500 mt-1 uppercase">
            {n.fileType}
          </div>
          {n.reported && (
            <div className="text-[10px] text-rose-600 mt-1">
              ⚠ Reported: {n.reportReason || "User flagged"}
            </div>
          )}
        </div>

        {/* Meta */}
        <div className="col-span-2">
          <div className="text-[11px] text-slate-800">{createdStr}</div>
          <div className="text-[10px] text-slate-500">
            {n.downloads || 0} downloads
          </div>
        </div>

        {/* Actions */}
        <div
          className="col-span-1 text-right space-y-1"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            onClick={() => setPreview(n)}
            className="block text-indigo-600 hover:text-indigo-800"
          >
            View
          </button>

          {n.approvalStatus !== "approved" && (
            <button
              onClick={() => updateStatus(n._id, "approved")}
              className="block text-emerald-600 hover:text-emerald-800"
            >
              Approve
            </button>
          )}

          {n.approvalStatus !== "rejected" && (
            <button
              onClick={() => updateStatus(n._id, "rejected")}
              className="block text-rose-600 hover:text-rose-800"
            >
              Reject
            </button>
          )}

          <button
            onClick={() => deleteNote(n._id)}
            className="block text-slate-500 hover:text-slate-700"
          >
            Delete
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {/* HEADER */}
      <div className="flex justify-between items-center">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            Notes Moderation
          </h3>
          <p className="text-[11px] text-slate-500">
            Approve or remove academic notes & materials uploaded by users.
          </p>
        </div>
        <div className="text-[11px] text-slate-500">
          Last update:{" "}
          <span className="font-semibold text-slate-800">
            {formattedLastUpdated}
          </span>
        </div>
      </div>

      {/* FILTER BAR */}
      <div className="flex flex-wrap items-center gap-3 text-[11px]">
        <select
          value={branch}
          onChange={(e) => {
            setBranch(e.target.value);
            setPage(1);
          }}
          className="border border-slate-200 rounded-xl px-3 py-1 bg-white"
        >
          {BRANCHES.map((b) => (
            <option key={b}>{b}</option>
          ))}
        </select>

        <select
          value={year}
          onChange={(e) => {
            setYear(e.target.value);
            setPage(1);
          }}
          className="border border-slate-200 rounded-xl px-3 py-1 bg-white"
        >
          {YEARS.map((y) => (
            <option key={y}>{y}</option>
          ))}
        </select>

        <select
          value={type}
          onChange={(e) => {
            setType(e.target.value);
            setPage(1);
          }}
          className="border border-slate-200 rounded-xl px-3 py-1 bg-white"
        >
          {TYPES.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>

        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className="border border-slate-200 rounded-xl px-3 py-1 bg-white"
        >
          {STATUSES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>

        <select
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          className="border border-slate-200 rounded-xl px-3 py-1 bg-white"
        >
          {SORT_OPTIONS.map((s) => (
            <option key={s.key} value={s.key}>
              {s.label}
            </option>
          ))}
        </select>

        <button
          onClick={fetchNotes}
          className="ml-auto px-3 py-1 bg-slate-50 border border-slate-200 rounded-xl hover:bg-slate-100"
        >
          Refresh
        </button>

        <button
          onClick={exportCSV}
          className="px-3 py-1 bg-slate-800 text-white rounded-xl hover:bg-slate-900"
        >
          Export CSV
        </button>
      </div>

      {/* ERROR */}
      {error && (
        <div className="px-3 py-2 text-xs bg-rose-50 border border-rose-200 text-rose-700 rounded-xl">
          {error}
        </div>
      )}

      {/* TABLE */}
      <div className="border border-slate-200 rounded-2xl bg-white overflow-hidden">
        <div className="grid grid-cols-12 px-4 py-2 bg-slate-50 border-b text-[10px] font-semibold text-slate-600">
          <div className="col-span-4">Title & Subject</div>
          <div className="col-span-3">Uploader</div>
          <div className="col-span-2">Status / Type</div>
          <div className="col-span-2">Date / Downloads</div>
          <div className="col-span-1 text-right">Actions</div>
        </div>

        {loading ? (
          <div className="p-4 text-xs text-center text-slate-500">
            Loading notes…
          </div>
        ) : paginated.length === 0 ? (
          <div className="p-4 text-xs text-center text-slate-500">
            No notes found.
          </div>
        ) : (
          paginated.map((n) => <NoteRow n={n} key={n._id} />)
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

      {/* PREVIEW MODAL */}
      {preview && (
        <FilePreviewModal
          fileUrl={preview.fileUrl}
          fileType={preview.fileType}
          onClose={() => setPreview(null)}
        />
      )}
    </div>
  );
}
