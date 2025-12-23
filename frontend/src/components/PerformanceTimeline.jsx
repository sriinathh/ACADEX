import React from 'react';

const PerformanceTimeline = () => {
  const grades = [
    { name: 'G1', score: 75, color: '#3b82f6' },
    { name: 'G2', score: 82, color: '#10b981' },
    { name: 'G3', score: 78, color: '#f59e0b' },
    { name: 'Predicted', score: 85, color: '#8b5cf6' },
  ];

  const maxScore = 100;

  return (
    <div className="bg-white p-6 rounded-xl shadow-sm border">
      <h3 className="text-lg font-bold text-gray-900 mb-4">Performance Timeline</h3>
      
      <div className="flex items-end justify-around h-64 border-b border-l border-gray-200 px-4">
        {grades.map((grade, index) => {
          const height = (grade.score / maxScore) * 100;
          return (
            <div key={index} className="flex flex-col items-center gap-2">
              <div className="relative flex items-end h-48">
                <div
                  className="w-16 rounded-t-lg transition-all duration-500 hover:opacity-80 cursor-pointer"
                  style={{
                    height: `${height}%`,
                    backgroundColor: grade.color,
                  }}
                >
                  <div className="absolute -top-8 left-0 right-0 text-center">
                    <span className="text-sm font-bold text-gray-900">{grade.score}</span>
                  </div>
                </div>
              </div>
              <p className="text-sm font-semibold text-gray-700">{grade.name}</p>
            </div>
          );
        })}
      </div>

      <div className="mt-4 flex justify-center gap-4 text-xs">
        {grades.map((grade, idx) => (
          <div key={idx} className="flex items-center gap-2">
            <div className="w-3 h-3 rounded" style={{ backgroundColor: grade.color }}></div>
            <span className="text-gray-600">{grade.name}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default PerformanceTimeline;
