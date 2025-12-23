import React from 'react';
import { FaBook, FaCheckCircle, FaClock } from 'react-icons/fa';
import Badge from './Badge';

const CourseCard = ({ course, onTakeQuiz }) => {
  const passed = course.quizPassed || course.quiz?.passed || course.passed;
  const progress = course.progress || 0;

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-5 shadow-sm hover:shadow-md transition-all">
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2">
            <FaBook className="text-blue-600" />
            <h3 className="font-semibold text-gray-900">
              {course.name || course.title || course.courseName}
            </h3>
          </div>
          <p className="text-sm text-gray-500">{course.code || course.courseCode || ''}</p>
          {course.credits && (
            <p className="text-xs text-gray-500 mt-1">Credits: {course.credits}</p>
          )}
        </div>
      </div>

      {/* Progress Bar */}
      {progress > 0 && (
        <div className="mb-4">
          <div className="flex justify-between text-xs text-gray-600 mb-1">
            <span>Progress</span>
            <span>{progress}%</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className="bg-gradient-to-r from-blue-500 to-purple-500 h-2 rounded-full transition-all"
              style={{ width: `${progress}%` }}
            ></div>
          </div>
        </div>
      )}

      {/* Quiz Status */}
      <div className="flex items-center justify-between">
        {passed ? (
          <Badge type="success">
            <FaCheckCircle /> Quiz Passed
          </Badge>
        ) : (
          <Badge type="pending">
            <FaClock /> Quiz Pending
          </Badge>
        )}

        <button
          onClick={() => onTakeQuiz(course)}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
            passed
              ? 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              : 'bg-gradient-to-r from-blue-600 to-purple-600 text-white hover:shadow-lg'
          }`}
        >
          {passed ? 'View Result' : 'Take Quiz'}
        </button>
      </div>
    </div>
  );
};

export default CourseCard;
