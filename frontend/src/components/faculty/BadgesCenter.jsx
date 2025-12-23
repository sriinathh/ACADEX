import React, { useState } from "react";

function BadgeCard({ badge }) {
  return (
    <div className="border rounded-xl p-3 bg-white shadow-sm text-xs flex items-center gap-3 hover:bg-gray-50">
      <div
        className="w-12 h-12 rounded-full flex items-center justify-center text-lg font-bold"
        style={{
          background: badge.color,
          color: "#fff",
        }}
      >
        {badge.title ? badge.title.charAt(0) : ''}
      </div>
      <div className="flex-1">
        <p className="font-medium">{badge.title}</p>
        <p className="text-[10px] text-gray-500">
          {badge.description}
        </p>
      </div>
      <button className="px-3 py-1 rounded bg-blue-600 text-white text-[10px] hover:bg-blue-700">
        Award
      </button>
    </div>
  );
}

export default function BadgesCenter() {
  const [badges] = useState([
    {
      id: 1,
      title: "Top Performer",
      description: "Awarded to students scoring above 90%",
      color: "#ffb300",
    },
    {
      id: 2,
      title: "Perfect Attendance",
      description: "Never missed a single class",
      color: "#3b82f6",
    },
    {
      id: 3,
      title: "Quiz Master",
      description: "Top scores in quizzes",
      color: "#10b981",
    },
    {
      id: 4,
      title: "Creative Thinker",
      description: "Unique contributions in class",
      color: "#8b5cf6",
    },
  ]);

  return (
    <div className="space-y-3">
      <h2 className="text-lg font-semibold">Certificates & Badges</h2>
      <p className="text-xs text-gray-500">
        Award badges to students based on achievements.
      </p>

      <div className="space-y-2">
        {badges.map((badge) => (
          <BadgeCard key={badge.id} badge={badge} />
        ))}
      </div>

      <p className="text-[10px] text-gray-500 pt-2">
        Backend API:
        <br />
        POST `/api/badges/award`
        <br />
        GET `/api/badges?studentId=`
      </p>
    </div>
  );
}
