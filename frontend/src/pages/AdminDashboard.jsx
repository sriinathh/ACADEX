import React, {
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
} from "react";
import { useNavigate } from "react-router-dom";

import AdminSidebar from "../components/admin/AdminSidebar";
import AdminStatsCards from "../components/admin/AdminStatsCards";
import UserManagementPanel from "../components/admin/UserManagementPanel";
import EventApprovalPanel from "../components/admin/EventApprovalPanel";
import ExamMonitoringPanel from "../components/admin/ExamMonitoringPanel";
import SeatingMonitoringPanel from "../components/admin/SeatingMonitoringPanel";
import PaymentsPanel from "../components/admin/PaymentsPanel";
import NotesModerationPanel from "../components/admin/NotesModerationPanel";
import AIAnalyticsPanel from "../components/admin/AIAnalyticsPanel";
import SystemLogsPanel from "../components/admin/SystemLogsPanel";
import ActiveUsersPanel from "../components/admin/ActiveUsersPanel";
import AdminProfileModal from "../components/admin/AdminProfileModal";
import ChatBot from "../components/common/ChatBot";

import client from "../api/client";
import { useAuth } from "../context/AuthContext";

const AVAILABLE_SECTIONS = [
  "Overview",
  "Active Users",
  "Users",
  "Faculty",
  "Events",
  "Seating",
  "Exams",
  "Payments",
  "Notes",
  "AI",
  "Logs",
  "Settings",
];

const SECTION_META = {
  Overview: {
    title: "System Overview",
    subtitle: "Live health, KPIs & AI insights",
  },
  "Active Users": {
    title: "Live Activity",
    subtitle: "Online students, faculty & active sessions",
  },
  Users: {
    title: "Student Management",
    subtitle: "Manage students, status & access",
  },
  Faculty: {
    title: "Faculty Management",
    subtitle: "Approve, monitor & control faculty accounts",
  },
  Events: {
    title: "Events & Approvals",
    subtitle: "Handle fest, club & academic events in one place",
  },
  Seating: {
    title: "Seating Plans",
    subtitle: "Monitor & control exam seating allocations",
  },
  Exams: {
    title: "Exam Monitoring",
    subtitle: "Track exam sessions, flags & anomalies",
  },
  Payments: {
    title: "Payments & Fees",
    subtitle: "Monitor exam fee, status & payment logs",
  },
  Notes: {
    title: "Notes Moderation",
    subtitle: "Approve, remove & curate academic materials",
  },
  AI: {
    title: "AI Analytics",
    subtitle: "Track AI usage, performance & risk",
  },
  Logs: {
    title: "System Logs",
    subtitle: "Audit trail of actions & security events",
  },
  Settings: {
    title: "Admin Settings",
    subtitle: "Control realtime, polling & system preferences",
  },
};

export default function AdminDashboard() {
  const [active, setActive] = useState("Overview");
  const [stats, setStats] = useState(null);
  const [statsLoading, setStatsLoading] = useState(false);
  const [statsError, setStatsError] = useState("");

  const [query, setQuery] = useState("");
  const [poll, setPoll] = useState(true);
  const [pollInterval, setPollInterval] = useState(10000);

  const [showProfile, setShowProfile] = useState(false);
  const [lastUpdatedAt, setLastUpdatedAt] = useState(null);
  const [manualRefreshLoading, setManualRefreshLoading] = useState(false);

  const [isFocusedSearch, setIsFocusedSearch] = useState(false);

  const { logout, user } = useAuth();
  const navigate = useNavigate();

  const searchInputRef = useRef(null);
  const pollIntervalInputRef = useRef(null);

  const currentSectionMeta = useMemo(
    () => SECTION_META[active] || SECTION_META["Overview"],
    [active]
  );

  const handleLogout = () => {
    logout();
    try {
      navigate("/admin-login");
    } catch {
      navigate("/login/student");
    }
  };

  const handleSectionChange = (section) => {
    setActive(section);
    setQuery("");
  };

  const handleSearchChange = (e) => {
    setQuery(e.target.value);
  };

  const handleRealtimeToggle = (e) => {
    setPoll(e.target.checked);
  };

  const handlePollIntervalChange = (e) => {
    const value = Number(e.target.value);
    if (!Number.isNaN(value) && value >= 3000 && value <= 60000) {
      setPollInterval(value);
    }
  };

  const fetchStats = useCallback(
    async (force = false) => {
      setStatsLoading((prev) => (force ? true : prev || !stats));
      setStatsError("");
      try {
        const res = await client.get("/api/admin/stats");
        setStats(res.data);
        setLastUpdatedAt(new Date().toISOString());
      } catch (error) {
        console.error("Failed to fetch admin stats:", error);
        setStatsError("Unable to load stats. Please try again.");
      } finally {
        setStatsLoading(false);
      }
    },
    [stats]
  );

  const handleManualRefresh = async () => {
    setManualRefreshLoading(true);
    try {
      await fetchStats(true);
    } finally {
      setManualRefreshLoading(false);
    }
  };

  useEffect(() => {
    fetchStats(true);
  }, [fetchStats]);

  useEffect(() => {
    if (!poll) return;
    fetchStats();
    const id = setInterval(fetchStats, pollInterval);
    return () => clearInterval(id);
  }, [poll, pollInterval, fetchStats]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
        setIsFocusedSearch(true);
      }

      if (e.key === "Escape" && document.activeElement === searchInputRef.current) {
        searchInputRef.current.blur();
        setIsFocusedSearch(false);
      }

      if (e.altKey && !isFocusedSearch) {
        const currentIndex = AVAILABLE_SECTIONS.indexOf(active);
        if (currentIndex === -1) return;

        if (e.key === "ArrowRight") {
          const nextIndex = (currentIndex + 1) % AVAILABLE_SECTIONS.length;
          setActive(AVAILABLE_SECTIONS[nextIndex]);
        }
        if (e.key === "ArrowLeft") {
          const prevIndex =
            (currentIndex - 1 + AVAILABLE_SECTIONS.length) %
            AVAILABLE_SECTIONS.length;
          setActive(AVAILABLE_SECTIONS[prevIndex]);
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [active, isFocusedSearch]);

  const formattedLastUpdated = useMemo(() => {
    if (!lastUpdatedAt) return "Never";
    try {
      const d = new Date(lastUpdatedAt);
      return d.toLocaleTimeString();
    } catch {
      return "Unknown";
    }
  }, [lastUpdatedAt]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-slate-100 to-slate-50 p-4 md:p-6">
      <div className="max-w-7xl mx-auto grid grid-cols-12 gap-4 md:gap-6">
        {/* SIDEBAR */}
        <aside className="col-span-12 lg:col-span-3">
          <div className="bg-white/90 backdrop-blur-sm rounded-2xl border border-slate-200 shadow-sm h-full">
            <AdminSidebar
              sections={AVAILABLE_SECTIONS}
              active={active}
              onSelect={handleSectionChange}
            />
          </div>
        </aside>

        {/* MAIN CONTENT */}
        <main className="col-span-12 lg:col-span-9 flex flex-col gap-4 md:gap-6">
          {/* TOP BAR */}
          <header className="bg-white/90 backdrop-blur-sm rounded-2xl border border-slate-200 shadow-sm px-4 md:px-6 py-4 flex flex-col gap-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-xl md:text-2xl font-extrabold tracking-tight text-slate-900">
                  Admin Dashboard
                </h2>
                <div className="mt-1">
                  <p className="text-sm font-medium text-slate-800">
                    {currentSectionMeta.title}
                  </p>
                  <p className="text-xs text-slate-500">
                    {currentSectionMeta.subtitle}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                {/* search */}
                <div className="hidden md:block">
                  <div className="relative">
                    <input
                      ref={searchInputRef}
                      value={query}
                      onChange={handleSearchChange}
                      onBlur={() => setIsFocusedSearch(false)}
                      onFocus={() => setIsFocusedSearch(true)}
                      className="border border-slate-200 rounded-xl px-3 pl-9 py-2 w-64 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/70 focus:border-indigo-500 bg-slate-50"
                      placeholder="Search users, events, ids... (Ctrl+K)"
                    />
                    <span className="absolute left-2.5 top-2.5 text-slate-400 text-xs">
                      
                    </span>
                  </div>
                </div>

                {/* bell */}
                <button
                  type="button"
                  className="px-2.5 py-2 bg-white border border-slate-200 rounded-xl shadow-sm hover:shadow-md hover:border-indigo-200 transition flex items-center justify-center"
                  title="Notifications"
                >
                  <span className="relative">
                    
                    <span className="absolute -top-1 -right-1 inline-flex h-2 w-2 rounded-full bg-red-500" />
                  </span>
                </button>

                <div className="flex items-center gap-2 md:gap-3">
                  

                  <button
                    onClick={handleLogout}
                    title="Logout"
                    className="px-3 py-2 bg-white border border-slate-200 rounded-xl shadow-sm hover:shadow-md hover:border-red-200 transition flex items-center gap-2 text-xs md:text-sm"
                  >
                    <span className="hidden sm:inline text-slate-700">
                      Logout
                    </span>
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-4 w-4 text-red-600"
                      viewBox="0 0 20 20"
                      fill="currentColor"
                    >
                      <path
                        fillRule="evenodd"
                        d="M3 4a1 1 0 011-1h6a1 1 0 110 2H5v10h5a1 1 0 110 2H4a1 1 0 01-1-1V4z"
                        clipRule="evenodd"
                      />
                      <path d="M12.293 9.293a1 1 0 011.414 0L16 11.586V11a1 1 0 112 0v4a1 1 0 01-1 1h-4a1 1 0 110-2h.586l-2.293-2.293a1 1 0 010-1.414z" />
                    </svg>
                  </button>

                  <button
                    onClick={() => setShowProfile(true)}
                    className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-500 to-sky-500 text-white flex items-center justify-center text-sm font-semibold shadow-sm hover:shadow-md"
                    title={user?.name || "Admin"}
                  >
                    {(user?.name || "A").charAt(0).toUpperCase()}
                  </button>
                </div>
              </div>
            </div>

            {/* info bar */}
            <div className="flex flex-wrap items-center gap-2 md:gap-3 text-[11px] md:text-xs text-slate-500 mt-2 border-t border-slate-100 pt-2">
              <span className="inline-flex items-center gap-1">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                {poll ? "Live polling enabled" : "Realtime paused"}
              </span>
              <span className="hidden sm:inline-block">•</span>
              <span className="inline-flex items-center gap-1">
                Last updated:{" "}
                <span className="font-medium text-slate-700">
                  {formattedLastUpdated}
                </span>
              </span>
              <span className="hidden sm:inline-block">•</span>
              <button
                type="button"
                onClick={handleManualRefresh}
                disabled={manualRefreshLoading}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-slate-200 bg-slate-50 hover:bg-slate-100 disabled:opacity-60"
              >
                <span>{manualRefreshLoading ? "Refreshing..." : "Refresh"}</span>
                {!manualRefreshLoading && <span>⟳</span>}
              </button>
            </div>
          </header>

          {/* PANELS */}
          <section className="space-y-4 md:space-y-6">
            {active === "Overview" && (
              <>
                <div className="bg-white/90 backdrop-blur-sm rounded-2xl border border-slate-200 shadow-sm p-4 md:p-5">
                  <AdminStatsCards
                    stats={stats}
                    loading={statsLoading}
                    error={statsError}
                    lastUpdatedAt={lastUpdatedAt}
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
                  <div className="bg-white/90 backdrop-blur-sm rounded-2xl border border-slate-200 shadow-sm p-4 md:p-5">
                    <AIAnalyticsPanel
                      poll={poll}
                      pollInterval={pollInterval}
                      query={query}
                    />
                  </div>
                  <div className="bg-white/90 backdrop-blur-sm rounded-2xl border border-slate-200 shadow-sm p-4 md:p-5">
                    <SystemLogsPanel
                      poll={poll}
                      pollInterval={pollInterval}
                      query={query}
                      limit={10}
                    />
                  </div>
                </div>
              </>
            )}

            {active === "Active Users" && (
              <div className="bg-white/90 backdrop-blur-sm rounded-2xl border border-slate-200 shadow-sm p-4 md:p-5">
                <ActiveUsersPanel
                  poll={poll}
                  pollInterval={pollInterval}
                  query={query}
                />
              </div>
            )}

            {active === "Users" && (
              <div className="bg-white/90 backdrop-blur-sm rounded-2xl border border-slate-200 shadow-sm p-4 md:p-5">
                <UserManagementPanel
                  poll={poll}
                  pollInterval={pollInterval}
                  query={query}
                  filterRole="student"
                  adminId={user?._id}
                />
              </div>
            )}

            {active === "Faculty" && (
              <div className="bg-white/90 backdrop-blur-sm rounded-2xl border border-slate-200 shadow-sm p-4 md:p-5">
                <UserManagementPanel
                  poll={poll}
                  pollInterval={pollInterval}
                  query={query}
                  filterRole="faculty"
                  adminId={user?._id}
                />
              </div>
            )}

            {active === "Events" && (
              <div className="bg-white/90 backdrop-blur-sm rounded-2xl border border-slate-200 shadow-sm p-4 md:p-5">
                <EventApprovalPanel
                  poll={poll}
                  pollInterval={pollInterval}
                  query={query}
                  adminId={user?._id}
                />
              </div>
            )}

            {active === "Exams" && (
              <div className="bg-white/90 backdrop-blur-sm rounded-2xl border border-slate-200 shadow-sm p-4 md:p-5">
                <ExamMonitoringPanel
                  poll={poll}
                  pollInterval={pollInterval}
                  query={query}
                  adminId={user?._id}
                />
              </div>
            )}

            {active === "Seating" && (
              <div className="bg-white/90 backdrop-blur-sm rounded-2xl border border-slate-200 shadow-sm p-4 md:p-5">
                <SeatingMonitoringPanel
                  poll={poll}
                  pollInterval={pollInterval}
                  query={query}
                  adminId={user?._id}
                />
              </div>
            )}

            {active === "Payments" && (
              <div className="bg-white/90 backdrop-blur-sm rounded-2xl border border-slate-200 shadow-sm p-4 md:p-5">
                <PaymentsPanel
                  poll={poll}
                  pollInterval={pollInterval}
                  query={query}
                  adminId={user?._id}
                />
              </div>
            )}

            {active === "Notes" && (
              <div className="bg-white/90 backdrop-blur-sm rounded-2xl border border-slate-200 shadow-sm p-4 md:p-5">
                <NotesModerationPanel
                  poll={poll}
                  pollInterval={pollInterval}
                  query={query}
                  adminId={user?._id}
                />
              </div>
            )}

            {active === "AI" && (
              <div className="bg-white/90 backdrop-blur-sm rounded-2xl border border-slate-200 shadow-sm p-4 md:p-5">
                <AIAnalyticsPanel
                  poll={poll}
                  pollInterval={pollInterval}
                  query={query}
                  adminId={user?._id}
                  showAdvanced
                />
              </div>
            )}

            {active === "Logs" && (
              <div className="bg-white/90 backdrop-blur-sm rounded-2xl border border-slate-200 shadow-sm p-4 md:p-5">
                <SystemLogsPanel
                  poll={poll}
                  pollInterval={pollInterval}
                  query={query}
                  adminId={user?._id}
                  showFilters
                />
              </div>
            )}

            {active === "Settings" && (
              <div className="bg-white/95 backdrop-blur-sm rounded-2xl border border-slate-200 shadow-sm p-4 md:p-6 space-y-6">
                <div>
                  <h3 className="text-base md:text-lg font-semibold text-slate-900">
                    System Settings
                  </h3>
                  <p className="text-xs md:text-sm text-slate-500 mt-1">
                    Control realtime behaviour, polling and admin experience.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
                  <div className="border border-slate-200 rounded-2xl p-4 bg-slate-50">
                    <h4 className="text-sm font-semibold text-slate-800 mb-2">
                      Realtime & Polling
                    </h4>
                    <div className="space-y-3 text-xs md:text-sm text-slate-600">
                      <label className="flex items-center justify-between gap-3">
                        <div>
                          <p className="font-medium text-slate-800">
                            Realtime Updates
                          </p>
                          <p className="text-[11px] text-slate-500">
                            Automatically refresh dashboard data in the
                            background.
                          </p>
                        </div>
                        <input
                          type="checkbox"
                          checked={poll}
                          onChange={handleRealtimeToggle}
                          className="accent-indigo-500 h-4 w-4"
                        />
                      </label>

                      <div className="mt-2">
                        <label className="text-[11px] font-medium text-slate-700">
                          Poll Interval (ms)
                        </label>
                        <div className="flex items-center gap-2 mt-1">
                          <input
                            ref={pollIntervalInputRef}
                            type="number"
                            min={3000}
                            max={60000}
                            step={1000}
                            value={pollInterval}
                            onChange={handlePollIntervalChange}
                            className="border border-slate-200 rounded-lg px-2 py-1 text-xs w-24 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                          />
                          <span className="text-[11px] text-slate-500">
                            3s – 60s
                          </span>
                        </div>
                        <input
                          type="range"
                          min={3000}
                          max={60000}
                          step={1000}
                          value={pollInterval}
                          onChange={handlePollIntervalChange}
                          className="w-full mt-2"
                        />
                        <p className="text-[11px] text-slate-500 mt-1">
                          Current:{" "}
                          <span className="font-semibold text-slate-800">
                            {(pollInterval / 1000).toFixed(1)} seconds
                          </span>
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="border border-slate-200 rounded-2xl p-4 bg-slate-50">
                    <h4 className="text-sm font-semibold text-slate-800 mb-2">
                      Admin Profile & Access
                    </h4>
                    <div className="text-xs md:text-sm text-slate-600 space-y-2">
                      <p>
                        <span className="font-medium text-slate-800">
                          Name:
                        </span>{" "}
                        {user?.name || "Admin User"}
                      </p>
                      <p>
                        <span className="font-medium text-slate-800">
                          Email:
                        </span>{" "}
                        {user?.email || "—"}
                      </p>
                      <p>
                        <span className="font-medium text-slate-800">
                          Role:
                        </span>{" "}
                        {user?.role || "admin"}
                      </p>
                      <button
                        type="button"
                        onClick={() => setShowProfile(true)}
                        className="mt-3 inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-indigo-200 bg-indigo-50 text-indigo-700 text-xs hover:bg-indigo-100"
                      >
                        Open Profile
                      </button>
                    </div>
                  </div>
                </div>

                <div className="border border-slate-200 rounded-2xl p-4 bg-slate-50 text-[11px] md:text-xs text-slate-500">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span>
                      Admin Console • Live mode:{" "}
                      <span className="font-semibold text-slate-800">
                        {poll ? "Enabled" : "Disabled"}
                      </span>
                    </span>
                    <span>
                      Last dashboard stats refresh:{" "}
                      <span className="font-semibold text-slate-800">
                        {formattedLastUpdated}
                      </span>
                    </span>
                  </div>
                </div>
              </div>
            )}
          </section>

          {showProfile && (
            <AdminProfileModal
              user={user}
              onClose={() => setShowProfile(false)}
            />
          )}
        </main>
      </div>
      
      {/* ChatBot */}
      <ChatBot />
    </div>
  );
}
