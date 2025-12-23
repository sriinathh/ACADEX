// src/components/admin/AdminStatsCards.jsx
import React, { useMemo } from "react";

/**
 * AdminStatsCards
 *
 * Props:
 *  - stats: {
 *      totalStudents,
 *      totalFaculty,
 *      pendingEvents,
 *      todayExams,
 *      todayPayments,
 *      pendingNotes,
 *      aiRequests24h,
 *      alertCount,
 *      activeUsers,
 *      activeSessions,
 *      departments,
 *      ...anything else
 *    }
 *  - loading: boolean
 *  - error: string
 *  - lastUpdatedAt: string | Date
 */

function SkeletonCard() {
  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 animate-pulse">
      <div className="h-3 w-20 bg-slate-200 rounded mb-3" />
      <div className="h-7 w-24 bg-slate-300 rounded mb-2" />
      <div className="h-3 w-32 bg-slate-200 rounded mb-2" />
      <div className="h-2 w-16 bg-slate-200 rounded" />
    </div>
  );
}

/**
 * Small pill for delta / trend
 */
function TrendPill({ value, label }) {
  if (value == null) return null;

  let color = "text-slate-600 bg-slate-100 border-slate-200";
  let symbol = "•";

  if (value > 0) {
    color = "text-emerald-700 bg-emerald-50 border-emerald-200";
    symbol = "▲";
  } else if (value < 0) {
    color = "text-rose-700 bg-rose-50 border-rose-200";
    symbol = "▼";
  }

  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 text-[10px] rounded-full border ${color}`}
      title={label}
    >
      <span className="text-[10px]">{symbol}</span>
      <span className="font-semibold">
        {value > 0 ? "+" : ""}
        {value}%
      </span>
    </span>
  );
}

/**
 * Single stat card
 */
function StatCard({
  icon,
  label,
  value,
  subLabel,
  delta,
  deltaLabel,
  accent,
  tooltip,
}) {
  const accentColor =
    accent === "indigo"
      ? "text-indigo-600"
      : accent === "emerald"
      ? "text-emerald-600"
      : accent === "sky"
      ? "text-sky-600"
      : accent === "amber"
      ? "text-amber-600"
      : accent === "rose"
      ? "text-rose-600"
      : accent === "violet"
      ? "text-violet-600"
      : "text-slate-700";

  return (
    <div
      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm hover:shadow-md transition"
      title={tooltip || ""}
    >
      <div className="flex items-start justify-between mb-3">
        <div className="flex flex-col">
          <span className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
            {label}
          </span>
          {subLabel && (
            <span className="text-[10px] text-slate-400 mt-0.5">
              {subLabel}
            </span>
          )}
        </div>
        <span className={`text-xl ${accentColor}`}>{icon}</span>
      </div>

      <div className="flex items-baseline gap-2 mb-2">
        <span className="text-2xl font-semibold text-slate-900">
          {value ?? 0}
        </span>
      </div>

      <div className="flex items-center justify-between mt-1">
        <TrendPill value={delta} label={deltaLabel} />
      </div>
    </div>
  );
}

/**
 * Complex card: system summary row
 */
function SummaryRow({ stats }) {
  const {
    activeUsers = 0,
    activeSessions = 0,
    departments = 0,
    totalCourses = 0,
  } = stats || {};

  return (
    <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 flex flex-wrap items-center gap-3 text-[11px] text-slate-600">
      <div className="flex items-center gap-2">
        <span className="h-2 w-2 rounded-full bg-emerald-500" />
        <span className="font-semibold text-slate-800">
          Live snapshot:
        </span>
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1">
        <span>
          <span className="font-semibold text-slate-800">
            {activeUsers}
          </span>{" "}
          active users
        </span>
        <span>
          <span className="font-semibold text-slate-800">
            {activeSessions}
          </span>{" "}
          sessions
        </span>
        <span>
          <span className="font-semibold text-slate-800">
            {departments}
          </span>{" "}
          departments
        </span>
        {totalCourses ? (
          <span>
            <span className="font-semibold text-slate-800">
              {totalCourses}
            </span>{" "}
            courses
          </span>
        ) : null}
      </div>
    </div>
  );
}

/**
 * Main component
 */
export default function AdminStatsCards({
  stats,
  loading,
  error,
  lastUpdatedAt,
}) {
  const formattedLastUpdated = useMemo(() => {
    if (!lastUpdatedAt) return "Never";
    try {
      const d = new Date(lastUpdatedAt);
      return d.toLocaleString();
    } catch {
      return "Unknown";
    }
  }, [lastUpdatedAt]);

  const safeStats = stats || {};

  const cardsConfig = useMemo(
    () => [
      {
        key: "totalStudents",
        label: "Total Students",
        subLabel: "Registered in system",
        icon: "👨‍🎓",
        value: safeStats.totalStudents ?? 0,
        delta: safeStats.totalStudentsDelta ?? null,
        deltaLabel: "Change vs last month",
        accent: "indigo",
        tooltip: "Total number of student accounts in the system",
      },
      {
        key: "totalFaculty",
        label: "Total Faculty",
        subLabel: "Active faculty accounts",
        icon: "👩‍🏫",
        value: safeStats.totalFaculty ?? 0,
        delta: safeStats.totalFacultyDelta ?? null,
        deltaLabel: "Change vs last month",
        accent: "emerald",
        tooltip: "Total number of faculty accounts",
      },
      {
        key: "pendingEvents",
        label: "Pending Events",
        subLabel: "Awaiting admin approval",
        icon: "📆",
        value: safeStats.pendingEvents ?? 0,
        delta: safeStats.pendingEventsDelta ?? null,
        deltaLabel: "Change vs last 7 days",
        accent: "amber",
        tooltip: "Events submitted by students/faculty for approval",
      },
      {
        key: "todayExams",
        label: "Exam Sessions Today",
        subLabel: "All departments",
        icon: "📝",
        value: safeStats.todayExams ?? 0,
        delta: safeStats.todayExamsDelta ?? null,
        deltaLabel: "Change vs same weekday",
        accent: "sky",
        tooltip: "Number of exam sessions scheduled for today",
      },
      {
        key: "todayPayments",
        label: "Payments Today",
        subLabel: "Exam fees collected",
        icon: "💳",
        value: safeStats.todayPayments
          ? `₹${safeStats.todayPayments}`
          : "₹0",
        delta: safeStats.todayPaymentsDelta ?? null,
        deltaLabel: "Revenue vs yesterday",
        accent: "emerald",
        tooltip: "Total payments processed today",
      },
      {
        key: "pendingNotes",
        label: "Notes Pending Review",
        subLabel: "Awaiting moderation",
        icon: "📚",
        value: safeStats.pendingNotes ?? 0,
        delta: safeStats.pendingNotesDelta ?? null,
        deltaLabel: "Change vs last 7 days",
        accent: "violet",
        tooltip:
          "Notes, PDFs or material uploaded and waiting for admin/faculty review",
      },
      {
        key: "aiRequests24h",
        label: "AI Requests (24h)",
        subLabel: "Student & faculty usage",
        icon: "🤖",
        value: safeStats.aiRequests24h ?? 0,
        delta: safeStats.aiRequests24hDelta ?? null,
        deltaLabel: "Change vs previous 24h",
        accent: "indigo",
        tooltip:
          "Number of AI chatbot / analytics requests in the last 24 hours",
      },
      {
        key: "alertCount",
        label: "System Alerts",
        subLabel: "Warnings & anomalies",
        icon: "⚠️",
        value: safeStats.alertCount ?? 0,
        delta: safeStats.alertCountDelta ?? null,
        deltaLabel: "Change vs last 24h",
        accent: "rose",
        tooltip:
          "Total system alerts covering logs, AI anomalies, and critical actions",
      },
    ],
    [safeStats]
  );

  if (error) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
        {error}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* header row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-col">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            System Snapshot
          </span>
          <span className="text-[11px] text-slate-400">
            Quick overview of students, faculty, events, exams, AI and alerts.
          </span>
        </div>
        <div className="flex flex-col items-end text-[11px] text-slate-500">
          <span>
            Last synced:{" "}
            <span className="font-semibold text-slate-800">
              {formattedLastUpdated}
            </span>
          </span>
          <span className="text-[10px]">
            {loading ? "Updating in background…" : "Idle"}
          </span>
        </div>
      </div>

      {/* grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {loading && !stats
          ? // skeleton state if loading and no stats yet
            Array.from({ length: 8 }).map((_, idx) => (
              <SkeletonCard key={idx} />
            ))
          : // normal cards
            cardsConfig.map((cfg) => (
              <StatCard key={cfg.key} {...cfg} />
            ))}
      </div>

      {/* bottom summary */}
      <SummaryRow stats={safeStats} />
    </div>
  );
}
