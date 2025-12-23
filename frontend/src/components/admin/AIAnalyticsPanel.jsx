// src/components/admin/AIAnalyticsPanel.jsx
import React, { useEffect, useMemo, useState } from "react";
import client from "../../api/client";

/**
 * AIAnalyticsPanel
 *
 * API expected:
 * GET /api/admin/ai-logs
 * params: q, model, userType, from, to, minTokens, maxTokens, suspicious
 *
 * Objects returned:
 * {
 *   _id,
 *   userId,
 *   userName,
 *   userEmail,
 *   userType: "student" | "faculty",
 *
 *   model: "gpt-4", "mistral", "gemini-pro", ...
 *   prompt,
 *   response,
 *   tokens: { input, output, total },
 *   latencyMs,
 *   flagged: boolean,
 *
 *   createdAt,
 *   conversationId,
 *   meta: { device, ip, browser }
 * }
 */

const MODEL_FILTERS = [
  "All",
  "gpt-4",
  "gpt-4o-mini",
  "llama-3",
  "gemini-pro",
  "mistral-large",
  "custom-llm",
];

const USER_TYPES = ["All", "student", "faculty"];

const TIME_RANGES = [
  { label: "All time", value: "all" },
  { label: "Today", value: "today" },
  { label: "Last 7 Days", value: "7" },
  { label: "Last 30 Days", value: "30" },
];

const SORT_OPTIONS = [
  { key: "newest", label: "Newest" },
  { key: "oldest", label: "Oldest" },
  { key: "latency_high", label: "Latency (High → Low)" },
  { key: "latency_low", label: "Latency (Low → High)" },
  { key: "tokens_high", label: "Tokens (High → Low)" },
  { key: "tokens_low", label: "Tokens (Low → High)" },
];

// Highlight text search
function Highlight({ text, query }) {
  if (!query) return text;
  if (!text) return "";

  const lower = text.toLowerCase();
  const q = query.toLowerCase();
  const index = lower.indexOf(q);
  if (index === -1) return text;

  return (
    <>
      {text.slice(0, index)}
      <span className="bg-yellow-200 px-0.5">
        {text.slice(index, index + q.length)}
      </span>
      {text.slice(index + q.length)}
    </>
  );
}

// Slide-over to show full log
function AISlideOver({ log, onClose }) {
  if (!log) return null;

  const createdStr = log.createdAt
    ? new Date(log.createdAt).toLocaleString()
    : "—";

  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex justify-end">
      <div className="w-full max-w-2xl bg-white h-full border-l border-slate-200 shadow-2xl animate-slideLeft flex flex-col">
        <div className="px-6 py-4 border-b flex justify-between items-center bg-slate-50">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">
              AI Request Details
            </h3>
            <p className="text-xs text-slate-500">
              Conversation ID: {log.conversationId || "N/A"}
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-xl text-slate-500 hover:text-slate-700"
          >
            ✕
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-6">
          {/* USER INFO */}
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold">
              {(log.userName || "U").charAt(0).toUpperCase()}
            </div>
            <div>
              <div className="font-semibold text-slate-900 text-sm">
                {log.userName}
              </div>
              <div className="text-xs text-slate-500">{log.userEmail}</div>
              <div className="text-[11px] text-slate-500 capitalize">
                {log.userType}
              </div>
            </div>
          </div>

          {/* MODEL & META */}
          <div className="grid grid-cols-2 gap-4 text-xs">
            <div className="border p-3 rounded-xl">
              <p className="text-[11px] text-slate-500">Model</p>
              <p className="font-semibold text-slate-800 capitalize">
                {log.model}
              </p>
            </div>
            <div className="border p-3 rounded-xl">
              <p className="text-[11px] text-slate-500">Latency</p>
              <p className="font-semibold text-slate-800">
                {log.latencyMs} ms
              </p>
            </div>

            <div className="border p-3 rounded-xl">
              <p className="text-[11px] text-slate-500">Input Tokens</p>
              <p className="font-semibold">{log.tokens?.input}</p>
            </div>
            <div className="border p-3 rounded-xl">
              <p className="text-[11px] text-slate-500">Output Tokens</p>
              <p className="font-semibold">{log.tokens?.output}</p>
            </div>
          </div>

          {/* PROMPT */}
          <div>
            <h4 className="text-sm font-semibold mb-2 text-slate-800">
              Prompt
            </h4>
            <pre className="p-3 bg-slate-100 rounded-xl text-xs whitespace-pre-wrap">
              {log.prompt}
            </pre>
          </div>

          {/* RESPONSE */}
          <div>
            <h4 className="text-sm font-semibold mb-2 text-slate-800">
              Response
            </h4>
            <pre className="p-3 bg-slate-100 rounded-xl text-xs whitespace-pre-wrap">
              {log.response}
            </pre>
          </div>

          {/* META */}
          <div>
            <h4 className="text-sm font-semibold mb-2 text-slate-800">
              Metadata
            </h4>
            <div className="p-3 bg-slate-50 border rounded-xl text-xs space-y-1">
              <p>IP: {log.meta?.ip}</p>
              <p>Device: {log.meta?.device}</p>
              <p>Browser: {log.meta?.browser}</p>
              <p>Created At: {createdStr}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AIAnalyticsPanel({
  poll,
  pollInterval,
  query,
  showAdvanced,
  adminId,
}) {
  const [logs, setLogs] = useState([]);
  const [filtered, setFiltered] = useState([]);

  const [model, setModel] = useState("All");
  const [userType, setUserType] = useState("All");
  const [timeRange, setTimeRange] = useState("all");

  const [minTokens, setMinTokens] = useState("");
  const [maxTokens, setMaxTokens] = useState("");

  const [sort, setSort] = useState("newest");

  const [page, setPage] = useState(1);
  const pageSize = 10;

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [slideLog, setSlideLog] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);

  const fetchLogs = async () => {
    setLoading(true);
    setError("");

    const fromDate =
      timeRange === "today"
        ? new Date().toISOString().slice(0, 10)
        : timeRange === "7"
        ? new Date(Date.now() - 7 * 86400000).toISOString()
        : timeRange === "30"
        ? new Date(Date.now() - 30 * 86400000).toISOString()
        : undefined;

    try {
      const res = await client.get("/api/admin/ai-logs", {
        params: {
          q: query || "",
          model: model === "All" ? undefined : model,
          userType: userType === "All" ? undefined : userType,
          from: fromDate,
          minTokens,
          maxTokens,
        },
      });

      setLogs(res.data || []);
      setLastUpdated(new Date().toISOString());
    } catch (err) {
      console.error("Failed to load logs", err);
      setError("Failed to load AI logs.");
    } finally {
      setLoading(false);
    }
  };

  // Initial + filter change
  useEffect(() => {
    fetchLogs();
  }, [query, model, userType, timeRange, minTokens, maxTokens]);

  // Polling
  useEffect(() => {
    if (!poll) return;
    const id = setInterval(fetchLogs, pollInterval);
    return () => clearInterval(id);
  }, [poll, pollInterval]);

  // Sort logs
  useEffect(() => {
    let list = [...logs];

    list.sort((a, b) => {
      if (sort === "newest")
        return new Date(b.createdAt) - new Date(a.createdAt);
      if (sort === "oldest")
        return new Date(a.createdAt) - new Date(b.createdAt);
      if (sort === "latency_high")
        return b.latencyMs - a.latencyMs;
      if (sort === "latency_low")
        return a.latencyMs - b.latencyMs;
      if (sort === "tokens_high")
        return b.tokens?.total - a.tokens?.total;
      if (sort === "tokens_low")
        return a.tokens?.total - b.tokens?.total;
      return 0;
    });

    setFiltered(list);
  }, [logs, sort]);

  // Pagination
  const totalPages = Math.ceil(filtered.length / pageSize);
  const pageData = filtered.slice((page - 1) * pageSize, page * pageSize);

  const formattedLastUpdated = useMemo(() => {
    if (!lastUpdated) return "Never";
    return new Date(lastUpdated).toLocaleTimeString();
  }, [lastUpdated]);

  // Stats summary
  const stats = useMemo(() => {
    let totalRequests = filtered.length;
    let avgLatency =
      filtered.reduce((a, b) => a + b.latencyMs, 0) / (filtered.length || 1);
    let suspicious = filtered.filter((l) => l.flagged).length;

    let modelCount = {};
    filtered.forEach((l) => {
      modelCount[l.model] = (modelCount[l.model] || 0) + 1;
    });

    return {
      totalRequests,
      avgLatency: Math.round(avgLatency),
      suspicious,
      models: modelCount,
    };
  }, [filtered]);

  // Actions
  const markSuspicious = async (id) => {
    try {
      await client.put(`/api/admin/ai-logs/${id}/flag`, { adminId });
      fetchLogs();
    } catch (err) {
      console.error(err);
      alert("Failed to flag");
    }
  };

  const clearSuspicious = async (id) => {
    try {
      await client.put(`/api/admin/ai-logs/${id}/clear-flag`, { adminId });
      fetchLogs();
    } catch (err) {
      console.error(err);
      alert("Failed to clear flag");
    }
  };

  const exportCSV = () => {
    if (!filtered.length) return;

    const header =
      "User,Email,Type,Model,Prompt,Response,Latency,Tokens,Created\n";
    const rows = filtered
      .map((l) =>
        [
          l.userName,
          l.userEmail,
          l.userType,
          l.model,
          JSON.stringify(l.prompt),
          JSON.stringify(l.response),
          l.latencyMs,
          l.tokens?.total,
          new Date(l.createdAt).toLocaleString(),
        ].join(",")
      )
      .join("\n");

    const blob = new Blob([header + rows], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "ai_logs.csv";
    a.click();
  };

  // Row component
  const Row = ({ l }) => {
    const createdStr = new Date(l.createdAt).toLocaleTimeString();

    return (
      <div
        className="grid grid-cols-12 gap-1 px-4 py-2 border-b border-slate-100 hover:bg-slate-50 text-[11px] cursor-pointer"
        onClick={() => setSlideLog(l)}
      >
        <div className="col-span-3 font-semibold text-slate-800">
          <Highlight text={l.userName} query={query} />
          <div className="text-[10px] text-slate-500">{l.userEmail}</div>
        </div>

        <div className="col-span-2 capitalize">{l.model}</div>

        <div className="col-span-3 truncate">
          <Highlight text={l.prompt} query={query} />
        </div>

        <div className="col-span-1">{l.latencyMs}ms</div>

        <div className="col-span-1">{l.tokens?.total}</div>

        <div className="col-span-1">{createdStr}</div>

        <div
          className="col-span-1 text-right space-x-2"
          onClick={(e) => e.stopPropagation()}
        >
          {!l.flagged ? (
            <button
              onClick={() => markSuspicious(l._id)}
              className="text-rose-600 hover:text-rose-800 font-medium"
            >
              Flag
            </button>
          ) : (
            <button
              onClick={() => clearSuspicious(l._id)}
              className="text-emerald-600 hover:text-emerald-800 font-medium"
            >
              Clear
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {/* HEADER */}
      <div className="flex justify-between items-center">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">AI Analytics</h3>
          <p className="text-[11px] text-slate-500">
            Analyze AI queries, model performance and suspicious activity.
          </p>
        </div>
        <div className="text-[11px] text-slate-500">
          Last update:{" "}
          <span className="font-semibold text-slate-800">
            {formattedLastUpdated}
          </span>
        </div>
      </div>

      {/* STATS GRID */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
        <div className="p-4 bg-indigo-50 border border-indigo-200 rounded-xl">
          <div className="text-[11px]">Total Requests</div>
          <div className="text-xl font-bold">{stats.totalRequests}</div>
        </div>

        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl">
          <div className="text-[11px]">Avg Latency</div>
          <div className="text-xl font-bold">{stats.avgLatency}ms</div>
        </div>

        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl">
          <div className="text-[11px]">Suspicious</div>
          <div className="text-xl font-bold">{stats.suspicious}</div>
        </div>

        <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl">
          <div className="text-[11px]">Models Used</div>
          <div className="text-sm font-semibold mt-1">
            {Object.keys(stats.models).length}
          </div>
        </div>
      </div>

      {/* FILTERS */}
      <div className="flex flex-wrap gap-3 text-[11px]">
        <select
          value={model}
          onChange={(e) => setModel(e.target.value)}
          className="px-3 py-1 border rounded-xl bg-white"
        >
          {MODEL_FILTERS.map((m) => (
            <option key={m}>{m}</option>
          ))}
        </select>

        <select
          value={userType}
          onChange={(e) => setUserType(e.target.value)}
          className="px-3 py-1 border rounded-xl bg-white"
        >
          {USER_TYPES.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>

        <select
          value={timeRange}
          onChange={(e) => setTimeRange(e.target.value)}
          className="px-3 py-1 border rounded-xl bg-white"
        >
          {TIME_RANGES.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>

        {/* TOKENS RANGE */}
        <input
          type="number"
          placeholder="Min tokens"
          value={minTokens}
          onChange={(e) => setMinTokens(e.target.value)}
          className="px-2 py-1 border rounded-lg w-24"
        />
        <input
          type="number"
          placeholder="Max tokens"
          value={maxTokens}
          onChange={(e) => setMaxTokens(e.target.value)}
          className="px-2 py-1 border rounded-lg w-24"
        />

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

        <button
          onClick={fetchLogs}
          className="px-3 py-1 bg-slate-50 border rounded-xl hover:bg-slate-100"
        >
          Refresh
        </button>

        <button
          onClick={exportCSV}
          className="px-3 py-1 bg-slate-800 text-white rounded-xl hover:bg-slate-900 ml-auto"
        >
          Export CSV
        </button>
      </div>

      {/* ERROR */}
      {error && (
        <div className="px-3 py-2 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 text-xs">
          {error}
        </div>
      )}

      {/* TABLE */}
      <div className="border rounded-2xl bg-white overflow-hidden">
        <div className="grid grid-cols-12 px-4 py-2 text-[10px] font-semibold bg-slate-50 border-b">
          <div className="col-span-3">User</div>
          <div className="col-span-2">Model</div>
          <div className="col-span-3">Prompt</div>
          <div className="col-span-1">Latency</div>
          <div className="col-span-1">Tokens</div>
          <div className="col-span-1">Time</div>
          <div className="col-span-1 text-right">Actions</div>
        </div>

        {loading ? (
          <div className="p-4 text-center text-xs text-slate-500">
            Loading AI logs…
          </div>
        ) : pageData.length === 0 ? (
          <div className="p-4 text-center text-xs text-slate-500">
            No logs found.
          </div>
        ) : (
          pageData.map((l) => <Row key={l._id} l={l} />)
        )}
      </div>

      {/* PAGINATION */}
      {totalPages > 1 && (
        <div className="flex justify-between items-center text-[11px]">
          <button
            disabled={page === 1}
            onClick={() => setPage((p) => p - 1)}
            className="px-3 py-1 bg-slate-100 rounded-xl disabled:opacity-40"
          >
            Prev
          </button>
          <span>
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
        <AISlideOver log={slideLog} onClose={() => setSlideLog(null)} />
      )}
    </div>
  );
}
