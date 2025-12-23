import React, { useEffect, useMemo, useState } from "react";
import client from "../../api/client";

function Bar({ label, value, max }) {
  const height = max === 0 ? 0 : Math.round((value / max) * 100);
  return (
    <div className="flex flex-col items-center justify-end gap-1">
      <div className="relative h-24 w-6 bg-gray-100 rounded-full overflow-hidden flex items-end">
        <div
          className="w-full bg-blue-500 rounded-full transition-all"
          style={{ height: `${height}%` }}
        />
      </div>
      <span className="text-[10px] text-gray-500">{label}</span>
      <span className="text-[10px] font-medium">{value}%</span>
    </div>
  );
}

export default function AttendanceAnalytics({ compact = false }) {
  const [mode, setMode] = useState("week"); // week | month
  const [courseId, setCourseId] = useState("");
  const [series, setSeries] = useState([]);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);

  // Fetch courses for dropdown
  const fetchCourses = async () => {
    try {
      const res = await client.get("/api/faculty/courses");
      setCourses(res.data || []);
    } catch (err) {
      console.error("load courses", err);
    }
  };

  // Fetch analytics from API
  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await client.get(
        `/api/attendance/summary?course=${courseId}&mode=${mode}`
      );
      setSeries(res.data || []);
    } catch (err) {
      console.error("analytics error", err);
      setSeries([]);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchCourses();
  }, []);

  useEffect(() => {
    if (courseId) fetchData();
  }, [courseId, mode]);

  const maxVal = useMemo(
    () => series.reduce((m, d) => (d.present > m ? d.present : m), 0),
    [series]
  );

  const avg = useMemo(() => {
    if (!series.length) return 0;
    return Math.round(
      series.reduce((sum, d) => sum + d.present, 0) / series.length
    );
  }, [series]);

  if (compact) {
    return (
      <div>
        <h3 className="font-semibold mb-2 text-sm">Attendance Analytics</h3>

        {!courseId && (
          <p className="text-xs text-gray-500">Select a course to view data</p>
        )}

        {/* Course filter */}
        <select
          className="text-xs border p-1 rounded mb-2"
          value={courseId}
          onChange={(e) => setCourseId(e.target.value)}
        >
          <option value="">Select Course</option>
          {courses.map((c) => (
            <option key={c._id} value={c._id}>
              {c.courseName}
            </option>
          ))}
        </select>

        {loading && <div className="text-xs text-gray-500">Loading...</div>}

        {!loading && series.length > 0 && (
          <>
            <p className="text-xs text-gray-500 mb-2">
              Average: <span className="font-semibold">{avg}%</span> this{" "}
              {mode === "week" ? "week" : "month"}.
            </p>

            <div className="flex items-end gap-3">
              {series.map((d) => (
                <Bar key={d.label || d.day} label={d.day} value={d.present} max={maxVal} />
              ))}
            </div>

            <div className="flex gap-2 mt-2">
              <button
                onClick={() => setMode("week")}
                className={`px-2 py-1 text-[11px] rounded ${
                  mode === "week"
                    ? "bg-blue-600 text-white"
                    : "bg-gray-100 text-gray-600"
                }`}
              >
                Week
              </button>
              <button
                onClick={() => setMode("month")}
                className={`px-2 py-1 text-[11px] rounded ${
                  mode === "month"
                    ? "bg-blue-600 text-white"
                    : "bg-gray-100 text-gray-600"
                }`}
              >
                Month
              </button>
            </div>
          </>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Attendance Analytics</h2>

        {/* REFRESH */}
        <button
          onClick={fetchData}
          className="text-xs px-2 py-1 border rounded hover:bg-gray-100"
        >
          Refresh
        </button>
      </div>

      {/* Filters */}
      <div className="flex justify-between gap-3">
        <select
          className="border px-2 py-1 rounded text-sm"
          value={courseId}
          onChange={(e) => setCourseId(e.target.value)}
        >
          <option value="">Select Course</option>
          {courses.map((c) => (
            <option key={c._id} value={c._id}>
              {c.courseName}
            </option>
          ))}
        </select>

        <div className="flex gap-2">
          <button
            onClick={() => setMode("week")}
            className={`px-3 py-1 text-xs rounded-full ${
              mode === "week"
                ? "bg-blue-600 text-white"
                : "bg-gray-100 text-gray-600"
            }`}
          >
            Weekly
          </button>
          <button
            onClick={() => setMode("month")}
            className={`px-3 py-1 text-xs rounded-full ${
              mode === "month"
                ? "bg-blue-600 text-white"
                : "bg-gray-100 text-gray-600"
            }`}
          >
            Monthly
          </button>
        </div>
      </div>

      {/* Stats Summary */}
      {!loading && series.length > 0 && (
        <>
          <div className="grid grid-cols-3 gap-3 text-xs">
            <div className="p-3 rounded-lg bg-green-50 border border-green-100">
              <p className="text-gray-500">Average</p>
              <p className="text-2xl font-bold text-green-700">{avg}%</p>
            </div>

            <div className="p-3 rounded-lg bg-blue-50 border border-blue-100">
              <p className="text-gray-500">Best</p>
              <p className="font-semibold">
                {
                  series.reduce(
                    (best, d) => (d.present > best.present ? d : best),
                    series[0]
                  ).day
                }
              </p>
            </div>

            <div className="p-3 rounded-lg bg-red-50 border border-red-100">
              <p className="text-gray-500">Lowest</p>
              <p className="font-semibold">
                {
                  series.reduce(
                    (worst, d) => (d.present < worst.present ? d : worst),
                    series[0]
                  ).day
                }
              </p>
            </div>
          </div>

          {/* GRAPH */}
          <div className="border rounded-xl p-4 bg-white">
            <div className="flex items-end gap-4 justify-between">
              {series.map((d) => (
                <Bar key={d.day} label={d.day} value={d.present} max={maxVal} />
              ))}
            </div>
          </div>
        </>
      )}

      {loading && <div className="text-xs text-gray-500">Loading...</div>}

      {!loading && series.length === 0 && courseId && (
        <div className="text-xs text-gray-500">
          No attendance data for this course.
        </div>
      )}
    </div>
  );
}
