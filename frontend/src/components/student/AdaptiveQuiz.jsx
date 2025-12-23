import React, { useState, useEffect } from 'react';
import { FaSpinner, FaCheckCircle, FaTimesCircle, FaClock, FaTrophy, FaChartLine } from 'react-icons/fa';
import { getAdaptiveQuiz, submitAdaptiveQuiz, generateCertificate } from '../../api/studentApi';

export default function AdaptiveQuiz({ topic, initialDifficulty = 'beginner', onQuizComplete }) {
  const [quiz, setQuiz] = useState(null);
  const [loading, setLoading] = useState(false);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [startTime, setStartTime] = useState(null);
  const [difficulty, setDifficulty] = useState(initialDifficulty);

  useEffect(() => {
    if (topic) {
      fetchQuiz();
    }
  }, [topic, difficulty]);

  const fetchQuiz = async () => {
    setLoading(true);
    setResult(null);
    setAnswers({});
    setCurrentQuestion(0);
    
    try {
      const quizData = await getAdaptiveQuiz(topic, difficulty);
      setQuiz(quizData);
      setStartTime(Date.now());
    } catch (err) {
      console.error('Error fetching quiz:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleAnswerSelect = (questionId, answer) => {
    setAnswers({ ...answers, [questionId]: answer });
  };

  const handleSubmit = async () => {
    const timeTaken = Math.floor((Date.now() - startTime) / 1000);
    
    setSubmitting(true);
    try {
      const payload = {
        quizId: quiz.id,
        answers,
        timeTaken,
        difficulty,
      };

      const response = await submitAdaptiveQuiz(payload);
      setResult(response);

      // Generate certificate if passed
      if (response.passed && response.score >= 80) {
        try {
          await generateCertificate({
            quizId: quiz.id,
            courseName: topic,
            score: response.score,
          });
        } catch (certErr) {
          console.error('Error generating certificate:', certErr);
        }
      }

      if (onQuizComplete) {
        onQuizComplete(response);
      }
    } catch (err) {
      console.error('Error submitting quiz:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRetry = () => {
    if (result && result.suggestedDifficulty) {
      setDifficulty(result.suggestedDifficulty);
    }
    fetchQuiz();
  };

  if (loading) {
    return (
      <div className="bg-white rounded-xl p-12 shadow-sm text-center">
        <FaSpinner className="animate-spin text-4xl text-blue-600 mx-auto mb-4" />
        <p className="text-gray-600">Loading adaptive quiz...</p>
      </div>
    );
  }

  if (!quiz) {
    return (
      <div className="bg-white rounded-xl p-8 shadow-sm text-center">
        <h3 className="text-lg font-semibold text-gray-800 mb-2">No Quiz Available</h3>
        <p className="text-gray-600 text-sm mb-4">
          Select a topic from your learning path to start an adaptive quiz
        </p>
      </div>
    );
  }

  if (result) {
    const passed = result.passed || result.score >= 60;
    
    return (
      <div className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden">
        <div className={`p-8 text-white ${passed ? 'bg-gradient-to-r from-green-500 to-green-700' : 'bg-gradient-to-r from-red-500 to-red-700'}`}>
          <div className="text-center">
            {passed ? (
              <FaCheckCircle className="text-6xl mx-auto mb-4" />
            ) : (
              <FaTimesCircle className="text-6xl mx-auto mb-4" />
            )}
            <h2 className="text-3xl font-bold mb-2">
              {passed ? 'Congratulations! 🎉' : 'Keep Learning! 📚'}
            </h2>
            <p className="text-lg opacity-90">
              {passed ? 'You passed the quiz!' : 'You can try again'}
            </p>
          </div>
        </div>

        <div className="p-8">
          {/* Score */}
          <div className="text-center mb-6">
            <div className="inline-block">
              <div className="text-5xl font-bold text-gray-800 mb-2">{result.score}%</div>
              <p className="text-gray-600">Your Score</p>
            </div>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div className="bg-blue-50 rounded-lg p-4 text-center">
              <div className="text-2xl font-bold text-blue-600">{result.correctAnswers || 0}</div>
              <p className="text-sm text-gray-600">Correct</p>
            </div>
            <div className="bg-red-50 rounded-lg p-4 text-center">
              <div className="text-2xl font-bold text-red-600">{result.totalQuestions - (result.correctAnswers || 0)}</div>
              <p className="text-sm text-gray-600">Incorrect</p>
            </div>
            <div className="bg-purple-50 rounded-lg p-4 text-center">
              <div className="text-2xl font-bold text-purple-600">{Math.floor(result.timeTaken / 60)}m</div>
              <p className="text-sm text-gray-600">Time Taken</p>
            </div>
            <div className="bg-green-50 rounded-lg p-4 text-center">
              <div className="text-2xl font-bold text-green-600">{difficulty}</div>
              <p className="text-sm text-gray-600">Difficulty</p>
            </div>
          </div>

          {/* Topic-wise Analysis */}
          {result.topicAnalysis && result.topicAnalysis.length > 0 && (
            <div className="mb-6">
              <h3 className="font-semibold text-gray-800 mb-3 flex items-center">
                <FaChartLine className="mr-2 text-blue-600" />
                Topic-wise Performance
              </h3>
              <div className="space-y-3">
                {result.topicAnalysis.map((topic, index) => (
                  <div key={index} className="bg-gray-50 rounded-lg p-3">
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-sm font-medium text-gray-700">{topic.name}</span>
                      <span className="text-sm font-semibold text-gray-800">{topic.score}%</span>
                    </div>
                    <div className="bg-gray-200 rounded-full h-2 overflow-hidden">
                      <div
                        className={`h-full transition-all ${
                          topic.score >= 70 ? 'bg-green-500' : topic.score >= 50 ? 'bg-yellow-500' : 'bg-red-500'
                        }`}
                        style={{ width: `${topic.score}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Certificate Notification */}
          {passed && result.score >= 80 && (
            <div className="bg-gradient-to-r from-yellow-50 to-orange-50 border-2 border-yellow-300 rounded-lg p-4 mb-6">
              <div className="flex items-center text-yellow-800">
                <FaTrophy className="text-3xl mr-3 text-yellow-600" />
                <div>
                  <h4 className="font-semibold">Certificate Earned!</h4>
                  <p className="text-sm">Your certificate has been generated and is available in your achievements</p>
                </div>
              </div>
            </div>
          )}

          {/* Next Difficulty Suggestion */}
          {result.suggestedDifficulty && result.suggestedDifficulty !== difficulty && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
              <p className="text-sm text-blue-800">
                <strong>Recommended:</strong> Try the{' '}
                <span className="font-semibold">{result.suggestedDifficulty}</span> level next based on your performance
              </p>
            </div>
          )}

          {/* Actions */}
          <div className="flex space-x-3">
            <button
              onClick={handleRetry}
              className="flex-1 py-3 px-4 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-lg font-semibold hover:shadow-lg transition-all"
            >
              {result.suggestedDifficulty ? `Try ${result.suggestedDifficulty} Level` : 'Retry Quiz'}
            </button>
            <button
              onClick={() => onQuizComplete && onQuizComplete(result)}
              className="flex-1 py-3 px-4 border-2 border-gray-300 text-gray-700 rounded-lg font-semibold hover:bg-gray-50 transition-all"
            >
              Continue Learning
            </button>
          </div>
        </div>
      </div>
    );
  }

  const progress = Object.keys(answers).length;
  const totalQuestions = quiz.questions?.length || 0;
  const currentQ = quiz.questions[currentQuestion];

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-indigo-500 to-purple-600 p-6 text-white">
        <div className="flex justify-between items-center mb-4">
          <div>
            <h2 className="text-2xl font-bold">{topic} Quiz</h2>
            <p className="text-indigo-100 text-sm">Difficulty: {difficulty}</p>
          </div>
          <div className="flex items-center space-x-2 bg-white/20 px-4 py-2 rounded-lg">
            <FaClock />
            <span className="font-semibold">{Math.floor((Date.now() - startTime) / 1000 / 60)}m</span>
          </div>
        </div>
        
        {/* Progress */}
        <div className="bg-white/20 rounded-full h-2 overflow-hidden">
          <div
            className="bg-white h-full transition-all"
            style={{ width: `${((currentQuestion + 1) / totalQuestions) * 100}%` }}
          />
        </div>
        <p className="text-sm mt-2">
          Question {currentQuestion + 1} of {totalQuestions} • {progress} answered
        </p>
      </div>

      {/* Question */}
      <div className="p-8">
        <div className="mb-6">
          <h3 className="text-xl font-semibold text-gray-800 mb-4">{currentQ?.question}</h3>
          
          <div className="space-y-3">
            {currentQ?.options?.map((option, index) => (
              <label
                key={index}
                className={`flex items-center p-4 border-2 rounded-lg cursor-pointer transition-all ${
                  answers[currentQ.id] === option
                    ? 'border-blue-500 bg-blue-50'
                    : 'border-gray-200 hover:border-blue-300 hover:bg-gray-50'
                }`}
              >
                <input
                  type="radio"
                  name={`question-${currentQ.id}`}
                  value={option}
                  checked={answers[currentQ.id] === option}
                  onChange={() => handleAnswerSelect(currentQ.id, option)}
                  className="mr-3 w-5 h-5 text-blue-600"
                />
                <span className="text-gray-800">{option}</span>
              </label>
            ))}
          </div>
        </div>

        {/* Navigation */}
        <div className="flex justify-between items-center">
          <button
            onClick={() => setCurrentQuestion(Math.max(0, currentQuestion - 1))}
            disabled={currentQuestion === 0}
            className="px-6 py-2 border-2 border-gray-300 rounded-lg font-medium hover:bg-gray-50 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Previous
          </button>

          {currentQuestion < totalQuestions - 1 ? (
            <button
              onClick={() => setCurrentQuestion(currentQuestion + 1)}
              className="px-6 py-2 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-lg font-medium hover:shadow-lg transition-all"
            >
              Next
            </button>
          ) : (
            <button
              onClick={handleSubmit}
              disabled={progress < totalQuestions || submitting}
              className="px-6 py-2 bg-gradient-to-r from-green-500 to-green-700 text-white rounded-lg font-medium hover:shadow-lg transition-all disabled:opacity-40 disabled:cursor-not-allowed flex items-center"
            >
              {submitting ? (
                <>
                  <FaSpinner className="animate-spin mr-2" />
                  Submitting...
                </>
              ) : (
                'Submit Quiz'
              )}
            </button>
          )}
        </div>

        {progress < totalQuestions && (
          <p className="text-sm text-gray-500 text-center mt-4">
            Please answer all questions before submitting
          </p>
        )}
      </div>
    </div>
  );
}
