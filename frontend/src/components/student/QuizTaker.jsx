import React, { useState, useEffect } from 'react';
import { FaClock, FaCheckCircle, FaTimesCircle, FaTrophy } from 'react-icons/fa';
import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || "http://localhost:5000/api";

export default function QuizTaker({ quiz, onComplete }) {
  const [answers, setAnswers] = useState({});
  const [timeLeft, setTimeLeft] = useState(quiz.duration * 60); // Convert minutes to seconds
  const [submitted, setSubmitted] = useState(false);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  // Timer countdown
  useEffect(() => {
    if (submitted) return;

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          handleSubmit(); // Auto-submit when time runs out
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [submitted]);

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleAnswerChange = (questionIndex, optionIndex) => {
    setAnswers({
      ...answers,
      [questionIndex]: optionIndex
    });
  };

  const handleSubmit = async () => {
    if (loading || submitted) return;

    setLoading(true);
    setSubmitted(true);

    try {
      const token = localStorage.getItem('token');
      const headers = { Authorization: `Bearer ${token}` };

      // Format answers for submission
      const formattedAnswers = quiz.questions.map((q, idx) => ({
        questionIndex: idx,
        selectedOption: answers[idx] !== undefined ? answers[idx] : -1
      }));

      const response = await axios.post(
        `${API_URL}/quiz/${quiz._id}/submit`,
        { answers: formattedAnswers },
        { headers }
      );

      setResult(response.data);
      setLoading(false);
    } catch (error) {
      console.error('Error submitting quiz:', error);
      setLoading(false);
      alert('Error submitting quiz. Please try again.');
      setSubmitted(false);
    }
  };

  if (submitted && result) {
    const passed = result.passed;
    const percentage = ((result.score / quiz.totalMarks) * 100).toFixed(1);

    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="max-w-2xl w-full bg-white rounded-2xl p-8 shadow-xl">
          <div className="text-center mb-8">
            {passed ? (
              <div className="w-24 h-24 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <FaTrophy className="text-5xl text-yellow-500" />
              </div>
            ) : (
              <div className="w-24 h-24 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <FaTimesCircle className="text-5xl text-red-500" />
              </div>
            )}

            <h2 className="text-3xl font-bold text-gray-900 mb-2">
              {passed ? 'Congratulations!' : 'Keep Trying!'}
            </h2>
            <p className="text-gray-600">
              {passed ? 'You passed the quiz!' : 'You didn\'t pass this time'}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4 mb-8">
            <div className="p-6 bg-blue-50 rounded-xl border border-blue-200 text-center">
              <p className="text-sm text-gray-600 mb-1">Your Score</p>
              <p className="text-4xl font-bold text-blue-600">{result.score}</p>
              <p className="text-sm text-gray-600">out of {quiz.totalMarks}</p>
            </div>

            <div className="p-6 bg-purple-50 rounded-xl border border-purple-200 text-center">
              <p className="text-sm text-gray-600 mb-1">Percentage</p>
              <p className="text-4xl font-bold text-purple-600">{percentage}%</p>
              <p className="text-sm text-gray-600">
                Grade: {result.grade || 'N/A'}
              </p>
            </div>
          </div>

            {passed && result.certificate && (
            <div className="mb-6 p-4 bg-gradient-to-r from-yellow-50 to-orange-50 border border-yellow-300 rounded-xl">
              <p className="text-center text-sm font-semibold text-gray-900 mb-2">
                Certificate Generated!
              </p>
              <p className="text-center text-xs text-gray-600">
                Certificate Number: {result.certificate.certificateNumber}
              </p>
            </div>
          )}

          <div className="mb-6 p-4 bg-gray-50 rounded-xl">
            <h3 className="font-semibold text-gray-900 mb-2">Quiz Summary</h3>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-gray-600">Correct Answers</p>
                <p className="font-semibold text-green-600">{result.correctAnswers}</p>
              </div>
              <div>
                <p className="text-gray-600">Wrong Answers</p>
                <p className="font-semibold text-red-600">
                  {quiz.questions.length - result.correctAnswers}
                </p>
              </div>
              <div>
                <p className="text-gray-600">Passing Score</p>
                <p className="font-semibold text-gray-900">{quiz.passingMarks}</p>
              </div>
              <div>
                <p className="text-gray-600">Status</p>
                <p className={`font-semibold ${passed ? 'text-green-600' : 'text-red-600'}`}>
                  {passed ? 'PASSED' : 'FAILED'}
                </p>
              </div>
            </div>
          </div>

          <div className="flex gap-4">
            {passed && result.certificate ? (
              <button
                onClick={() => onComplete(result.certificate)}
                className="flex-1 px-6 py-3 bg-gradient-to-r from-yellow-500 to-orange-500 text-white rounded-lg font-semibold hover:shadow-lg transition-all"
              >
                View Certificate
              </button>
            ) : (
              <button
                onClick={() => onComplete(null)}
                className="flex-1 px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg font-semibold hover:shadow-lg transition-all"
              >
                Try Again
              </button>
            )}
            
            <button
              onClick={() => onComplete(null)}
              className="flex-1 px-6 py-3 bg-gray-200 text-gray-700 rounded-lg font-semibold hover:bg-gray-300 transition-all"
            >
              Back to Course
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4">
        {/* Quiz Header */}
        <div className="bg-white rounded-2xl p-6 shadow-md mb-6 sticky top-4 z-10">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">{quiz.title}</h1>
              <p className="text-sm text-gray-600">
                {quiz.questions.length} Questions • {quiz.totalMarks} Marks
              </p>
            </div>
            
            <div className="text-right">
              <div className="flex items-center gap-2 justify-end mb-1">
                <FaClock className="text-blue-600" />
                <span className={`text-2xl font-bold ${timeLeft < 60 ? 'text-red-600' : 'text-blue-600'}`}>
                  {formatTime(timeLeft)}
                </span>
              </div>
              <p className="text-xs text-gray-600">Time Remaining</p>
            </div>
          </div>

          <div className="mt-4 flex items-center gap-2">
            <div className="flex-1 bg-gray-200 rounded-full h-2">
              <div
                className="bg-gradient-to-r from-blue-600 to-purple-600 h-2 rounded-full transition-all"
                style={{
                  width: `${(Object.keys(answers).length / quiz.questions.length) * 100}%`
                }}
              ></div>
            </div>
            <span className="text-sm text-gray-600">
              {Object.keys(answers).length}/{quiz.questions.length}
            </span>
          </div>
        </div>

        {/* Questions */}
        <div className="space-y-6 mb-8">
          {quiz.questions.map((question, qIdx) => (
            <div key={qIdx} className="bg-white rounded-2xl p-6 shadow-md">
              <div className="flex items-start gap-3 mb-4">
                <span className="flex-shrink-0 w-8 h-8 bg-blue-600 text-white rounded-full flex items-center justify-center font-semibold">
                  {qIdx + 1}
                </span>
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-gray-900 mb-1">
                    {question.question}
                  </h3>
                  <p className="text-sm text-gray-600">Marks: {question.marks}</p>
                </div>
              </div>

              <div className="space-y-3 ml-11">
                {question.options.map((option, oIdx) => (
                  <label
                    key={oIdx}
                    className={`flex items-center p-4 border-2 rounded-lg cursor-pointer transition-all ${
                      answers[qIdx] === oIdx
                        ? 'border-blue-600 bg-blue-50'
                        : 'border-gray-200 hover:border-blue-300 hover:bg-gray-50'
                    }`}
                  >
                    <input
                      type="radio"
                      name={`question-${qIdx}`}
                      checked={answers[qIdx] === oIdx}
                      onChange={() => handleAnswerChange(qIdx, oIdx)}
                      className="w-5 h-5 text-blue-600"
                    />
                    <span className="ml-3 text-gray-900">{option}</span>
                    {answers[qIdx] === oIdx && (
                      <FaCheckCircle className="ml-auto text-blue-600" />
                    )}
                  </label>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Submit Button */}
        <div className="bg-white rounded-2xl p-6 shadow-md sticky bottom-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">
                Answered: {Object.keys(answers).length} / {quiz.questions.length}
              </p>
              {Object.keys(answers).length < quiz.questions.length && (
                <p className="text-xs text-orange-600 mt-1">
                  ⚠️ Some questions are unanswered
                </p>
              )}
            </div>
            
            <button
              onClick={handleSubmit}
              disabled={loading}
              className={`px-8 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg font-semibold hover:shadow-lg transition-all ${
                loading ? 'opacity-50 cursor-not-allowed' : ''
              }`}
            >
              {loading ? 'Submitting...' : 'Submit Quiz'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
