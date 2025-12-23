import React, { useEffect, useState } from "react";
import client from "../../api/client";
import { useToast } from "../../context/ToastContext";

export default function AttendanceTable({ courses = [] }) {
  const toast = useToast();

  const [selectedCourse, setSelectedCourse] = useState(
    courses?.[0]?._id || ""
  );

  const [date, setDate] = useState(
    new Date().toISOString().slice(0, 10)
  );

  const [students, setStudents] = useState([]);
  const [attendance, setAttendance] = useState({});
  const [loading, setLoading] = useState(false);

  // Fetch students for course
  const fetchStudents = async () => {
    if (!selectedCourse) return;

    setLoading(true);
    try {
      const res = await client.get(
        `/api/faculty/attendance/students?course=${selectedCourse}`
      );
      const list = res.data || [];

      setStudents(list);

      // Initialize attendance to previous status or default false
      const map = {};
      list.forEach((s) => {
        map[s._id] = s.presentToday || false;
      });
      setAttendance(map);

    } catch (err) {
      console.error(err);
      toast.error("Failed loading students");
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchStudents();
  }, [selectedCourse]);

  const toggle = (studentId) => {
    setAttendance((prev) => ({
      ...prev,
      [studentId]: !prev[studentId],
    }));
  };

  const save = async () => {
    try {
      await client.post("/api/faculty/attendance/save", {
        courseId: selectedCourse,
        date,
        attendance,
      });

      toast.success("Attendance saved!");
    } catch (err) {
      console.error(err);
      toast.error("Save failed");
    }
  };

  // Stats
  const presentCount = Object.values(attendance).filter(Boolean).length;
  const total = students.length;

  return (
    <div className="space-y-4">

      {/* FILTER BAR */}
      <div className="flex gap-3 items-center">
        <select
          value={selectedCourse}
          onChange={(e) => setSelectedCourse(e.target.value)}
          className="border px-3 py-2 rounded text-sm"
        >
          {courses.map((c) => (
            <option key={c._id} value={c._id}>
              {c.courseName}
            </option>
          ))}
        </select>

        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="border px-3 py-2 rounded text-sm"
        />

        <button
          onClick={fetchStudents}
          className="px-3 py-2 text-sm bg-gray-100 border rounded hover:bg-gray-200"
        >
          Refresh
        </button>
      </div>

      {/* SUMMARY */}
      <div className="text-xs text-gray-600">
        <strong>{presentCount}</strong> present out of{" "}
        <strong>{total}</strong> students.
      </div>

      {/* STUDENT TABLE */}
      {loading ? (
        <div className="text-sm text-gray-500">Loading students…</div>
      ) : (
        <table className="w-full border text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="p-2 border text-left">Roll</th>
              <th className="p-2 border text-left">Name</th>
              <th className="p-2 border text-center">Status</th>
            </tr>
          </thead>

          <tbody>
            {students.map((s) => (
              <tr key={s._id} className="hover:bg-gray-50">
                <td className="p-2 border">{s.roll}</td>
                <td className="p-2 border">{s.name}</td>
                <td className="p-2 border text-center">
                  <button
                    onClick={() => toggle(s._id)}
                    className={`px-3 py-1 rounded text-xs
                      ${
                        attendance[s._id]
                          ? "bg-green-500 text-white"
                          : "bg-red-500 text-white"
                      }
                    `}
                  >
                    {attendance[s._id] ? "Present" : "Absent"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {/* ACTION BUTTON */}
      <div className="flex justify-end">
        <button
          onClick={save}
          className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
        >
          Save Attendance
        </button>
      </div>
    </div>
  );
}
