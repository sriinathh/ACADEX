import React, { useEffect, useState } from "react";
import client from "../../api/client";
import { useToast } from "../../context/ToastContext";

export default function CommunityQueries() {
  const [threads, setThreads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [replying, setReplying] = useState({});
  const [expanded, setExpanded] = useState({}); // threadId -> bool
  const [statusFilter, setStatusFilter] = useState("all"); // all | open | resolved
  const [search, setSearch] = useState("");

  const toast = useToast();

  const normalizeList = (d) =>
    Array.isArray(d) ? d : d?.threads || d?.data || (d ? [d] : []);

  const fetchThreads = async () => {
    setLoading(true);
    try {
      const res = await client.get("/api/events/queries");
      const list = normalizeList(res?.data);
      setThreads(list);
    } catch (err) {
      console.warn(
        "queries primary call failed, falling back to public route",
        err?.response?.status || err?.message || err
      );
      try {
        const res2 = await client.get("/api/events/queries/public");
        const list2 = normalizeList(res2?.data);
        setThreads(list2);
      } catch (err2) {
        console.error(err2);
        toast.error("Failed to load queries");
      }
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchThreads();
  }, []);

  const sendReply = async (id) => {
    const text = replying[id];
    if (!text?.trim()) return toast.error("Type a reply");
    try {
      await client.post("/api/events/queries/reply", {
        threadId: id,
        reply: text.trim(),
      });
      setReplying((s) => ({ ...s, [id]: "" }));
      await fetchThreads();
      toast.success("Reply posted");
    } catch (err) {
      console.error(err);
      toast.error("Reply failed");
    }
  };

  const toggleExpand = (id) => {
    setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const getStatusBadge = (status) => {
    const s = (status || "open").toLowerCase();
    if (s === "resolved" || s === "closed") {
      return {
        label: "Resolved",
        className:
          "bg-emerald-50 text-emerald-700 border border-emerald-100",
      };
    }
    if (s === "pending") {
      return {
        label: "Pending",
        className: "bg-amber-50 text-amber-700 border border-amber-100",
      };
    }
    return {
      label: "Open",
      className: "bg-blue-50 text-blue-700 border border-blue-100",
    };
  };

  const formatDateTime = (value) => {
    if (!value) return "";
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleString(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
    });
  };

  // Filter + search
  const filteredThreads = threads.filter((t) => {
    const s = (t.status || "open").toLowerCase();
    if (statusFilter === "open" && s !== "open" && s !== "pending") return false;
    if (statusFilter === "resolved" && s !== "resolved" && s !== "closed")
      return false;

    if (!search.trim()) return true;

    const q = search.toLowerCase();
    return (
      t.title?.toLowerCase().includes(q) ||
      t.body?.toLowerCase().includes(q) ||
      t.authorName?.toLowerCase().includes(q)
    );
  });

  const total = threads.length;
  const openCount = threads.filter(
    (t) =>
      (t.status || "open").toLowerCase() === "open" ||
      (t.status || "open").toLowerCase() === "pending"
  ).length;

  return (
    <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-5 flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h4 className="text-md font-semibold text-gray-800">
            Community Queries
          </h4>
          <p className="text-xs text-gray-500">
            {total > 0
              ? `${total} total • ${openCount} open`
              : "Student questions about events & exams"}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {/* Status filter */}
          <div className="flex bg-gray-50 border border-gray-200 rounded-full overflow-hidden text-[11px]">
            {["all", "open", "resolved"].map((s) => (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                className={`px-2 py-1 capitalize ${
                  statusFilter === s
                    ? "bg-white text-emerald-700"
                    : "text-gray-500"
                }`}
              >
                {s}
              </button>
            ))}
          </div>
          {/* Refresh */}
          <button
            onClick={fetchThreads}
            className="text-xs px-2 py-1 border border-gray-200 rounded-lg text-gray-600 hover:bg-gray-50"
          >
            Refresh
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="mt-3">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by title, description, or student name..."
          className="w-full text-sm px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500"
        />
      </div>

      {/* Content */}
      <div className="mt-3 space-y-3 flex-1 overflow-y-auto custom-scrollbar">
        {loading ? (
          <div className="space-y-2 animate-pulse">
            <div className="h-8 bg-gray-100 rounded" />
            <div className="h-8 bg-gray-100 rounded" />
            <div className="h-8 bg-gray-100 rounded" />
          </div>
        ) : (
          <div className="space-y-3">
            {filteredThreads.length === 0 && (
              <p className="text-sm text-gray-500 bg-gray-50 border border-dashed border-gray-200 rounded-lg p-3 text-center">
                No queries found. Students can use the community section to ask
                doubts about events, registrations, and exams.
              </p>
            )}

            {filteredThreads.map((t) => {
              const statusObj = getStatusBadge(t.status);
              const replies = t.replies || [];
              const isExpanded = expanded[t._id];
              return (
                <div
                  key={t._id}
                  className="p-3 border border-gray-100 rounded-lg hover:border-emerald-100 hover:bg-emerald-50/30 transition"
                >
                  {/* Top row */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-col gap-1">
                      <div className="text-sm font-medium text-gray-800">
                        {t.title || "Untitled Query"}
                      </div>
                      <div className="text-xs text-gray-500">
                        {t.body || "No description provided."}
                      </div>
                      <div className="text-[11px] text-gray-400 mt-1 flex flex-wrap gap-2">
                        {t.authorName && (
                          <span>By {t.authorName}</span>
                        )}
                        {t.createdAt && (
                          <span>• {formatDateTime(t.createdAt)}</span>
                        )}
                        {t.eventTitle && (
                          <span>• About: {t.eventTitle}</span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-1">
                      {/* Status badge */}
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full ${statusObj.className}`}
                      >
                        {statusObj.label}
                      </span>
                      {/* Replies count & toggle */}
                      <button
                        onClick={() => toggleExpand(t._id)}
                        className="text-[11px] text-emerald-700 hover:text-emerald-800 mt-1"
                      >
                        {replies.length
                          ? isExpanded
                            ? `Hide replies (${replies.length})`
                            : `View replies (${replies.length})`
                          : "No replies yet"}
                      </button>
                    </div>
                  </div>

                  {/* Replies */}
                  {isExpanded && replies.length > 0 && (
                    <div className="mt-2 space-y-1">
                      {replies.map((r) => (
                        <div
                          key={r._id}
                          className="text-sm text-gray-700 bg-gray-50 border border-gray-100 p-2 rounded"
                        >
                          <div className="flex justify-between items-start gap-2">
                            <div className="flex-1">
                              <div>{r.text}</div>
                              {r.authorName && (
                                <div className="text-[11px] text-gray-400 mt-1">
                                  — {r.authorName}
                                </div>
                              )}
                            </div>
                            {r.createdAt && (
                              <div className="text-[10px] text-gray-400 whitespace-nowrap">
                                {formatDateTime(r.createdAt)}
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Reply input */}
                  <div className="mt-2 flex gap-2">
                    <input
                      value={replying[t._id] || ""}
                      onChange={(e) =>
                        setReplying((s) => ({
                          ...s,
                          [t._id]: e.target.value,
                        }))
                      }
                      className="flex-1 text-sm px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500"
                      placeholder="Write a reply to this query..."
                    />
                    <button
                      onClick={() => sendReply(t._id)}
                      className="px-3 py-2 bg-emerald-600 text-white rounded-lg text-xs font-medium hover:bg-emerald-700 transition"
                    >
                      Reply
                    </button>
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
