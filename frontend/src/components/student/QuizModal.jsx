import React, { useState } from 'react';

export default function QuizModal({ open=false, onClose=()=>{}, quiz={ title: 'Sample Quiz', questions: [] } }){
  const [answers, setAnswers] = useState({});

  if(!open) return null;

  return (
    <div className="fixed inset-0 flex items-center justify-center bg-black/50">
      <div className="bg-slate-900 rounded-xl p-4 w-11/12 max-w-2xl">
        <div className="flex justify-between items-center">
          <h3 className="text-lg font-semibold">{quiz.title}</h3>
          <button onClick={onClose} className="text-slate-400">✕</button>
        </div>
        <div className="mt-3 space-y-3">
          {quiz.questions.map((q, i) => (
            <div key={i} className="p-2 bg-slate-800 rounded">
              <div className="font-medium">{q.text}</div>
              {/* options omitted for brevity */}
            </div>
          ))}
        </div>
        <div className="mt-4 flex justify-end">
          <button className="px-4 py-2 bg-green-600 text-black rounded">Submit</button>
        </div>
      </div>
    </div>
  );
}
