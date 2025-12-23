import React, { useState, useEffect } from 'react';
import { analyticsAPI } from '../api/client';
import { useAuth } from '../context/AuthContext';

const AIInsightsCard = () => {
  const { user } = useAuth();
  const [insights, setInsights] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchInsights();
  }, []);

  const fetchInsights = async () => {
    try {
      setLoading(true);
      const { data } = await analyticsAPI.predict(user?._id || user?.id);
      setInsights(data);
    } catch (error) {
      console.error('Failed to fetch insights:', error);
      // Mock data fallback
      setInsights({
        predictedScore: 85,
        riskLevel: 'Low',
        suggestions: [
          'Focus on Data Structures topics',
          'Complete pending assignments',
          'Practice more coding problems',
        ],
      });
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white p-6 rounded-xl shadow-sm border animate-pulse">
        <div className="h-6 bg-gray-200 rounded w-2/3 mb-4"></div>
        <div className="h-32 bg-gray-200 rounded"></div>
      </div>
    );
  }

  if (!insights) return null;

  const riskColor = {
    Low: 'text-emerald-600 bg-emerald-50',
    Medium: 'text-orange-600 bg-orange-50',
    High: 'text-red-600 bg-red-50',
  }[insights.riskLevel] || 'text-gray-600 bg-gray-50';

  const progressPercentage = (insights.predictedScore / 100) * 100;

  return (
    <div className="bg-white p-6 rounded-xl shadow-sm border">
      <h3 className="text-lg font-bold text-gray-900 mb-4">AI Performance Insights</h3>

      <div className="flex items-center justify-center mb-6">
        <div className="relative w-32 h-32">
          <svg className="w-full h-full transform -rotate-90">
            <circle
              cx="64"
              cy="64"
              r="56"
              stroke="#e5e7eb"
              strokeWidth="8"
              fill="none"
            />
            <circle
              cx="64"
              cy="64"
              r="56"
              stroke="#10b981"
              strokeWidth="8"
              fill="none"
              strokeDasharray={`${progressPercentage * 3.52} 352`}
              className="transition-all duration-1000"
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center flex-col">
            <span className="text-3xl font-bold text-gray-900">{insights.predictedScore}</span>
            <span className="text-xs text-gray-500">Predicted</span>
          </div>
        </div>
      </div>

      <div className="mb-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm text-gray-600">Risk Level</span>
          <span className={`px-3 py-1 rounded-full text-xs font-semibold ${riskColor}`}>
            {insights.riskLevel}
          </span>
        </div>
      </div>

      <div className="bg-gray-50 p-4 rounded-lg">
        <p className="text-xs font-semibold text-gray-700 mb-2">AI Suggestions</p>
        <ul className="space-y-2">
          {insights.suggestions.map((suggestion, index) => (
            <li key={index} className="flex items-start gap-2 text-xs text-gray-600">
              <span className="text-emerald-600 flex-shrink-0">•</span>
              <span>{suggestion}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};

export default AIInsightsCard;
