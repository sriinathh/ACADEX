import React, { useState, useEffect } from 'react';

const StudyPlanCard = () => {
  const [plan, setPlan] = useState({
    dailyGoal: 'Complete 3 topics',
    tasks: [
      { id: 1, title: 'Review Algorithms', completed: true },
      { id: 2, title: 'Practice coding problems', completed: true },
      { id: 3, title: 'Read OS chapter 4', completed: false },
    ],
    streak: 5,
    xp: 1250,
    level: 8,
    progressToday: 66,
  });

  const totalTasks = plan.tasks.length;
  const completedTasks = plan.tasks.filter(t => t.completed).length;

  const toggleTask = (taskId) => {
    setPlan(prev => ({
      ...prev,
      tasks: prev.tasks.map(t => 
        t.id === taskId ? { ...t, completed: !t.completed } : t
      ),
    }));
  };

  return (
    <div className="bg-gradient-to-br from-purple-50 to-white p-6 rounded-xl shadow-sm border border-purple-100">
      <div className="flex justify-between items-start mb-4">
        <h3 className="text-lg font-bold text-gray-900">Personal Study Plan</h3>
        <div className="flex items-center gap-2 bg-purple-100 px-3 py-1 rounded-full">
          <span className="text-purple-700 font-bold text-sm">Lvl {plan.level}</span>
        </div>
      </div>

      <div className="bg-white p-4 rounded-lg border border-purple-200 mb-4">
        <p className="text-xs text-gray-500 mb-2">Daily Goal</p>
        <p className="font-semibold text-gray-900">{plan.dailyGoal}</p>
        
        <div className="mt-3">
          <div className="flex justify-between text-xs mb-1">
            <span className="text-gray-600">Progress Today</span>
            <span className="text-purple-600 font-semibold">{completedTasks}/{totalTasks} Tasks</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div 
              className="bg-purple-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${plan.progressToday}%` }}
            />
          </div>
        </div>
      </div>

      <div className="space-y-2 mb-4">
        {plan.tasks.map(task => (
          <div 
            key={task.id}
            onClick={() => toggleTask(task.id)}
            className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg cursor-pointer hover:bg-gray-100 transition"
          >
            <div className={`w-5 h-5 rounded border-2 flex items-center justify-center ${
              task.completed 
                ? 'bg-purple-600 border-purple-600' 
                : 'border-gray-300'
            }`}>
              {task.completed && (
                <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              )}
            </div>
            <span className={`text-sm ${task.completed ? 'text-gray-400 line-through' : 'text-gray-700'}`}>
              {task.title}
            </span>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="bg-yellow-50 p-3 rounded-lg border border-yellow-200 text-center">
          <p className="text-xs text-gray-500 mb-1">Streak</p>
          <p className="text-2xl font-bold text-yellow-600">{plan.streak} 🔥</p>
        </div>
        <div className="bg-blue-50 p-3 rounded-lg border border-blue-200 text-center">
          <p className="text-xs text-gray-500 mb-1">Total XP</p>
          <p className="text-2xl font-bold text-blue-600">{plan.xp} ⭐</p>
        </div>
      </div>
    </div>
  );
};

export default StudyPlanCard;
