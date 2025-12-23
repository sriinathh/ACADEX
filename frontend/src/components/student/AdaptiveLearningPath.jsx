import React, { useState } from 'react';
import { FaLock, FaCheckCircle, FaPlay, FaClock, FaStar, FaExclamationCircle } from 'react-icons/fa';
import ProgressTracker from './ProgressTracker';

export default function AdaptiveLearningPath({ learningPath, onStepComplete, onStartStep }) {
  const [selectedStep, setSelectedStep] = useState(null);

  if (!learningPath || !learningPath.steps || learningPath.steps.length === 0) {
    return (
      <div className="bg-white rounded-xl p-8 shadow-sm text-center">
        <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <FaExclamationCircle className="text-gray-400 text-2xl" />
        </div>
        <h3 className="text-lg font-semibold text-gray-800 mb-2">No Learning Path Yet</h3>
        <p className="text-gray-600 text-sm">
          Generate your AI learning path using the form above to get started
        </p>
      </div>
    );
  }

  const currentStepIndex = learningPath.steps.findIndex((step) => !step.completed);
  const completedSteps = learningPath.steps.filter((step) => step.completed).length;
  const progressPercentage = (completedSteps / learningPath.steps.length) * 100;

  const handleStepClick = (index) => {
    const step = learningPath.steps[index];
    if (index <= currentStepIndex) {
      setSelectedStep(step);
    }
  };

  const handleStartStep = () => {
    if (selectedStep && onStartStep) {
      onStartStep(selectedStep);
    }
  };

  const handleCompleteStep = () => {
    if (selectedStep && onStepComplete) {
      onStepComplete(selectedStep.id);
      setSelectedStep(null);
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-500 to-purple-600 p-6 text-white">
        <h2 className="text-2xl font-bold mb-2">{learningPath.title || 'Your Learning Path'}</h2>
        <p className="text-blue-100 text-sm mb-4">{learningPath.description || 'Personalized AI-generated roadmap'}</p>
        
        {/* Progress Bar */}
        <div className="bg-white/20 rounded-full h-3 overflow-hidden">
          <div
            className="bg-white h-full transition-all duration-500"
            style={{ width: `${progressPercentage}%` }}
          />
        </div>
        <div className="flex justify-between items-center mt-2 text-sm">
          <span>{completedSteps} of {learningPath.steps.length} steps completed</span>
          <span className="font-semibold">{Math.round(progressPercentage)}%</span>
        </div>
      </div>

      {/* Progress Tracker */}
      <div className="p-6 bg-gray-50 overflow-x-auto">
        <ProgressTracker
          steps={learningPath.steps}
          currentStep={currentStepIndex}
          onStepClick={handleStepClick}
        />
      </div>

      {/* Steps Grid */}
      <div className="p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {learningPath.steps.map((step, index) => {
          const isLocked = index > currentStepIndex;
          const isCompleted = step.completed;
          const isCurrent = index === currentStepIndex;

          return (
            <div
              key={step.id || index}
              className={`relative border-2 rounded-xl p-4 transition-all cursor-pointer ${
                isLocked
                  ? 'border-gray-200 bg-gray-50 opacity-60'
                  : isCompleted
                  ? 'border-green-300 bg-green-50 hover:shadow-md'
                  : isCurrent
                  ? 'border-blue-400 bg-blue-50 hover:shadow-lg shadow-md'
                  : 'border-gray-300 bg-white hover:shadow-md'
              }`}
              onClick={() => !isLocked && handleStepClick(index)}
            >
              {/* Step Number Badge */}
              <div className="absolute -top-3 -left-3">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                    isLocked
                      ? 'bg-gray-300 text-gray-500'
                      : isCompleted
                      ? 'bg-green-500 text-white'
                      : isCurrent
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-400 text-white'
                  }`}
                >
                  {isLocked ? <FaLock className="text-xs" /> : isCompleted ? <FaCheckCircle className="text-xs" /> : index + 1}
                </div>
              </div>

              {/* Exam Weighted Badge */}
              {step.examWeighted && (
                <div className="absolute -top-2 -right-2 bg-red-500 text-white text-xs font-bold px-2 py-1 rounded-full shadow-md">
                  High Priority
                </div>
              )}

              <div className="mt-2">
                <h4 className="font-semibold text-gray-800 mb-2 line-clamp-2">{step.name || step.title}</h4>
                
                <div className="flex flex-wrap gap-2 mb-3">
                  {/* Difficulty Badge */}
                  <span
                    className={`text-xs px-2 py-1 rounded-full font-medium ${
                      step.difficulty === 'beginner'
                        ? 'bg-green-100 text-green-700'
                        : step.difficulty === 'intermediate'
                        ? 'bg-yellow-100 text-yellow-700'
                        : 'bg-red-100 text-red-700'
                    }`}
                  >
                    {step.difficulty || 'Beginner'}
                  </span>

                  {/* Duration */}
                  {step.duration && (
                    <span className="text-xs px-2 py-1 rounded-full bg-gray-100 text-gray-600 flex items-center">
                      <FaClock className="mr-1" /> {step.duration}
                    </span>
                  )}
                </div>

                <p className="text-sm text-gray-600 line-clamp-2 mb-3">{step.description}</p>

                {/* Topics */}
                {step.topics && step.topics.length > 0 && (
                  <div className="flex flex-wrap gap-1 mb-3">
                    {step.topics.slice(0, 3).map((topic, i) => (
                      <span key={i} className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded">
                        {topic}
                      </span>
                    ))}
                    {step.topics.length > 3 && (
                      <span className="text-xs text-gray-500">+{step.topics.length - 3} more</span>
                    )}
                  </div>
                )}

                {/* Score */}
                {step.score !== undefined && (
                  <div className="flex items-center text-sm text-gray-700 mb-2">
                    <FaStar className="text-yellow-500 mr-1" />
                    Score: {step.score}%
                  </div>
                )}

                {/* Action Button */}
                {!isLocked && (
                  <button
                    className={`w-full py-2 rounded-lg font-medium transition-all ${
                      isCompleted
                        ? 'bg-green-100 text-green-700 hover:bg-green-200'
                        : 'bg-gradient-to-r from-blue-500 to-purple-600 text-white hover:shadow-md'
                    }`}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (isCompleted) {
                        handleStepClick(index);
                      } else {
                        setSelectedStep(step);
                        handleStartStep();
                      }
                    }}
                  >
                    {isCompleted ? 'Review' : isCurrent ? 'Start Learning' : 'View Details'}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Selected Step Modal */}
      {selectedStep && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="bg-gradient-to-r from-blue-500 to-purple-600 p-6 text-white">
              <h3 className="text-2xl font-bold mb-2">{selectedStep.name || selectedStep.title}</h3>
              <div className="flex items-center space-x-4 text-sm">
                <span className="bg-white/20 px-3 py-1 rounded-full">
                  {selectedStep.difficulty || 'Beginner'}
                </span>
                {selectedStep.duration && (
                  <span className="flex items-center">
                    <FaClock className="mr-1" /> {selectedStep.duration}
                  </span>
                )}
              </div>
            </div>

            <div className="p-6">
              <p className="text-gray-700 mb-4">{selectedStep.description}</p>

              {selectedStep.topics && selectedStep.topics.length > 0 && (
                <div className="mb-4">
                  <h4 className="font-semibold text-gray-800 mb-2">Topics Covered:</h4>
                  <div className="flex flex-wrap gap-2">
                    {selectedStep.topics.map((topic, i) => (
                      <span key={i} className="bg-blue-100 text-blue-700 px-3 py-1 rounded-lg text-sm">
                        {topic}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {selectedStep.resources && selectedStep.resources.length > 0 && (
                <div className="mb-4">
                  <h4 className="font-semibold text-gray-800 mb-2">Resources:</h4>
                  <ul className="space-y-2">
                    {selectedStep.resources.map((resource, i) => (
                      <li key={i} className="flex items-start text-sm text-gray-700">
                        <FaPlay className="text-blue-500 mr-2 mt-1" />
                        {resource}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="flex space-x-3 mt-6">
                <button
                  onClick={() => setSelectedStep(null)}
                  className="flex-1 py-2 px-4 border-2 border-gray-300 rounded-lg font-medium hover:bg-gray-50 transition-all"
                >
                  Close
                </button>
                {!selectedStep.completed && (
                  <button
                    onClick={handleCompleteStep}
                    className="flex-1 py-2 px-4 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-lg font-medium hover:shadow-lg transition-all"
                  >
                    Mark as Complete
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
