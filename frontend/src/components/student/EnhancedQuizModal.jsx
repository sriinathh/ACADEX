import React from 'react';
import { FaTimes, FaCheckCircle, FaTimesCircle } from 'react-icons/fa';
import LoadingSpinner from './LoadingSpinner';

const EnhancedQuizModal = ({
  isOpen,
  onClose,
  course,
  quiz,
  answers,
  onAnswerChange,
  onSubmit,
  submitting,
  result,
  loading,
}) => {
  if (!isOpen) return null;

  const totalQuestions = quiz?.questions?.length || 0;
  const answeredCount = Object.keys(answers).length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black opacity-50"
        onClick={onClose}
      />

      {/* Modal Content */}
      <div className="bg-white rounded-xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-hidden z-50 flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div>
            <h3 className="text-xl font-semibold text-gray-900">
              {course?.name || 'Course Quiz'}
            </h3>
            {!result && totalQuestions > 0 && (
              <p className="text-sm text-gray-600 mt-1">
                {answeredCount} of {totalQuestions} questions answered
              </p>
            )}
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <FaTimes className="text-gray-600" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {loading ? (
            <LoadingSpinner text="Loading quiz..." />
          ) : quiz?.error ? (
            <div className="p-4 bg-red-50 text-red-700 rounded-lg">
              {quiz.error}
            </div>
          ) : result ? (
            // Results Screen
            <div className="text-center py-8">
              <div
                className={`inline-flex items-center justify-center w-24 h-24 rounded-full mb-6 ${
                  result.passed ? 'bg-green-100' : 'bg-red-100'
                }`}
              >
                {result.passed ? (
                  <FaCheckCircle className="text-5xl text-green-600" />
                ) : (
                  <FaTimesCircle className="text-5xl text-red-600" />
                )}
              </div>

              <h2 className="text-3xl font-bold mb-2">
                {result.passed ? 'Congratulations!' : 'Not Passed'}
              </h2>

              <p className="text-gray-600 mb-6">
                {result.passed
                  ? 'You have successfully passed the quiz!'
                  : 'Keep practicing and try again.'}
              </p>

              <div className="grid grid-cols-2 gap-4 max-w-md mx-auto mb-6">
                <div className="p-4 bg-gray-50 rounded-lg border border-gray-200">
                  <p className="text-sm text-gray-600 mb-1">Score</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {result.score}/{result.totalMarks || result.score}
                  </p>
                </div>
                <div className="p-4 bg-gray-50 rounded-lg border border-gray-200">
                  <p className="text-sm text-gray-600 mb-1">Percentage</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {result.percentage || 0}%
                  </p>
                </div>
              </div>

              {result.passed && result.certificate && (
                <div className="p-4 bg-green-50 rounded-lg border border-green-200 mb-4">
                  <p className="text-sm text-green-800 font-medium">
                    🎉 Certificate generated! You can now access your hall ticket.
                  </p>
                </div>
              )}

              <button
                onClick={onClose}
                className="px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg font-medium hover:shadow-lg transition-all"
              >
                Close
              </button>
            </div>
          ) : (
            // Quiz Questions
            <div className="space-y-6">
              {(quiz?.questions || []).map((q, idx) => (
                <div
                  key={q.id || q._id || idx}
                  className="p-5 bg-gray-50 rounded-lg border border-gray-200"
                >
                  <div className="flex items-start gap-3 mb-4">
                    <span className="flex-shrink-0 w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center text-sm font-semibold">
                      {idx + 1}
                    </span>
                    <p className="font-medium text-gray-900 flex-1">
                      {q.text || q.question}
                    </p>
                  </div>

                  <div className="space-y-2 ml-11">
                    {(q.options || []).map((opt, oIdx) => (
                      <label
                        key={oIdx}
                        className="flex items-center gap-3 p-3 rounded-lg border border-gray-200 cursor-pointer hover:bg-white transition-colors"
                      >
                        <input
                          type="radio"
                          name={`q-${q.id || q._id || idx}`}
                          value={opt}
                          checked={answers[q.id || q._id] === opt}
                          onChange={() => onAnswerChange(q.id || q._id, opt)}
                          className="w-4 h-4 text-blue-600 focus:ring-2 focus:ring-blue-500"
                        />
                        <span className="text-gray-700">{opt}</span>
                      </label>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        {!result && quiz && !loading && !quiz.error && (
          <div className="p-6 border-t border-gray-200 bg-gray-50">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-600">
                Make sure to answer all questions before submitting
              </p>
              <div className="flex gap-3">
                <button
                  onClick={onClose}
                  className="px-6 py-2 border border-gray-300 rounded-lg font-medium text-gray-700 hover:bg-gray-100 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={onSubmit}
                  disabled={submitting || answeredCount < totalQuestions}
                  className="px-6 py-2 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg font-medium hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {submitting ? 'Submitting...' : 'Submit Quiz'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default EnhancedQuizModal;
