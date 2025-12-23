import React, { useEffect, useState } from "react";
import client from "../../api/client";
import { useToast } from "../../context/ToastContext";
import { FaPlus, FaTrash, FaEdit, FaShare, FaLink } from 'react-icons/fa';

export default function LiveClasses({ compact = false }) {
  const toast = useToast();

  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({
    subject: "",
    courseCode: "",
    section: "",
    platform: "Google Meet",
    meetLink: "",
    time: "",
    duration: "60",
  });

  // Fetch live classes
  const fetchClasses = async () => {
    setLoading(true);
    try {
      const res = await client.get("/api/faculty/live-classes");
      const mappedClasses = Array.isArray(res.data) ? res.data.map(lc => ({
        _id: lc._id,
        id: lc._id,
        subject: lc.subject || lc.title || '',
        courseCode: lc.courseCode || '',
        section: lc.section || '',
        platform: (lc.platform || 'google-meet').split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' '),
        meetLink: lc.meetLink || lc.meetingLink || '',
        time: lc.time || lc.startTime || '',
        duration: lc.duration || '60'
      })) : [];
      setClasses(mappedClasses);
    } catch (err) {
      console.error("Failed to load live classes:", err);
      toast.error("Failed to load live classes");
      setClasses([]);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchClasses();
  }, []);

  // Reset form
  const resetForm = () => {
    setFormData({
      subject: "",
      courseCode: "",
      section: "",
      platform: "Google Meet",
      meetLink: "",
      time: "",
      duration: "60",
    });
    setEditingId(null);
  };

  // Edit a class
  const startEdit = (liveClass) => {
    setFormData(liveClass);
    setEditingId(liveClass._id || liveClass.id);
  };

  // Handle input change
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  // Save class (create or update)
  const handleSave = async (e) => {
    e.preventDefault();
    
    if (!formData.subject?.trim() || !formData.time?.trim() || !formData.meetLink?.trim()) {
      toast.error("Subject, Time, and Meeting Link are required");
      return;
    }

    try {
      if (editingId) {
        // Update
        await client.put(`/api/faculty/live-classes/${editingId}`, formData);
        toast.success("Live class updated successfully");
      } else {
        // Create
        await client.post("/api/faculty/live-classes", formData);
        toast.success("Live class created successfully");
      }
      resetForm();
      fetchClasses();
    } catch (err) {
      console.error("Save error:", err);
      toast.error(err.response?.data?.message || "Failed to save live class");
    }
  };

  // Delete a class
  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this live class?")) return;

    try {
      await client.delete(`/api/faculty/live-classes/${id}`);
      toast.success("Live class deleted");
      fetchClasses();
    } catch (err) {
      console.error("Delete error:", err);
      toast.error("Failed to delete live class");
    }
  };

  // Share with students
  const handleShare = async (id) => {
    try {
      await client.post(`/api/faculty/live-classes/${id}/share`, {});
      await navigator.clipboard.writeText(formData.meetLink || '');
      toast.success("Link shared with students and copied to clipboard");
    } catch (err) {
      console.error("Share error:", err);
      toast.error("Failed to share link");
    }
  };


  // Compact view for dashboard
  if (compact) {
    return (
      <div className="bg-white rounded-lg border p-4">
        <h3 className="font-semibold text-sm mb-3">Upcoming Live Classes</h3>
        {classes.length === 0 ? (
          <p className="text-xs text-gray-500">No live classes scheduled</p>
        ) : (
          <div className="space-y-2">
            {classes.slice(0, 3).map(liveClass => (
              <div key={liveClass._id || liveClass.id} className="text-xs border rounded p-2 bg-gray-50">
                <div className="font-medium">{liveClass.subject}</div>
                <div className="text-gray-600">{liveClass.time} • {liveClass.section}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  // Full view
  return (
    <div className="bg-white rounded-lg border p-6">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-semibold">Live Classes Management</h2>
        {!editingId && (
          <button
            onClick={() => setFormData({ subject: "", courseCode: "", section: "", platform: "Google Meet", meetLink: "", time: "", duration: "60" })}
            className="flex items-center gap-2 bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700"
          >
            <FaPlus /> Add Live Class
          </button>
        )}
      </div>

      {loading && <p className="text-center py-4 text-gray-600">Loading live classes...</p>}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* List of Classes */}
        <div className="lg:col-span-1">
          <h3 className="font-semibold mb-3 text-sm">Classes List</h3>
          {classes.length === 0 ? (
            <p className="text-sm text-gray-500">No live classes yet</p>
          ) : (
            <div className="space-y-2">
              {classes.map(liveClass => (
                <div
                  key={liveClass._id || liveClass.id}
                  className="border rounded p-3 bg-gray-50 hover:bg-blue-50 cursor-pointer transition"
                  onClick={() => startEdit(liveClass)}
                >
                  <p className="font-medium text-sm">{liveClass.subject}</p>
                  <p className="text-xs text-gray-600">{liveClass.time}</p>
                  <div className="mt-2 flex gap-1">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDelete(liveClass._id || liveClass.id);
                      }}
                      className="text-red-600 hover:text-red-700 text-xs"
                    >
                      <FaTrash />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Form */}
        <div className="lg:col-span-2">
          <form onSubmit={handleSave} className="space-y-4">
            <h3 className="font-semibold text-sm">
              {editingId ? "Edit Live Class" : "Create New Live Class"}
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">Subject *</label>
                <input
                  type="text"
                  name="subject"
                  value={formData.subject}
                  onChange={handleChange}
                  placeholder="e.g., Physics 101"
                  className="w-full border rounded px-3 py-2 text-sm"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Course Code</label>
                <input
                  type="text"
                  name="courseCode"
                  value={formData.courseCode}
                  onChange={handleChange}
                  placeholder="e.g., PHY101"
                  className="w-full border rounded px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Section</label>
                <input
                  type="text"
                  name="section"
                  value={formData.section}
                  onChange={handleChange}
                  placeholder="e.g., A1"
                  className="w-full border rounded px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Time *</label>
                <input
                  type="time"
                  name="time"
                  value={formData.time}
                  onChange={handleChange}
                  className="w-full border rounded px-3 py-2 text-sm"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Duration (minutes)</label>
                <input
                  type="number"
                  name="duration"
                  value={formData.duration}
                  onChange={handleChange}
                  placeholder="60"
                  className="w-full border rounded px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Platform</label>
                <select
                  name="platform"
                  value={formData.platform}
                  onChange={handleChange}
                  className="w-full border rounded px-3 py-2 text-sm"
                >
                  <option>Google Meet</option>
                  <option>Zoom</option>
                  <option>Microsoft Teams</option>
                  <option>Cisco Webex</option>
                  <option>YouTube Live</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Meeting Link *</label>
              <input
                type="url"
                name="meetLink"
                value={formData.meetLink}
                onChange={handleChange}
                placeholder="https://meet.google.com/..."
                className="w-full border rounded px-3 py-2 text-sm"
                required
              />
            </div>

            <div className="flex gap-2">
              <button
                type="submit"
                className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
              >
                <FaLink /> {editingId ? "Update Class" : "Create Class"}
              </button>
              {editingId && (
                <>
                  <button
                    type="button"
                    onClick={() => handleShare(editingId)}
                    className="flex items-center gap-2 bg-purple-600 text-white px-4 py-2 rounded hover:bg-purple-700"
                  >
                    <FaShare /> Share with Students
                  </button>
                  <button
                    type="button"
                    onClick={resetForm}
                    className="flex items-center gap-2 border px-4 py-2 rounded hover:bg-gray-100"
                  >
                    Cancel
                  </button>
                </>
              )}
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
