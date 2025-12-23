import React, { useEffect, useState } from "react";
import { facultyAPI } from "../../api/facultyApi";

export default function CourseList({
  onSelect = () => {},
  courses: propCourses = null,
}) {
  const [courses, setCourses] = useState(propCourses || []);
  const [loading, setLoading] = useState(true);

  // SEARCH + PAGINATION
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const limit = 6;

  const fetchCourses = async () => {
    // If dashboard passed courses prop, don't fetch
    if (propCourses && Array.isArray(propCourses)) {
      setCourses(propCourses);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await facultyAPI.getCourses({
        search,
        page,
        limit,
      });
      setCourses(res?.data || []);
    } catch (err) {
      console.error("Fetch courses error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCourses();
  }, [search, page]);

  return (
    <div className="space-y-5">

      {/* SEARCH BAR */}
      <input
        type="text"
        placeholder="Search course by name or code..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="w-full border rounded-lg px-3 py-2 text-sm focus:ring"
      />

      {/* REFRESH BUTTON */}
      <button
        className="px-3 py-2 bg-gray-100 rounded text-xs hover:bg-gray-200"
        onClick={fetchCourses}
      >
        Refresh
      </button>

      {/* LOADING SKELETON */}
      {loading && (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-16 bg-gray-100 rounded animate-pulse" />
          ))}
        </div>
      )}

      {/* NO COURSES */}
      {!loading && courses.length === 0 && (
        <div className="p-3 bg-gray-50 border text-sm rounded text-gray-500">
          ❌ No courses found.
        </div>
      )}

      {/* COURSE LIST */}
      {!loading && courses.length > 0 && (
        <div className="space-y-4">
          {courses.map((c) => (
            <div
              key={c._id}
              className="p-4 bg-white border rounded-xl shadow-sm hover:shadow-lg cursor-pointer transition-all"
              onClick={() => onSelect(c)}
            >
              {/* COURSE HEADER */}
              <div className="flex justify-between items-center">
                <div>
                  <p className="font-semibold text-sm">
                    {c.courseName}{" "}
                    <span className="text-gray-500">
                      ({c.courseCode})
                    </span>
                  </p>
                  <p className="text-[11px] text-gray-500">
                    {c.department} • Sem {c.semester}
                  </p>
                </div>

                {/* COURSE STATUS BADGE */}
                <span
                  className={`text-[10px] px-2 py-1 rounded-full ${
                    c.status === "Active"
                      ? "bg-green-100 text-green-700"
                      : c.status === "Completed"
                      ? "bg-blue-100 text-blue-700"
                      : "bg-yellow-100 text-yellow-700"
                  }`}
                >
                  {c.status || "Active"}
                </span>
              </div>

              {/* COURSE INFO */}
              <div className="mt-2 text-xs text-gray-600 flex justify-between">
                <span>👨‍🎓 Students: {c.enrolledStudents?.length || 0}</span>
                <span>🕘 {c.classTime || "9:00 AM - 10:00 AM"}</span>
              </div>

              {/* LAST UPDATE */}
              <div className="text-[10px] text-gray-400 mt-1">
                Updated on:{" "}
                {c.updatedAt
                  ? new Date(c.updatedAt).toLocaleDateString()
                  : "No recent updates"}
              </div>

              {/* TAGS */}
              {c.tags?.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-3">
                  {c.tags.map((tag, i) => (
                    <span
                      key={i}
                      className="text-[10px] bg-gray-100 border px-2 py-0.5 rounded"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              )}

              {/* 🎥 VIDEO LINK */}
              {c.videoLink ? (
                <a
                  href={c.videoLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block mt-3 text-xs text-blue-600 hover:underline"
                  onClick={(e) => e.stopPropagation()}
                >
                  🎥 Watch Lecture Video →
                </a>
              ) : (
                <div className="mt-3 text-[10px] text-gray-400">
                  No lecture video uploaded
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* PAGINATION */}
      {!loading && (
        <div className="flex justify-between items-center text-xs">
          <button
            disabled={page === 1}
            onClick={() => setPage((p) => p - 1)}
            className="px-3 py-1 border rounded disabled:opacity-50"
          >
            Prev
          </button>

          <span>Page {page}</span>

          <button
            onClick={() => setPage((p) => p + 1)}
            className="px-3 py-1 border rounded"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
