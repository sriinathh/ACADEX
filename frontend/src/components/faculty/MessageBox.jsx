import React, { useState } from "react";

function MessageCard({ msg, onResolve }) {
  return (
    <div className="border rounded-lg p-3 bg-gray-50 hover:bg-gray-100 transition-all text-xs">
      <div className="flex justify-between items-center mb-1">
        <p className="font-semibold">
          {msg.name} •{" "}
          <span className="text-gray-500">{msg.roll || "Unknown"}</span>
        </p>
        <span
          className={`px-2 py-0.5 rounded-full text-[10px] ${
            msg.status === "open"
              ? "bg-yellow-100 text-yellow-700"
              : "bg-green-100 text-green-700"
          }`}
        >
          {msg.status === "open" ? "Pending" : "Resolved"}
        </span>
      </div>
      <p className="text-gray-800 mb-2">{msg.text}</p>
      {msg.course && (
        <p className="text-[11px] text-gray-500 mb-1">
          Course: {msg.course}
        </p>
      )}
      <div className="flex justify-between items-center">
        <span className="text-[10px] text-gray-400">
          {msg.time || "Just now"}
        </span>
        {msg.status === "open" && (
          <button
            onClick={onResolve}
            className="px-2 py-1 rounded text-[10px] bg-blue-600 text-white hover:bg-blue-700"
          >
            Mark as resolved
          </button>
        )}
      </div>
    </div>
  );
}

export default function MessageBox({ compact = false }) {
  const [messages, setMessages] = useState([
    {
      id: 1,
      name: "Akhil",
      roll: "21CSE001",
      text: "Sir when will be the next assignment deadline?",
      course: "Operating Systems",
      status: "open",
      time: "Today • 9:20 AM",
    },
    {
      id: 2,
      name: "Diya",
      roll: "21CSE045",
      text: "Can you please upload Unit-3 notes for ML?",
      course: "Machine Learning",
      status: "open",
      time: "Today • 8:05 AM",
    },
    {
      id: 3,
      name: "Ravi",
      roll: "21CSE078",
      text: "Exam syllabus is not visible in the portal.",
      course: "DBMS",
      status: "resolved",
      time: "Yesterday • 4:30 PM",
    },
  ]);

  const [filter, setFilter] = useState("all"); // all | open | resolved
  const [reply, setReply] = useState("");
  const [selectedId, setSelectedId] = useState(null);

  const filtered = messages.filter((m) => {
    if (filter === "all") return true;
    return m.status === filter;
  });

  const selected = messages.find((m) => m.id === selectedId) || filtered[0];

  const handleResolve = (id) => {
    setMessages((prev) =>
      prev.map((m) =>
        m.id === id ? { ...m, status: "resolved" } : m
      )
    );
  };

  const handleSendReply = (e) => {
    e.preventDefault();
    if (!reply || !selected) return;
    // In real app: POST to /api/messages/reply
    setReply("");
    alert(`Reply sent to ${selected.name}: ${reply}`);
  };

  if (compact) {
    return (
      <div>
        <h3 className="font-semibold mb-2 text-sm">Messages</h3>
        <div className="space-y-2 max-h-40 overflow-y-auto">
          {filtered.slice(0, 3).map((m) => (
            <div
              key={m.id}
              className="border rounded-lg p-2 bg-gray-50 text-[11px]"
            >
              <p className="font-semibold">
                {m.name}{" "}
                <span className="text-gray-500 font-normal">
                  ({m.course})
                </span>
              </p>
              <p className="line-clamp-2">{m.text}</p>
            </div>
          ))}
          {filtered.length === 0 && (
            <p className="text-[11px] text-gray-400">
              No messages right now.
            </p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold">Messages from Students</h2>
          <p className="text-xs text-gray-500">
            Doubts, issues and requests raised through the student portal.
          </p>
        </div>
        <div className="flex gap-2 text-xs">
          <button
            onClick={() => setFilter("all")}
            className={`px-3 py-1 rounded-full ${
              filter === "all"
                ? "bg-blue-600 text-white"
                : "bg-gray-100 text-gray-600"
            }`}
          >
            All
          </button>
          <button
            onClick={() => setFilter("open")}
            className={`px-3 py-1 rounded-full ${
              filter === "open"
                ? "bg-blue-600 text-white"
                : "bg-gray-100 text-gray-600"
            }`}
          >
            Open
          </button>
          <button
            onClick={() => setFilter("resolved")}
            className={`px-3 py-1 rounded-full ${
              filter === "resolved"
                ? "bg-blue-600 text-white"
                : "bg-gray-100 text-gray-600"
            }`}
          >
            Resolved
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* List */}
        <div className="lg:col-span-1 space-y-2 max-h-72 overflow-y-auto pr-1">
          {filtered.map((m) => (
            <div
              key={m.id}
              onClick={() => setSelectedId(m.id)}
              className={`w-full text-left cursor-pointer ${
                selected?.id === m.id ? "scale-[1.01]" : ""
              }`}
            >
              <MessageCard
                msg={m}
                onResolve={(e) => {
                  e.stopPropagation();
                  handleResolve(m.id);
                }}
              />
            </div>
          ))}
          {filtered.length === 0 && (
            <p className="text-xs text-gray-400">
              No messages for this filter.
            </p>
          )}
        </div>

        {/* Details + reply */}
        <div className="lg:col-span-2 border rounded-xl p-4 bg-white shadow-sm text-xs flex flex-col gap-3">
          {selected ? (
            <>
              <div className="flex justify-between items-center">
                <div>
                  <p className="text-sm font-semibold">{selected.name}</p>
                  <p className="text-[11px] text-gray-500">
                    {selected.roll} • {selected.course}
                  </p>
                </div>
                <span
                  className={`px-3 py-1 rounded-full text-[11px] ${
                    selected.status === "open"
                      ? "bg-yellow-100 text-yellow-700"
                      : "bg-green-100 text-green-700"
                  }`}
                >
                  {selected.status === "open" ? "Pending reply" : "Resolved"}
                </span>
              </div>

              <div className="p-3 bg-gray-50 rounded-lg border">
                <p className="font-medium mb-1">Student's message</p>
                <p className="text-[13px]">{selected.text}</p>
              </div>

              <form onSubmit={handleSendReply} className="space-y-2">
                <label className="text-[11px] font-medium">
                  Your reply to {selected.name}
                </label>
                <textarea
                  value={reply}
                  onChange={(e) => setReply(e.target.value)}
                  rows={3}
                  className="w-full border rounded-md px-2 py-1 text-xs"
                  placeholder="Type your reply here..."
                />
                <div className="flex gap-2 justify-end">
                  <button
                    type="button"
                    onClick={() => handleResolve(selected.id)}
                    className="px-3 py-1 rounded border text-[11px] hover:bg-gray-50"
                  >
                    Mark resolved
                  </button>
                  <button
                    type="submit"
                    className="px-3 py-1 rounded bg-blue-600 text-white text-[11px] hover:bg-blue-700"
                  >
                    Send Reply
                  </button>
                </div>
              </form>
            </>
          ) : (
            <p className="text-xs text-gray-400">
              Select a message to view and reply.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
