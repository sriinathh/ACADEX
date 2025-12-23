import React from "react";

export default function EventAnalyticsCard({ stats }) {
  if (!stats) {
    return (
      <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-5">
        <div className="animate-pulse space-y-3">
          <div className="h-6 bg-gray-100 rounded w-3/4" />
          <div className="h-4 bg-gray-100 rounded w-1/2" />
          <div className="h-24 bg-gray-100 rounded" />
        </div>
      </div>
    );
  }

  const approvalRate = stats.totalEvents
    ? Math.round((stats.approvedEvents / stats.totalEvents) * 100)
    : 0;

  const rejectedRate = stats.totalEvents
    ? Math.round((stats.rejectedEvents / stats.totalEvents) * 100)
    : 0;

  const barColor = (value) => {
    if (value >= 70) return "bg-emerald-500";
    if (value >= 40) return "bg-amber-500";
    return "bg-red-500";
  };

  return (
    <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-5">
      <h4 className="text-md font-semibold text-gray-800 flex items-center gap-2">
        Event Analytics
      </h4>

      {/* ===== METRICS ===== */}
      <div className="mt-4 grid grid-cols-2 gap-4">
        <StatCard label="Total Events" value={stats.totalEvents} />
        <StatCard label="Approved Events" value={stats.approvedEvents} />
        <StatCard label="Upcoming" value={stats.upcomingEvents} />
        <StatCard label="Past Events" value={stats.pastEvents} />
        <StatCard label="Total Registrations" value={stats.totalRegistrations} />
        <StatCard label="Rejected" value={stats.rejectedEvents} />
      </div>

      {/* ===== APPROVAL RATE BAR ===== */}
      <div className="mt-6">
        <div className="flex justify-between text-sm text-gray-500 mb-1">
          <span>Approval Rate</span>
          <span className="font-medium text-gray-800">{approvalRate}%</span>
        </div>

        <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
          <div
            className={`h-full ${barColor(approvalRate)} transition-all`}
            style={{ width: `${approvalRate}%` }}
          ></div>
        </div>

        <p className="text-[11px] text-gray-400 mt-1">
          Rejected: {rejectedRate}%
        </p>
      </div>

      {/* ===== LAST 30 DAYS ===== */}
      {stats.last30 && (
        <div className="mt-6">
          <h5 className="text-sm font-semibold text-gray-700">
            Last 30 days
          </h5>
          <div className="mt-2 grid grid-cols-3 gap-3 text-center">
            <MiniStat label="Created" value={stats.last30.created} />
            <MiniStat label="Approved" value={stats.last30.approved} />
            <MiniStat label="Registrations" value={stats.last30.registrations} />
          </div>
        </div>
      )}

      {/* ===== CATEGORY DISTRIBUTION ===== */}
      {stats.categoryDistribution && (
        <div className="mt-6">
          <div className="text-sm text-gray-500 mb-2">
            Category distribution
          </div>
          <div className="space-y-2">
            {Object.entries(stats.categoryDistribution).map(([cat, val]) => {
              const pct = Math.round(
                (val / stats.totalEvents) * 100 || 0
              );
              return (
                <div key={cat}>
                  <div className="flex justify-between text-xs text-gray-500 mb-1">
                    <span>{cat}</span>
                    <span>{val} ({pct}%)</span>
                  </div>
                  <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full ${barColor(pct)} transition-all`}
                      style={{ width: `${pct}%` }}
                    ></div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

/* =================== SMALL UTILITY CARDS =================== */

const StatCard = ({ label, value }) => (
  <div className="p-4 bg-gray-50 rounded-lg">
    <div className="text-xs text-gray-500">{label}</div>
    <div className="text-xl font-bold text-gray-900">
      {value ?? 0}
    </div>
  </div>
);

const MiniStat = ({ label, value }) => (
  <div className="bg-gray-50 rounded-lg p-3">
    <div className="text-xs text-gray-500">{label}</div>
    <div className="font-semibold text-gray-800 text-lg">{value ?? 0}</div>
  </div>
);
