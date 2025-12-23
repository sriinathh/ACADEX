import React, { useState } from "react";

function ApprovalCard({ item, onApprove, onReject }) {
  return (
    <div className="border rounded-lg p-3 bg-gray-50 hover:bg-gray-100 transition-all text-xs">
      <div className="flex justify-between mb-1">
        <p className="font-semibold">{item.title}</p>
        <span
          className={`px-2 py-0.5 rounded-full text-[10px] ${
            item.status === "pending"
              ? "bg-yellow-100 text-yellow-700"
              : item.status === "approved"
              ? "bg-green-100 text-green-700"
              : "bg-red-100 text-red-700"
          }`}
        >
          {item.status}
        </span>
      </div>
      <p className="text-gray-700">{item.description}</p>
      <p className="text-[11px] text-gray-500 mt-1">
        Requested by: {item.by}
      </p>

      {item.status === "pending" && (
        <div className="flex gap-2 mt-3">
          <button
            onClick={() => onApprove(item.id)}
            className="px-3 py-1 rounded bg-blue-600 text-white hover:bg-blue-700 text-[10px]"
          >
            Approve
          </button>
          <button
            onClick={() => onReject(item.id)}
            className="px-3 py-1 rounded border hover:bg-gray-50 text-[10px]"
          >
            Reject
          </button>
        </div>
      )}
    </div>
  );
}

export default function ApprovalsPanel() {
  const [items, setItems] = useState([
    {
      id: 1,
      title: "Event Proposal",
      by: "Robotics Club",
      description: "Requesting approval for ‘Robo-Fest 2025’.",
      status: "pending",
    },
    {
      id: 2,
      title: "Classroom Booking",
      by: "MLR Coding Club",
      description: "Need CSE Seminar Hall on March 10.",
      status: "approved",
    },
    {
      id: 3,
      title: "Budget Approval",
      by: "ECE Association",
      description: "₹ 25,000 budget required for Tech Expo.",
      status: "pending",
    },
  ]);

  const handleApprove = (id) => {
    setItems((prev) =>
      prev.map((i) =>
        i.id === id ? { ...i, status: "approved" } : i
      )
    );
  };

  const handleReject = (id) => {
    setItems((prev) =>
      prev.map((i) =>
        i.id === id ? { ...i, status: "rejected" } : i
      )
    );
  };

  return (
    <div className="space-y-3">
      <h2 className="text-lg font-semibold">Approvals Panel</h2>
      <p className="text-xs text-gray-500">
        Review and approve pending requests.
      </p>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        {items.map((item) => (
          <ApprovalCard
            key={item.id}
            item={item}
            onApprove={handleApprove}
            onReject={handleReject}
          />
        ))}
      </div>
    </div>
  );
}
