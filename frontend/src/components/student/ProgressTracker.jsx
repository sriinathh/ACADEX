import React from 'react';
import { FaCheckCircle, FaCircle, FaLock } from 'react-icons/fa';

export default function ProgressTracker({ steps = [], currentStep = 0, onStepClick }) {
  return (
    <div className="w-full">
      <div className="flex items-center justify-between">
        {steps.map((step, index) => {
          const isCompleted = index < currentStep;
          const isCurrent = index === currentStep;
          const isLocked = index > currentStep;

          return (
            <React.Fragment key={step.id || index}>
              <div
                className={`flex flex-col items-center space-y-2 cursor-pointer transition-all ${
                  isLocked ? 'opacity-40' : 'hover:scale-105'
                }`}
                onClick={() => !isLocked && onStepClick && onStepClick(index)}
              >
                <div className="relative">
                  <div
                    className={`w-12 h-12 rounded-full flex items-center justify-center transition-all ${
                      isCompleted
                        ? 'bg-gradient-to-br from-green-400 to-green-600 text-white'
                        : isCurrent
                        ? 'bg-gradient-to-br from-blue-500 to-purple-600 text-white animate-pulse'
                        : 'bg-gray-200 text-gray-400'
                    }`}
                  >
                    {isLocked ? (
                      <FaLock className="text-lg" />
                    ) : isCompleted ? (
                      <FaCheckCircle className="text-lg" />
                    ) : (
                      <span className="font-bold">{index + 1}</span>
                    )}
                  </div>
                  {step.examWeighted && (
                    <div className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 rounded-full flex items-center justify-center">
                      <span className="text-white text-xs font-bold">!</span>
                    </div>
                  )}
                </div>
                <div className="text-center max-w-[80px]">
                  <p className="text-xs font-medium text-gray-700 line-clamp-2">
                    {step.name || step.title}
                  </p>
                  {step.difficulty && (
                    <span className={`text-xs px-2 py-0.5 rounded-full mt-1 inline-block ${
                      step.difficulty === 'beginner'
                        ? 'bg-green-100 text-green-700'
                        : step.difficulty === 'intermediate'
                        ? 'bg-yellow-100 text-yellow-700'
                        : 'bg-red-100 text-red-700'
                    }`}>
                      {step.difficulty}
                    </span>
                  )}
                </div>
              </div>
              {index < steps.length - 1 && (
                <div className="flex-1 h-0.5 mx-2 bg-gray-300 relative">
                  <div
                    className={`absolute top-0 left-0 h-full transition-all ${
                      isCompleted ? 'bg-gradient-to-r from-green-400 to-green-600' : 'bg-transparent'
                    }`}
                    style={{ width: isCompleted ? '100%' : '0%' }}
                  />
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
}
