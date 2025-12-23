import React, { useState, useEffect } from "react";
import facultyAPI from "../../api/facultyApi";

export default function AssignmentForm({ courses: propCourses, onCreated }) {
  const [courses, setCourses] = useState([]);
  const [title, setTitle] = useState("");
  const [courseId, setCourseId] = useState("");
  const [description, setDescription] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [dueTime, setDueTime] = useState("");
  const [totalMarks, setTotalMarks] = useState(10);
  const [attachment, setAttachment] = useState(null);
  const [loading, setLoading] = useState(false);

  // Use prop courses if provided, otherwise fetch
  useEffect(() => {
    if (propCourses && propCourses.length > 0) {
      setCourses(propCourses);
    } else {
      fetchCourses();
    }
  }, [propCourses]);

  // Fetch courses for dropdown
  const fetchCourses = async () => {
    try {
      const res = await facultyAPI.getCourses();
      setCourses(res?.data || []);
    } catch (err) {
      console.error("fetchCourses", err);
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!title || !courseId || !dueDate)
      return alert("Title, course and due date required.");

    const formData = new FormData();
    formData.append("title", title);
    formData.append("courseId", courseId);
    formData.append("description", description);
    formData.append("dueDate", `${dueDate}T${dueTime || "23:59"}`);
    formData.append("totalMarks", totalMarks);
    if (attachment) formData.append("file", attachment);

    setLoading(true);

    try {
      await facultyAPI.createAssignment(formData);
      setTitle("");
      setCourseId("");
      setDescription("");
      setDueDate("");
      setDueTime("");
      setAttachment(null);

      alert("Assignment created successfully!");
      onCreated && onCreated();
    } catch (err) {
      console.error("createAssignment", err);
      alert("Failed to create assignment: " + (err.response?.data?.error || err.message));
    }

    setLoading(false);
  };

  return (
    <form onSubmit={submit} className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
      <h3 className="text-lg font-semibold text-gray-800 mb-4">Create New Assignment</h3>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* TITLE */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Assignment Title *</label>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Enter assignment title"
            className="border border-gray-300 px-4 py-2 rounded-lg w-full text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            required
          />
        </div>

        {/* COURSE DROPDOWN */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Select Course *</label>
          <select
            value={courseId}
            onChange={(e) => setCourseId(e.target.value)}
            className="border border-gray-300 px-4 py-2 rounded-lg w-full text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            required
          >
            <option value="">Select a course</option>
            {courses.map((c) => (
              <option key={c._id} value={c._id}>
                {c.title || c.courseName} ({c.code || c.courseCode})
              </option>
            ))}
          </select>
        </div>

        {/* DATE */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Due Date *</label>
          <input
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            className="border border-gray-300 px-4 py-2 rounded-lg w-full text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            required
          />
        </div>

        {/* TIME */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Due Time</label>
          <input
            type="time"
            value={dueTime}
            onChange={(e) => setDueTime(e.target.value)}
            className="border border-gray-300 px-4 py-2 rounded-lg w-full text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />
        </div>

        {/* MARKS */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Total Marks</label>
          <input
            type="number"
            value={totalMarks}
            onChange={(e) => setTotalMarks(e.target.value)}
            min="1"
            className="border border-gray-300 px-4 py-2 rounded-lg w-full text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />
        </div>

        {/* FILE UPLOAD */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Attachment (Optional)</label>
          <input
            type="file"
            accept=".pdf,.doc,.docx,.jpg,.png"
            onChange={(e) => setAttachment(e.target.files[0])}
            className="text-sm w-full"
          />
        </div>
      </div>

      {/* DESCRIPTION - Full width */}
      <div className="mt-4">
        <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Add assignment instructions and details..."
          className="border border-gray-300 px-4 py-2 rounded-lg w-full h-24 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
        />
      </div>

      {/* SUBMIT BUTTON */}
      <div className="flex justify-end mt-6">
        <button
          type="submit"
          className="px-6 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition disabled:opacity-50"
          disabled={loading}
        >
          {loading ? "Creating..." : "Create Assignment"}
        </button>
      </div>
    </form>
  );
}
