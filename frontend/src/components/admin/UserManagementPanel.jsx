// src/components/admin/UserManagementPanel.jsx
import React, {
  useEffect,
  useMemo,
  useState,
  useCallback,
  useRef,
} from "react";
import client from "../../api/client";

// ========== Constants for Filters ==========
const ROLE_FILTERS = [
  { key: "all", label: "All Users" },
  { key: "student", label: "Students" },
  { key: "faculty", label: "Faculty" },
  { key: "admin", label: "Admins" },
];

const STATUS_FILTERS = [
  { key: "all", label: "All Status" },
  { key: "active", label: "Active" },
  { key: "pending", label: "Pending" },
  { key: "blocked", label: "Blocked" },
];

const SORT_OPTIONS = [
  { key: "name_asc", label: "Name (A-Z)" },
  { key: "name_desc", label: "Name (Z-A)" },
  { key: "date_new", label: "Newest First" },
  { key: "date_old", label: "Oldest First" },
];

// ========== Helper: Highlight Search ==========
function Highlight({ text, query }) {
  if (!query) return text;
  const lower = text.toLowerCase();
  const q = query.toLowerCase();
  const index = lower.indexOf(q);
  if (index === -1) return text;
  return (
    <>
      {text.slice(0, index)}
      <span className="bg-yellow-200">{text.slice(index, index + q.length)}</span>
      {text.slice(index + q.length)}
    </>
  );
}

// ========== Slide-Over User Details ==========
function UserDetailsSlideOver({ user, onClose }) {
  if (!user) return null;
  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex justify-end z-50">
      <div className="w-full max-w-md h-full bg-white shadow-2xl animate-slideLeft border-l border-slate-200 flex flex-col">
        {/* HEADER */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-slate-800">User Details</h3>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 text-xl"
          >
            ✕
          </button>
        </div>

        {/* BODY */}
        <div className="p-6 overflow-y-auto space-y-5">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-slate-200 flex items-center justify-center text-2xl font-semibold text-slate-700">
              {(user.name || "U").charAt(0)}
            </div>
            <div>
              <h4 className="text-lg font-semibold text-slate-900">{user.name}</h4>
              <p className="text-sm text-slate-500">{user.email}</p>
              <span className="text-xs px-2 py-0.5 rounded-lg bg-indigo-50 text-indigo-700 font-semibold">
                {user.role}
              </span>
            </div>
          </div>

          <div className="space-y-2 text-sm text-slate-700">
            <p>
              <strong>User ID:</strong> {user._id}
            </p>
            <p>
              <strong>Status:</strong>{" "}
              <span className="capitalize">{user.status}</span>
            </p>
            <p>
              <strong>Registered:</strong>{" "}
              {user.createdAt ? new Date(user.createdAt).toLocaleString() : "—"}
            </p>
            <p>
              <strong>Last Login:</strong>{" "}
              {user.lastLogin ? new Date(user.lastLogin).toLocaleString() : "—"}
            </p>
          </div>

          <h4 className="text-sm font-semibold text-slate-800 mt-3">
            Recent Activity
          </h4>
          <div className="border border-slate-200 rounded-xl max-h-40 overflow-y-auto">
            {(user.activity || []).length === 0 ? (
              <p className="text-xs text-slate-500 p-3">No activity found.</p>
            ) : (
              user.activity.map((log, i) => (
                <div
                  key={i}
                  className="px-3 py-2 border-b border-slate-50 text-xs text-slate-600"
                >
                  <div className="font-medium text-slate-800">
                    {log.action}
                  </div>
                  <div className="text-slate-400">
                    {new Date(log.time).toLocaleString()}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ================================================================
// MAIN COMPONENT: UserManagementPanel
// ================================================================
export default function UserManagementPanel({
  poll,
  pollInterval,
  query,
  filterRole = "all",
  adminId,
}) {
  // States
  const [users, setUsers] = useState([]);
  const [filtered, setFiltered] = useState([]);

  const [role, setRole] = useState(filterRole);
  const [status, setStatus] = useState("all");
  const [sort, setSort] = useState("name_asc");

  const [page, setPage] = useState(1);
  const pageSize = 10;

  const [slideUser, setSlideUser] = useState(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [lastUpdated, setLastUpdated] = useState(null);

  const fetchUsers = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await client.get("/api/admin/users", {
        params: {
          role: role === "all" ? undefined : role,
          status: status === "all" ? undefined : status,
          q: query || "",
        },
      });
      setUsers(res.data || []);
      setLastUpdated(new Date().toISOString());
    } catch (err) {
      console.error(err);
      setError("Failed to fetch users");
    }
    setLoading(false);
  };

  // Initial + filter/query change
  useEffect(() => {
    fetchUsers();
  }, [query, role, status]);

  // Polling
  useEffect(() => {
    if (!poll) return;
    const id = setInterval(fetchUsers, pollInterval);
    return () => clearInterval(id);
  }, [poll, pollInterval, query, role, status]);

  // Filtering & Sorting
  useEffect(() => {
    let list = [...users];

    // Sorting
    list.sort((a, b) => {
      if (sort === "name_asc") return a.name.localeCompare(b.name);
      if (sort === "name_desc") return b.name.localeCompare(a.name);
      if (sort === "date_new")
        return new Date(b.createdAt) - new Date(a.createdAt);
      if (sort === "date_old")
        return new Date(a.createdAt) - new Date(b.createdAt);
      return 0;
    });

    setFiltered(list);
  }, [users, sort]);

  // Pagination
  const totalPages = Math.ceil(filtered.length / pageSize);
  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  // Admin Actions
  const handleBlock = async (id) => {
    if (!window.confirm("Block this user?")) return;
    await client.put(`/api/admin/users/${id}/block`);
    fetchUsers();
  };

  const handleUnblock = async (id) => {
    await client.put(`/api/admin/users/${id}/unblock`);
    fetchUsers();
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this user permanently?")) return;
    await client.delete(`/api/admin/users/${id}`);
    fetchUsers();
  };

  const handleExportCSV = () => {
    if (filtered.length === 0) return;

    const header = "Name,Email,Role,Status,Created At\n";
    const rows = filtered
      .map(
        (u) =>
          `${u.name},${u.email},${u.role},${u.status},${new Date(
            u.createdAt
          ).toLocaleString()}`
      )
      .join("\n");

    const blob = new Blob([header + rows], { type: "text/csv" });
    const url = URL.createObjectURL(blob);

    const a = document.createElement("a");
    a.href = url;
    a.download = "users.csv";
    a.click();

    URL.revokeObjectURL(url);
  };

  const formattedTime = useMemo(() => {
    if (!lastUpdated) return "Never";
    try {
      return new Date(lastUpdated).toLocaleTimeString();
    } catch {
      return "Unknown";
    }
  }, [lastUpdated]);

  return (
    <div className="space-y-5">
      {/* HEADER */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">User Management</h3>
          <p className="text-[11px] text-slate-500">
            View, filter, block, and remove users.
          </p>
        </div>
        <div className="flex items-center gap-2 text-[11px]">
          <span className="text-slate-500">
            Last synced:{" "}
            <span className="font-semibold text-slate-800">{formattedTime}</span>
          </span>
          <button
            onClick={fetchUsers}
            className="px-2 py-1 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100"
          >
            Refresh
          </button>
        </div>
      </div>

      {/* FILTERS BAR */}
      <div className="flex flex-wrap items-center gap-3 text-[11px]">
        <select
          value={role}
          onChange={(e) => {
            setPage(1);
            setRole(e.target.value);
          }}
          className="border border-slate-200 bg-white rounded-xl px-3 py-1"
        >
          {ROLE_FILTERS.map((r) => (
            <option key={r.key} value={r.key}>
              {r.label}
            </option>
          ))}
        </select>

        <select
          value={status}
          onChange={(e) => {
            setPage(1);
            setStatus(e.target.value);
          }}
          className="border border-slate-200 bg-white rounded-xl px-3 py-1"
        >
          {STATUS_FILTERS.map((s) => (
            <option key={s.key} value={s.key}>
              {s.label}
            </option>
          ))}
        </select>

        <select
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          className="border border-slate-200 bg-white rounded-xl px-3 py-1"
        >
          {SORT_OPTIONS.map((s) => (
            <option key={s.key} value={s.key}>
              {s.label}
            </option>
          ))}
        </select>

        {/* Export */}
        <button
          onClick={handleExportCSV}
          className="px-3 py-1 rounded-xl bg-slate-800 text-white hover:bg-slate-900"
        >
          Export CSV
        </button>
      </div>

      {/* TABLE */}
      <div className="border border-slate-200 rounded-2xl bg-white overflow-hidden">
        <div className="grid grid-cols-12 text-[10px] font-semibold text-slate-500 px-4 py-2 border-b border-slate-100 bg-slate-50">
          <div className="col-span-4">User</div>
          <div className="col-span-2">Role</div>
          <div className="col-span-2">Status</div>
          <div className="col-span-2">Registered</div>
          <div className="col-span-2 text-right">Actions</div>
        </div>

        {loading && (
          <div className="p-4 text-center text-xs text-slate-500">
            Loading users…
          </div>
        )}

        {!loading && paginated.length === 0 && (
          <div className="p-4 text-center text-xs text-slate-500">
            No matching users found.
          </div>
        )}

        {!loading &&
          paginated.map((u) => (
            <div
              className="grid grid-cols-12 px-4 py-2 text-[11px] border-b border-slate-50 hover:bg-slate-50 transition"
              key={u._id}
            >
              {/* USER */}
              <div
                className="col-span-4 flex items-center gap-2 cursor-pointer"
                onClick={() => setSlideUser(u)}
              >
                <div className="w-8 h-8 bg-slate-200 rounded-full flex items-center justify-center font-semibold text-slate-700">
                  {(u.name || "U").charAt(0)}
                </div>
                <div className="flex flex-col">
                  <span className="font-semibold text-slate-800">
                    <Highlight text={u.name} query={query} />
                  </span>
                  <span className="text-slate-500">
                    <Highlight text={u.email} query={query} />
                  </span>
                </div>
              </div>

              {/* ROLE */}
              <div className="col-span-2 capitalize font-medium text-slate-700">
                {u.role}
              </div>

              {/* STATUS */}
              <div className="col-span-2 capitalize">
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] border ${
                    u.status === "active"
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : u.status === "blocked"
                      ? "bg-rose-50 text-rose-700 border-rose-200"
                      : "bg-slate-100 text-slate-600 border-slate-200"
                  }`}
                >
                  {u.status}
                </span>
              </div>

              {/* REGISTERED */}
              <div className="col-span-2">
                {new Date(u.createdAt).toLocaleDateString()}
              </div>

              {/* ACTIONS */}
              <div className="col-span-2 text-right space-x-2">
                {u.status !== "blocked" ? (
                  <button
                    onClick={() => handleBlock(u._id)}
                    className="text-rose-500 hover:text-rose-700 font-medium"
                  >
                    Block
                  </button>
                ) : (
                  <button
                    onClick={() => handleUnblock(u._id)}
                    className="text-emerald-600 hover:text-emerald-700 font-medium"
                  >
                    Unblock
                  </button>
                )}
                <button
                  onClick={() => handleDelete(u._id)}
                  className="text-slate-500 hover:text-slate-700 font-medium"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
      </div>

      {/* PAGINATION */}
      {totalPages > 1 && (
        <div className="flex justify-between items-center text-[11px] mt-2">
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

      {/* Slide-over */}
      {slideUser && (
        <UserDetailsSlideOver
          user={slideUser}
          onClose={() => setSlideUser(null)}
        />
      )}
    </div>
  );
}
