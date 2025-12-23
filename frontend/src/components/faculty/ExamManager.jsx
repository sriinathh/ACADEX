import React, { useEffect, useMemo, useState } from "react";
import { facultyAPI } from "../../api/facultyApi";
import { useToast } from '../../context/ToastContext';

// Utility
function timeLeft(date, time) {
  const dt = new Date(date + " " + time);
  const diff = dt.getTime() - Date.now();
  if (diff <= 0) return "LIVE NOW";
  const h = Math.floor(diff / 3600000);
  const m = Math.floor((diff % 3600000) / 60000);
  return `${h}h ${m}m`;
}

function statusFromDate(date) {
  const today = new Date().toISOString().slice(0, 10);
  if (date === today) return "Today";
  if (new Date(date) < new Date()) return "Completed";
  return "Upcoming";
}

function ExamRow({ exam, onSelect }) {
  return (
    <tr
      className="text-xs hover:bg-blue-50 cursor-pointer"
      onClick={() => onSelect(exam)}
    >
      <td className="px-2 py-1 border-b font-medium">{exam.title}</td>
      <td className="px-2 py-1 border-b">{exam.course}</td>
      <td className="px-2 py-1 border-b">{exam.date}</td>
      <td className="px-2 py-1 border-b">{exam.time}</td>
      <td className="px-2 py-1 border-b text-center">{exam.totalMarks}</td>
      <td className="px-2 py-1 border-b text-center">
        <span
          className={`px-2 py-1 rounded-full text-[10px] font-medium
          ${
            exam.status === "Today"
              ? "bg-yellow-100 text-yellow-800"
              : exam.status === "Completed"
              ? "bg-green-100 text-green-700"
              : "bg-blue-100 text-blue-700"
          }`}
        >
          {exam.status}
        </span>
      </td>
    </tr>
  );
}

export default function ExamManager() {
  const [search, setSearch] = useState("");
    const [exams, setExams] = useState([]);
    const [loading, setLoading] = useState(false);

    const fetchExams = async () => {
      setLoading(true);
      try {
        const res = await facultyAPI.getExams();
        const items = res.data || [];
        setExams(items);

        // If no exams exist, seed a demo exam (dev convenience)
        if ((!items || items.length === 0) && process.env.NODE_ENV !== 'production') {
          try {
            const demo = {
              title: 'Sample Exam - Demo',
              course: 'Demo Course',
              date: new Date(Date.now() + 24*3600*1000).toISOString().slice(0,10),
              time: '10:00',
              room: 'Online',
              totalMarks: 20,
              duration: '1 hr',
              description: 'This is a seeded demo exam for first-time users.',
              section: 'Demo'
            };
            await facultyAPI.createExam(demo);
            const r2 = await facultyAPI.getExams();
            setExams(r2.data || []);
          } catch (seedErr) {
            console.error('seedExam failed', seedErr);
          }
        }
      } catch (err) {
        console.error('getExams', err);
      }
      setLoading(false);
    };

  // derive status + countdown
  const enriched = useMemo(
    () =>
      exams.map((e) => ({
        ...e,
        status: statusFromDate(e.date),
        countdown: timeLeft(e.date, e.time),
      })),
    [exams]
  );

  const filtered = enriched.filter((e) =>
    e.title.toLowerCase().includes(search.toLowerCase()) ||
    e.course.toLowerCase().includes(search.toLowerCase())
  );

  const [selected, setSelected] = useState(filtered[0] || null);

  const [form, setForm] = useState({
    title: "",
    course: "",
    date: "",
    time: "",
    room: "",
    totalMarks: "",
    duration: "",
    description: "",
    section: "",
  });

  const change = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
  };

    useEffect(() => { fetchExams(); }, []);

    const toast = useToast();

    const create = async (e) => {
      e.preventDefault();
      try {
        const res = await facultyAPI.createExam(form);
        // refresh
        await fetchExams();
        setSelected(res.data);
        setForm({ title: "", course: "", date: "", time: "", room: "", totalMarks: "", duration: "", description: "", section: "" });
        toast?.success && toast.success('Exam created');
      } catch (err) {
        console.error('createExam', err);
        alert('Create failed');
      }
    };

  const remove = async (id) => {
    if (!window.confirm("Delete exam?")) return;
    try {
      await facultyAPI.deleteExam(id);
      await fetchExams();
      setSelected(null);
      toast?.success && toast.success('Exam deleted');
    } catch (err) {
      console.error('deleteExam', err);
      alert('Delete failed');
    }
  };

  return (
    <div className="space-y-4 text-xs">
      {/* HEADER */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-lg font-semibold">Exam Manager</h2>
          <p className="text-gray-500 text-[11px]">
            Create, schedule, manage and monitor exams
          </p>
        </div>
        <input
          placeholder="Search exam or course"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="px-2 py-1 border rounded text-xs"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* LIST */}
        <div className="lg:col-span-1 border rounded-lg bg-white shadow-sm">
          <div className="flex justify-between items-center px-3 py-2 border-b">
            <h3 className="font-semibold text-sm">Scheduled Exams</h3>
            <span className="text-[10px] text-gray-500">
              {filtered.length} found
            </span>
          </div>

          <div className="max-h-64 overflow-y-auto">
            <table className="min-w-full border-collapse">
              <thead>
                <tr className="text-[10px] text-gray-500 border-b bg-gray-50">
                  <th className="px-2 py-1">Title</th>
                  <th className="px-2 py-1">Course</th>
                  <th className="px-2 py-1">Date</th>
                  <th className="px-2 py-1">Time</th>
                  <th className="px-2 py-1 text-center">Marks</th>
                  <th className="px-2 py-1 text-center">Status</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((exam) => (
                  <ExamRow key={exam._id || exam.id} exam={exam} onSelect={setSelected} />
                ))}
                {!filtered.length && (
                  <tr>
                    <td
                      colSpan={6}
                      className="text-center text-gray-400 py-3"
                    >
                      No exams match search.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* DETAILS */}
        <div className="lg:col-span-1 border rounded-lg bg-white shadow-sm p-4 space-y-2">
          <h3 className="font-semibold text-sm mb-1">Exam Details</h3>

          {selected ? (
            <>
              <p className="text-sm font-bold">{selected.title}</p>
              <p className="text-[11px] text-gray-500 mb-1">
                {selected.course} • {selected.section || "NA"}
              </p>

              <p>
                <span className="font-medium">Date:</span> {selected.date}
              </p>
              <p>
                <span className="font-medium">Time:</span> {selected.time}
              </p>
              <p>
                <span className="font-medium">Room:</span> {selected.room}
              </p>

              <p>
                <span className="font-medium">Total Marks:</span>{" "}
                {selected.totalMarks}
              </p>

              <p>
                <span className="font-medium">Duration:</span>{" "}
                {selected.duration}
              </p>

              <p className="mt-1 text-gray-600">
                <span className="font-medium">Description:</span>{" "}
                {selected.description || "No description"}
              </p>

              <p className="mt-1">
                <span className="font-medium">Status:</span>{" "}
                <span
                  className={`px-2 py-1 rounded-full text-[10px]
                  ${
                    selected.status === "Completed"
                      ? "bg-green-100 text-green-700"
                      : selected.status === "Today"
                      ? "bg-yellow-100 text-yellow-800"
                      : "bg-blue-100 text-blue-700"
                  }`}
                >
                  {selected.status} — {selected.countdown}
                </span>
              </p>

              <div className="pt-2 flex flex-wrap gap-2">
                <button
                  className="px-3 py-1 border rounded hover:bg-gray-50"
                >
                  Hall Tickets
                </button>
                <button
                  className="px-3 py-1 border rounded hover:bg-gray-50"
                >
                  Export Excel
                </button>
                <button
                  onClick={() => remove(selected.id)}
                  className="px-3 py-1 border rounded text-red-600 hover:bg-gray-50"
                >
                  Delete
                </button>
              </div>
            </>
          ) : (
            <p className="text-gray-400 text-[11px]">
              Select an exam to view details.
            </p>
          )}
        </div>

        {/* CREATE FORM */}
        <div className="lg:col-span-1 border rounded-lg bg-white shadow-sm p-4">
          <h3 className="font-semibold text-sm mb-1">Create Exam</h3>
          <form className="space-y-2" onSubmit={create}>
            <input
              name="title"
              value={form.title}
              onChange={change}
              placeholder="Title *"
              className="w-full px-2 py-1 border rounded"
            />
            <input
              name="course"
              value={form.course}
              onChange={change}
              placeholder="Course *"
              className="w-full px-2 py-1 border rounded"
            />
            <input
              name="section"
              value={form.section}
              onChange={change}
              placeholder="Section"
              className="w-full px-2 py-1 border rounded"
            />

            <div className="grid grid-cols-2 gap-2">
              <input
                type="date"
                name="date"
                value={form.date}
                onChange={change}
                className="w-full px-2 py-1 border rounded"
              />
              <input
                type="time"
                name="time"
                value={form.time}
                onChange={change}
                className="w-full px-2 py-1 border rounded"
              />
            </div>

            <input
              name="room"
              value={form.room}
              onChange={change}
              placeholder="Room / Mode"
              className="w-full px-2 py-1 border rounded"
            />

            <div className="grid grid-cols-2 gap-2">
              <input
                name="totalMarks"
                value={form.totalMarks}
                onChange={change}
                type="number"
                placeholder="Marks"
                className="w-full px-2 py-1 border rounded"
              />
              <input
                name="duration"
                value={form.duration}
                onChange={change}
                placeholder="Duration"
                className="w-full px-2 py-1 border rounded"
              />
            </div>

            <textarea
              name="description"
              value={form.description}
              onChange={change}
              placeholder="Description"
              rows={2}
              className="w-full px-2 py-1 border rounded"
            />

            <button
              type="submit"
              className="w-full px-3 py-1.5 rounded bg-blue-600 text-white text-[11px] hover:bg-blue-700"
            >
              Create Exam
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
