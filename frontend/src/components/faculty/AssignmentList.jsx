import React, { useEffect, useState } from "react";
import client from "../../api/client";
import { FaEdit, FaTrash, FaEye, FaCheck } from "react-icons/fa";

export default function AssignmentList({ assignments: propAssignments, refresh }) {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);

  // Use prop assignments if provided
  useEffect(() => {
    if (propAssignments && propAssignments.length >= 0) {
      setList(propAssignments);
      setLoading(false);
    } else {
      fetchAssignments();
    }
  }, [propAssignments]);

  const fetchAssignments = async () => {
    try {
      const res = await client.get("/api/faculty/assignments");
      setList(res?.data || []);
    } catch (err) {
      console.error("fetch assignments", err);
    }
    setLoading(false);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this assignment?')) return;
    try {
      await client.delete(`/api/faculty/assignments/${id}`);
      if (refresh) refresh();
      else fetchAssignments();
    } catch (err) {
      console.error("delete assignment", err);
      alert("Failed to delete assignment");
    }
  };

  if (loading)
    return (
      <div className="space-y-2">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-10 rounded bg-gray-100 animate-pulse" />
        ))}
      </div>
    );

  if (!list.length)
    return (
      <div className="text-center py-8 bg-gray-50 rounded-lg border border-gray-200">
        <p className="text-gray-500">📋 No assignments created yet</p>
        <p className="text-sm text-gray-400 mt-1">Create your first assignment using the form above</p>
      </div>
    );

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold text-gray-800">Your Assignments ({list.length})</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {list.map((a) => (
          <div
            key={a._id}
            className="p-4 rounded-xl border shadow-sm bg-white hover:shadow-lg transition"
          >
            {/* HEADER */}
            <div className="flex items-start justify-between mb-3">
              <div>
                <h4 className="font-semibold text-gray-900">{a.title}</h4>
                <p className="text-xs text-gray-500 mt-1">
                  {a.course?.title || a.courseId?.title || a.course?.courseName || 'No course'}
                </p>
              </div>
              {/* STATUS BADGE */}
              <span
                className={`px-2 py-1 text-xs rounded-full font-medium
                  ${a.status === 'graded' ? 'bg-green-100 text-green-700' :
                    a.status === 'closed' ? 'bg-gray-100 text-gray-700' :
                    'bg-blue-100 text-blue-700'}`}
              >
                {a.status || 'Published'}
              </span>
            </div>

            {/* META INFO */}
            <div className="space-y-1 text-sm text-gray-600 mb-3">
              <div className="flex items-center gap-2">
                <span>📅 Due:</span>
                <span className={`font-medium ${a.dueDate && new Date(a.dueDate) < new Date() ? 'text-red-600' : ''}`}>
                  {a.dueDate || a.deadline
                    ? new Date(a.dueDate || a.deadline).toLocaleDateString('en-US', {
                        month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit'
                      })
                    : 'Not set'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span>📝 Max Marks:</span>
                <span className="font-medium">{a.maxMarks || 100}</span>
              </div>
              <div className="flex items-center gap-2">
                <span>📊 Submissions:</span>
                <span className="font-medium">{a.submissionCount || 0}</span>
              </div>
            </div>

            {/* DESCRIPTION */}
            {a.description && (
              <p className="text-xs text-gray-500 mb-3 line-clamp-2 bg-gray-50 p-2 rounded">
                {a.description}
              </p>
            )}

            {/* ACTION BUTTONS */}
            <div className="flex justify-end gap-2 pt-2 border-t">
              <button className="flex items-center gap-1 px-3 py-1.5 text-xs rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 transition">
                <FaEye /> View
              </button>
              <button className="flex items-center gap-1 px-3 py-1.5 text-xs rounded-lg bg-green-50 text-green-600 hover:bg-green-100 transition">
                <FaCheck /> Grade
              </button>
              <button 
                onClick={() => handleDelete(a._id)}
                className="flex items-center gap-1 px-3 py-1.5 text-xs rounded-lg bg-red-50 text-red-600 hover:bg-red-100 transition"
              >
                <FaTrash /> Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
