import React, { useState } from "react";

function ResultCard({ result }) {
  return (
    <div className="border rounded-lg p-3 bg-gray-50 text-xs flex justify-between items-center hover:bg-gray-100">
      <div>
        <p className="font-medium">
          {result.name} <span className="text-gray-500">({result.roll})</span>
        </p>
        <p className="text-[10px] text-gray-500">{result.exam}</p>
      </div>
      <div className="text-right">
        <p className="font-bold text-blue-700">{result.marks} / {result.total}</p>
        <p className="text-[10px] text-gray-400">{result.percentage}%</p>
      </div>
    </div>
  );
}

export default function AutoGrading() {
  const [questions] = useState([
    { q: "Round Robin is a ______ scheduling algorithm.", a: "Preemptive" },
    { q: "FCFS stands for?", a: "First Come First Serve" },
    { q: "______ is used for memory management.", a: "Paging" },
  ]);

  const [answers, setAnswers] = useState({});
  const [results, setResults] = useState([]);

  const handleChange = (index, value) => {
    setAnswers((prev) => ({ ...prev, [index]: value }));
  };

  const gradeExam = () => {
    const total = questions.length;
    let score = 0;

    questions.forEach((q, i) => {
      if (
        answers[i] &&
        answers[i].trim().toLowerCase() === q.a.toLowerCase()
      ) {
        score++;
      }
    });

    const percentage = Math.round((score / total) * 100);

    const result = {
      name: "Akhil",
      roll: "21CSE001",
      exam: "Quiz - OS",
      marks: score,
      total,
      percentage,
    };

    setResults((prev) => [...prev, result]);
  };

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold">Auto Grading System</h2>
      <p className="text-xs text-gray-500">
        Automatically grade objective answers and generate results.
      </p>

      {/* Questions */}
      <div className="space-y-2">
        {questions.map((q, i) => (
          <div key={i} className="p-2 bg-white border rounded-lg text-xs">
            <p className="font-medium">{i + 1}. {q.q}</p>
            <input
              className="mt-1 w-full border rounded px-2 py-1 text-xs"
              placeholder="Type answer..."
              onChange={(e) => handleChange(i, e.target.value)}
            />
          </div>
        ))}
      </div>

      <button
        onClick={gradeExam}
        className="px-3 py-2 bg-green-600 text-white rounded text-xs hover:bg-green-700"
      >
        Grade Exam
      </button>

      {/* Results */}
      {results.length > 0 && (
        <div className="space-y-2 pt-4">
          <h3 className="text-sm font-semibold">Results</h3>
          {results.map((r, i) => (
            <ResultCard key={i} result={r} />
          ))}
        </div>
      )}

      <p className="text-[10px] text-gray-500">
        Backend:
        <br />
        POST `/api/grading/submit`
        <br />
        Response: `{`{ marks, total }`}`
      </p>
    </div>
  );
}
