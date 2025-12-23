import React, { useState } from "react";
import client from "../../api/client";
import { useToast } from "../../context/ToastContext";

export default function QuizBuilder() {
  const toast = useToast();

  // FORM MODEL
  const [title, setTitle] = useState("");
  const [questions, setQuestions] = useState([]);

  const [currentQ, setCurrentQ] = useState({
    text: "",
    options: ["", "", "", ""],
    answer: 0,
    marks: 1,
    explanation: ""
  });

  const [loading, setLoading] = useState(false);

  // Validate before adding
  const validateCurrent = () => {
    if (!currentQ.text.trim()) {
      toast.error("Question text required");
      return false;
    }
    if (currentQ.options.some((o) => !o.trim())) {
      toast.error("All options required");
      return false;
    }
    return true;
  };

  const addQuestion = () => {
    if (!validateCurrent()) return;

    setQuestions((q) => [...q, currentQ]);
    setCurrentQ({
      text: "",
      options: ["", "", "", ""],
      answer: 0,
      marks: 1,
      explanation: ""
    });
  };

  const deleteQuestion = (index) => {
      setQuestions(questions.filter((_, i) => i !== index));
  };

  const publish = async () => {
    if (!title || questions.length === 0) {
      toast.error("Quiz must have title and questions");
      return;
    }

    setLoading(true);

    try {
      await client.post("/api/faculty/quizzes/create", {
        title,
        questions,
      });

      toast.success(" Quiz published!");

      setTitle("");
      setQuestions([]);
    } catch (e) {
      console.error(e);
      toast.error("Publish failed");
    }
    setLoading(false);
  };

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold mb-2"> </h3>

      {/* TITLE */}
      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Quiz Title"
        className="w-full p-2 border rounded"
      />

      {/* CURRENT QUESTION FORM */}
      <div className="p-3 border rounded-xl bg-white shadow-sm">
        <textarea
          value={currentQ.text}
          onChange={(e) => setCurrentQ({ ...currentQ, text: e.target.value })}
          placeholder="Question text"
          className="w-full p-2 border rounded mb-2"
        />

        {/* OPTIONS */}
        <div className="space-y-2">
          {currentQ.options.map((opt, i) => (
            <input
              key={i}
              value={opt}
              onChange={(e) => {
                const o = [...currentQ.options];
                o[i] = e.target.value;
                setCurrentQ({ ...currentQ, options: o });
              }}
              placeholder={`Option ${i + 1}`}
              className="w-full p-2 border rounded"
            />
          ))}
        </div>

        {/* META */}
        <div className="flex gap-3 mt-2">
          <div>
            <label className="text-xs text-gray-600">Correct Answer</label>
            <select
              value={currentQ.answer}
              onChange={(e) =>
                setCurrentQ({ ...currentQ, answer: parseInt(e.target.value) })
              }
              className="p-2 border rounded w-full"
            >
              {currentQ.options.map((_, i) => (
                <option key={i} value={i}>
                  Option {i + 1}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs text-gray-600">Marks</label>
            <input
              type="number"
              value={currentQ.marks}
              onChange={(e) =>
                setCurrentQ({ ...currentQ, marks: parseInt(e.target.value) })
              }
              min={1}
              className="p-2 border rounded w-20"
            />
          </div>
        </div>

        {/* EXPLANATION */}
        <textarea
          value={currentQ.explanation}
          onChange={(e) =>
            setCurrentQ({ ...currentQ, explanation: e.target.value })
          }
          placeholder="Explanation (optional)"
          className="w-full p-2 border rounded mt-2 text-xs"
        />

        <button
          onClick={addQuestion}
          className="mt-3 px-3 py-2 bg-slate-200 hover:bg-slate-300 rounded"
        >
          ➕ Add Question
        </button>
      </div>

      {/* QUESTION LIST */}
      <div>
        <h4 className="font-semibold">Questions ({questions.length})</h4>

        <div className="space-y-2 mt-2">
          {questions.map((q, idx) => (
            <div
              key={idx}
              className="p-2 border rounded-xl bg-white shadow-sm flex justify-between items-start"
            >
              <div>
                <div className="font-medium">{q.text}</div>
                <div className="text-xs text-gray-500">
                  Marks: {q.marks} • Answer: Option {q.answer + 1}
                </div>
              </div>

              <button
                onClick={() => deleteQuestion(idx)}
                className="text-xs text-red-600 hover:text-red-800"
              >
                ❌ Delete
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* PUBLISH */}
      <div className="flex justify-end">
        <button
          onClick={publish}
          className={`px-4 py-2 rounded bg-green-600 text-white hover:bg-green-700 ${
            loading || questions.length === 0 ? "opacity-50 cursor-not-allowed" : ""
          }`}
          disabled={loading || questions.length === 0}
        >
          {loading ? "Publishing..." : "Publish Quiz"}
        </button>
      </div>
    </div>
  );
}
