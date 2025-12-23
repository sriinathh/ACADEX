import React, { useEffect, useState } from "react";
import client from "../../api/client";
import { useToast } from "../../context/ToastContext";

// Countdown
function formatCountdown(time) {
  const diff = new Date(time).getTime() - Date.now();
  if (diff <= 0) return "Live now";
  const total = Math.floor(diff / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return `${h}h ${m}m ${s}s`;
}

export default function LiveClassCard() {
  const [meetings, setMeetings] = useState([]);
  const [topic, setTopic] = useState("");
  const [time, setTime] = useState("");
  const [editing, setEditing] = useState(null);
  const toast = useToast();

  // Fetch
  const fetchMeetings = async () => {
    try {
      const res = await client.get("/api/faculty/zoom/list");
      setMeetings(res.data || []);
    } catch (e) {
      console.error(e);
      toast.error("Failed to load meetings");
    }
  };

  useEffect(() => {
    fetchMeetings();
    const timer = setInterval(() => fetchMeetings(), 30_000);
    return () => clearInterval(timer);
  }, []);

  // Create
  const create = async () => {
    try {
      const res = await client.post("/api/faculty/zoom/create", {
        topic,
        time,
      });
      setMeetings((m) => [res.data, ...m]);
      setTopic("");
      setTime("");
      toast.success("Meeting created");
    } catch (e) {
      console.error(e);
      toast.error("Create failed");
    }
  };

  // Update
  const update = async () => {
    try {
      const res = await client.put(
        `/api/faculty/zoom/update/${editing._id || editing.id}`,
        editing
      );
      toast.success("Updated");
      setEditing(null);
      fetchMeetings();
    } catch (e) {
      console.error(e);
      toast.error("Update failed");
    }
  };

  // Delete
  const remove = async (id) => {
    if (!window.confirm("Delete meeting?")) return;
    try {
      await client.delete(`/api/faculty/zoom/delete/${id}`);
      toast.success("Deleted");
      fetchMeetings();
    } catch (e) {
      console.error(e);
      toast.error("Delete failed");
    }
  };

  return (
    <div className="space-y-4">

      {/* HEADER */}
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-semibold">Live Classes</h3>
        {!editing && (
          <button
            onClick={() =>
              setEditing({
                topic: "",
                time: "",
              })
            }
            className="px-3 py-1 text-xs bg-green-600 text-white rounded hover:bg-green-700"
          >
            + Create
          </button>
        )}
      </div>

      {/* CREATE/EDIT FORM */}
      {editing && (
        <div className="border rounded-lg p-3 bg-white shadow-sm space-y-2">
          <h4 className="font-medium text-sm">
            {editing._id ? "Edit Meeting" : "Create Meeting"}
          </h4>

          <input
            value={editing.topic}
            onChange={(e) =>
              setEditing({ ...editing, topic: e.target.value })
            }
            placeholder="Topic"
            className="w-full p-2 border rounded text-sm"
          />

          <input
            type="datetime-local"
            value={
              editing.time
                ? editing.time.slice(0, 16)
                : ""
            }
            onChange={(e) =>
              setEditing({ ...editing, time: e.target.value })
            }
            className="w-full p-2 border rounded text-sm"
          />

          <div className="flex gap-2 justify-end pt-1">
            <button
              onClick={() => setEditing(null)}
              className="px-3 py-1 text-sm border rounded hover:bg-gray-50"
            >
              Cancel
            </button>

            <button
              onClick={editing._id ? update : create}
              className="px-3 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700"
            >
              Save
            </button>
          </div>
        </div>
      )}

      {/* MEETINGS LIST */}
      <div className="space-y-2">
        {meetings.map((m) => {
          const countdown = formatCountdown(m.time);
          return (
            <div
              key={m._id || m.id}
              className="p-3 border rounded-lg bg-white flex justify-between items-center hover:shadow-sm transition"
            >
              <div>
                <div className="font-medium text-sm">{m.topic}</div>
                <div className="text-xs text-gray-500">
                  {new Date(m.time).toLocaleString()}
                </div>
                <span
                  className={`mt-1 inline-block px-2 py-0.5 text-[10px] rounded-full
                  ${
                    countdown === "Live now"
                      ? "bg-green-100 text-green-700"
                      : "bg-blue-100 text-blue-700"
                  }`}
                >
                  {countdown}
                </span>
              </div>

              <div className="flex items-center gap-2 text-xs">
                <a
                  className="px-2 py-1 rounded bg-blue-600 text-white hover:bg-blue-700"
                  href={m.joinLink || "#"}
                  target="_blank"
                  rel="noreferrer"
                >
                  Join
                </a>

                <button
                  onClick={() => setEditing(m)}
                  className="px-2 py-1 rounded border hover:bg-gray-50"
                >
                  Edit
                </button>

                <button
                  onClick={() => remove(m._id || m.id)}
                  className="px-2 py-1 rounded border hover:bg-gray-50 text-red-600"
                >
                  Delete
                </button>
              </div>
            </div>
          );
        })}

        {!meetings.length && (
          <div className="text-xs text-gray-500">No live classes found.</div>
        )}
      </div>
    </div>
  );
}
