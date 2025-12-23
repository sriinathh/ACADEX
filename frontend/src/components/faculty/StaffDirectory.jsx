import React, { useState, useMemo } from "react";

function StaffCard({ staff }) {
  return (
    <div className="border rounded-xl p-3 bg-gray-50 hover:bg-gray-100 transition-all text-xs flex items-center gap-3">
      <div
        className="w-10 h-10 rounded-full bg-blue-600 text-white flex items-center justify-center font-semibold"
      >
        {staff.name.split(" ").map((n) => n[0]).join("")}
      </div>

      <div className="flex-1">
        <p className="font-medium">{staff.name}</p>
        <p className="text-[10px] text-gray-500">{staff.department}</p>
        <p className="text-[10px] text-gray-500">{staff.email}</p>
      </div>

      <button
        className="px-2 py-1 rounded bg-blue-500 text-white text-[10px] hover:bg-blue-600"
        onClick={() => window.open(`mailto:${staff.email}`)}
      >
        Email
      </button>
    </div>
  );
}

export default function StaffDirectory() {
  const [search, setSearch] = useState("");

  const [staffList] = useState([
    {
      name: "Dr. Suresh Kumar",
      department: "CSE",
      email: "suresh.kumar@mlrit.edu",
    },
    {
      name: "Dr. Priya Sharma",
      department: "ECE",
      email: "priya.sharma@mlrit.edu",
    },
    {
      name: "Dr. Anil Reddy",
      department: "CSE",
      email: "anil.reddy@mlrit.edu",
    },
    {
      name: "Dr. Meena Chandra",
      department: "IT",
      email: "meena.chandra@mlrit.edu",
    },
    {
      name: "Dr. Rajesh Varma",
      department: "MECH",
      email: "rajesh.varma@mlrit.edu",
    },
  ]);

  const filtered = useMemo(
    () =>
      staffList.filter(
        (s) =>
          s.name.toLowerCase().includes(search.toLowerCase()) ||
          s.department.toLowerCase().includes(search.toLowerCase())
      ),
    [search, staffList]
  );

  return (
    <div className="space-y-3">
      <h2 className="text-lg font-semibold">Staff Directory</h2>
      <p className="text-xs text-gray-500">
        Find and contact faculty members.
      </p>

      <input
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search staff name or department..."
        className="w-full border rounded px-2 py-1 text-xs"
      />

      <div className="space-y-2 max-h-80 overflow-y-auto">
        {filtered.map((staff, i) => (
          <StaffCard key={i} staff={staff} />
        ))}
        {filtered.length === 0 && (
          <p className="text-xs text-gray-400">No results found.</p>
        )}
      </div>
    </div>
  );
}
