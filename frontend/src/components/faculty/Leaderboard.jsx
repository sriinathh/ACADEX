import React, { useState, useMemo } from "react";

function LeaderRow({ student, index }) {
  return (
    <div
      className={`flex justify-between items-center p-2 rounded-lg text-xs
      ${index === 0 ? "bg-yellow-100" : "bg-gray-50"}`}
    >
      <div className="flex items-center gap-2">
        <span
          className={`w-6 h-6 flex items-center justify-center rounded-full text-[10px] font-semibold
          ${index === 0 ? "bg-yellow-500 text-white" : "bg-blue-100 text-blue-700"}`}
        >
          {index + 1}
        </span>
        <div>
          <p className="font-medium">{student.name}</p>
          <p className="text-[10px] text-gray-500">{student.roll}</p>
        </div>
      </div>

      <div className="text-right">
        <p className="font-semibold text-blue-700">{student.points} XP</p>
        <p className="text-[10px] text-gray-500">{student.badges} Badges</p>
      </div>
    </div>
  );
}

export default function Leaderboard({ compact = false }) {
  const [students] = useState([
    { name: "Akhil", roll: "21CSE001", points: 480, badges: 8 },
    { name: "Diya", roll: "21CSE045", points: 450, badges: 9 },
    { name: "Ravi", roll: "21CSE078", points: 430, badges: 6 },
    { name: "Meera", roll: "21CSE089", points: 410, badges: 5 },
    { name: "Kiran", roll: "21CSE099", points: 390, badges: 4 },
  ]);

  const sorted = useMemo(
    () =>
      students.slice().sort((a, b) => b.points - a.points),
    [students]
  );

  if (compact) {
    return (
      <div>
        <h3 className="font-semibold mb-2 text-sm">Leaderboard</h3>
        <div className="space-y-1">
          {sorted.slice(0, 3).map((s, i) => (
            <LeaderRow key={s.roll} student={s} index={i} />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <h2 className="text-lg font-semibold">Student Leaderboard</h2>
      <p className="text-xs text-gray-500">
        XP system based on assignments, attendance, quizzes & activity.
      </p>

      <div className="space-y-2">
        {sorted.map((s, i) => (
          <LeaderRow key={s.roll} student={s} index={i} />
        ))}
      </div>

      <div className="pt-3 text-[10px] text-gray-500">
        Backend integration: `/api/leaderboard`
      </div>
    </div>
  );
}
