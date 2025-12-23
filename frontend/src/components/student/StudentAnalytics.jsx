import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

// Icon components
const ChartIcon = () => (
  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
  </svg>
);

const TrendUpIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
  </svg>
);

const TrendDownIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 17h8m0 0V9m0 8l-8-8-4 4-6-6" />
  </svg>
);

const BrainIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
  </svg>
);

const TargetIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
  </svg>
);

const AlertIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
  </svg>
);

const StarIcon = () => (
  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
    <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
  </svg>
);

// Progress Ring Component
const ProgressRing = ({ progress, size = 80, strokeWidth = 8, color = '#6366f1' }) => {
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const offset = circumference - (progress / 100) * circumference;

  return (
    <div className="relative inline-flex items-center justify-center">
      <svg width={size} height={size} className="transform -rotate-90">
        <circle
          className="text-gray-200"
          strokeWidth={strokeWidth}
          stroke="currentColor"
          fill="transparent"
          r={radius}
          cx={size / 2}
          cy={size / 2}
        />
        <circle
          style={{ stroke: color }}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          fill="transparent"
          r={radius}
          cx={size / 2}
          cy={size / 2}
          className="transition-all duration-500"
        />
      </svg>
      <span className="absolute text-lg font-bold text-gray-800">{Math.round(progress)}%</span>
    </div>
  );
};

// Bar Chart Component
const BarChart = ({ data, maxValue = 100 }) => {
  return (
    <div className="space-y-3">
      {data.map((item, index) => (
        <div key={index}>
          <div className="flex justify-between text-sm mb-1">
            <span className="text-gray-700 font-medium">{item.label}</span>
            <span className="text-gray-500">{item.value}%</span>
          </div>
          <div className="h-3 bg-gray-200 rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${(item.value / maxValue) * 100}%` }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              className="h-full rounded-full"
              style={{ backgroundColor: item.color || '#6366f1' }}
            />
          </div>
        </div>
      ))}
    </div>
  );
};

// Stat Card Component
const StatCard = ({ title, value, subtitle, icon: Icon, trend, trendValue, color = 'blue' }) => {
  const colors = {
    blue: 'bg-blue-500',
    green: 'bg-green-500',
    purple: 'bg-purple-500',
    orange: 'bg-orange-500',
    red: 'bg-red-500',
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm"
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-gray-500 mb-1">{title}</p>
          <p className="text-3xl font-bold text-gray-900">{value}</p>
          {subtitle && <p className="text-sm text-gray-500 mt-1">{subtitle}</p>}
        </div>
        <div className={`p-3 rounded-xl ${colors[color]} text-white`}>
          {Icon && <Icon />}
        </div>
      </div>
      {trend && (
        <div className={`flex items-center gap-1 mt-3 text-sm ${trend === 'up' ? 'text-green-600' : 'text-red-600'}`}>
          {trend === 'up' ? <TrendUpIcon /> : <TrendDownIcon />}
          <span>{trendValue}</span>
        </div>
      )}
    </motion.div>
  );
};

// Main Analytics Component
const StudentAnalytics = () => {
  const [analytics, setAnalytics] = useState(null);
  const [aiInsights, setAiInsights] = useState(null);
  const [loading, setLoading] = useState(true);
  const [insightsLoading, setInsightsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');
  const [error, setError] = useState('');

  const token = localStorage.getItem('token');

  // Fetch analytics data
  const fetchAnalytics = useCallback(async () => {
    setLoading(true);
    try {
      const [progressRes, performanceRes, attendanceRes] = await Promise.all([
        axios.get(`${API_URL}/student/progress`, {
          headers: { Authorization: `Bearer ${token}` }
        }).catch(() => ({ data: null })),
        axios.get(`${API_URL}/student/performance`, {
          headers: { Authorization: `Bearer ${token}` }
        }).catch(() => ({ data: null })),
        axios.get(`${API_URL}/student/attendance`, {
          headers: { Authorization: `Bearer ${token}` }
        }).catch(() => ({ data: null }))
      ]);

      setAnalytics({
        progress: progressRes.data || {},
        performance: performanceRes.data || {},
        attendance: attendanceRes.data || {}
      });
    } catch (err) {
      console.error('Failed to fetch analytics:', err);
      // Use fallback data
      setAnalytics({
        progress: { overallProgress: 65, coursesCompleted: 3, totalCourses: 5 },
        performance: { averageScore: 78, quizzesTaken: 12, strongAreas: ['Arrays', 'Strings'], weakAreas: ['Trees', 'Graphs'] },
        attendance: { percentage: 85, present: 34, total: 40 }
      });
    } finally {
      setLoading(false);
    }
  }, [token]);

  // Generate AI Insights
  const generateAIInsights = useCallback(async () => {
    setInsightsLoading(true);
    try {
      const response = await axios.post(
        `${API_URL}/student/ai-insights`,
        { analytics },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      if (response.data.success) {
        setAiInsights(response.data.insights);
      }
    } catch (err) {
      console.warn('AI insights failed, using fallback:', err);
      // Generate fallback insights
      const performance = analytics?.performance || {};
      const attendance = analytics?.attendance || {};
      
      setAiInsights({
        summary: `Based on your current performance, you're making good progress with an average score of ${performance.averageScore || 75}%.`,
        strengths: performance.strongAreas || ['Data Structures', 'Basic Algorithms'],
        weaknesses: performance.weakAreas || ['Advanced Topics', 'System Design'],
        recommendations: [
          'Focus more on practical coding exercises',
          'Review weak topics before upcoming exams',
          'Maintain consistent study schedule',
          'Participate in peer discussions'
        ],
        studyTips: [
          'Break complex topics into smaller chunks',
          'Use spaced repetition for better retention',
          'Practice with real-world examples'
        ]
      });
    } finally {
      setInsightsLoading(false);
    }
  }, [analytics, token]);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  useEffect(() => {
    if (analytics && !aiInsights) {
      generateAIInsights();
    }
  }, [analytics, aiInsights, generateAIInsights]);

  // Calculate derived metrics
  const getPerformanceData = () => {
    const perf = analytics?.performance || {};
    return [
      { label: 'Quiz Performance', value: perf.averageScore || 75, color: '#6366f1' },
      { label: 'Assignment Completion', value: perf.assignmentCompletion || 80, color: '#8b5cf6' },
      { label: 'Course Progress', value: analytics?.progress?.overallProgress || 65, color: '#06b6d4' },
      { label: 'Attendance', value: analytics?.attendance?.percentage || 85, color: '#10b981' }
    ];
  };

  const getSubjectPerformance = () => {
    return [
      { label: 'Data Structures', value: 85, color: '#6366f1' },
      { label: 'Algorithms', value: 78, color: '#8b5cf6' },
      { label: 'Database Systems', value: 72, color: '#06b6d4' },
      { label: 'Operating Systems', value: 68, color: '#f59e0b' },
      { label: 'Computer Networks', value: 82, color: '#10b981' }
    ];
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 p-6 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading analytics...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-3 bg-indigo-600 rounded-xl text-white">
              <ChartIcon />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Analytics & Insights</h1>
              <p className="text-gray-600">Track your academic performance and get AI-powered recommendations</p>
            </div>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="bg-white rounded-xl p-1 mb-6 inline-flex border border-gray-200">
          {['overview', 'performance', 'insights'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-6 py-2.5 rounded-lg text-sm font-medium transition-all ${
                activeTab === tab
                  ? 'bg-indigo-600 text-white'
                  : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
              }`}
            >
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </button>
          ))}
        </div>

        {/* Overview Tab */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* KPI Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <StatCard
                title="Overall Progress"
                value={`${analytics?.progress?.overallProgress || 65}%`}
                subtitle={`${analytics?.progress?.coursesCompleted || 3} of ${analytics?.progress?.totalCourses || 5} courses`}
                icon={TargetIcon}
                trend="up"
                trendValue="+5% this week"
                color="blue"
              />
              <StatCard
                title="Quiz Score"
                value={`${analytics?.performance?.averageScore || 78}%`}
                subtitle={`${analytics?.performance?.quizzesTaken || 12} quizzes taken`}
                icon={StarIcon}
                trend="up"
                trendValue="+3% improvement"
                color="purple"
              />
              <StatCard
                title="Attendance"
                value={`${analytics?.attendance?.percentage || 85}%`}
                subtitle={`${analytics?.attendance?.present || 34}/${analytics?.attendance?.total || 40} classes`}
                icon={TargetIcon}
                color="green"
              />
              <StatCard
                title="Certificates"
                value={analytics?.certificates?.count || 2}
                subtitle="Earned this semester"
                icon={StarIcon}
                color="orange"
              />
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Performance Overview */}
              <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
                <h3 className="text-lg font-semibold text-gray-900 mb-6">Performance Overview</h3>
                <BarChart data={getPerformanceData()} />
              </div>

              {/* Subject Performance */}
              <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
                <h3 className="text-lg font-semibold text-gray-900 mb-6">Subject Performance</h3>
                <BarChart data={getSubjectPerformance()} />
              </div>
            </div>

            {/* Progress Rings */}
            <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
              <h3 className="text-lg font-semibold text-gray-900 mb-6">Learning Milestones</h3>
              <div className="flex flex-wrap justify-around gap-8">
                <div className="text-center">
                  <ProgressRing progress={analytics?.progress?.overallProgress || 65} color="#6366f1" />
                  <p className="mt-3 text-sm font-medium text-gray-700">Course Completion</p>
                </div>
                <div className="text-center">
                  <ProgressRing progress={analytics?.performance?.averageScore || 78} color="#8b5cf6" />
                  <p className="mt-3 text-sm font-medium text-gray-700">Quiz Performance</p>
                </div>
                <div className="text-center">
                  <ProgressRing progress={analytics?.attendance?.percentage || 85} color="#10b981" />
                  <p className="mt-3 text-sm font-medium text-gray-700">Attendance Rate</p>
                </div>
                <div className="text-center">
                  <ProgressRing progress={80} color="#f59e0b" />
                  <p className="mt-3 text-sm font-medium text-gray-700">Assignment Score</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Performance Tab */}
        {activeTab === 'performance' && (
          <div className="space-y-6">
            {/* Strengths & Weaknesses */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
                <div className="flex items-center gap-2 mb-4">
                  <div className="p-2 bg-green-100 rounded-lg">
                    <TrendUpIcon className="text-green-600" />
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900">Strong Areas</h3>
                </div>
                <div className="space-y-3">
                  {(aiInsights?.strengths || ['Arrays & Strings', 'Basic Data Structures', 'SQL Queries']).map((area, idx) => (
                    <div key={idx} className="flex items-center gap-3 p-3 bg-green-50 rounded-lg">
                      <div className="w-2 h-2 bg-green-500 rounded-full" />
                      <span className="text-gray-800 font-medium">{area}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
                <div className="flex items-center gap-2 mb-4">
                  <div className="p-2 bg-orange-100 rounded-lg">
                    <AlertIcon className="text-orange-600" />
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900">Areas to Improve</h3>
                </div>
                <div className="space-y-3">
                  {(aiInsights?.weaknesses || ['Trees & Graphs', 'Dynamic Programming', 'System Design']).map((area, idx) => (
                    <div key={idx} className="flex items-center gap-3 p-3 bg-orange-50 rounded-lg">
                      <div className="w-2 h-2 bg-orange-500 rounded-full" />
                      <span className="text-gray-800 font-medium">{area}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Weekly Activity */}
            <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
              <h3 className="text-lg font-semibold text-gray-900 mb-6">Weekly Study Activity</h3>
              <div className="flex items-end justify-between gap-2 h-48">
                {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day, idx) => {
                  const height = [60, 80, 45, 90, 70, 30, 50][idx];
                  return (
                    <div key={day} className="flex-1 flex flex-col items-center gap-2">
                      <motion.div
                        initial={{ height: 0 }}
                        animate={{ height: `${height}%` }}
                        transition={{ duration: 0.5, delay: idx * 0.1 }}
                        className="w-full bg-indigo-500 rounded-t-lg min-h-4"
                        style={{ maxHeight: `${height}%` }}
                      />
                      <span className="text-xs text-gray-500 font-medium">{day}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Recent Quiz Scores */}
            <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Quiz Scores</h3>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-200">
                      <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Quiz</th>
                      <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Subject</th>
                      <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Score</th>
                      <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {[
                      { name: 'Arrays Quiz', subject: 'Data Structures', score: 85, date: '2025-12-18' },
                      { name: 'SQL Basics', subject: 'Database Systems', score: 92, date: '2025-12-15' },
                      { name: 'Process Management', subject: 'Operating Systems', score: 78, date: '2025-12-12' },
                    ].map((quiz, idx) => (
                      <tr key={idx} className="hover:bg-gray-50">
                        <td className="py-3 px-4 text-sm text-gray-900">{quiz.name}</td>
                        <td className="py-3 px-4 text-sm text-gray-600">{quiz.subject}</td>
                        <td className="py-3 px-4">
                          <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                            quiz.score >= 80 ? 'bg-green-100 text-green-700' :
                            quiz.score >= 60 ? 'bg-yellow-100 text-yellow-700' :
                            'bg-red-100 text-red-700'
                          }`}>
                            {quiz.score}%
                          </span>
                        </td>
                        <td className="py-3 px-4 text-sm text-gray-600">{quiz.date}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Insights Tab */}
        {activeTab === 'insights' && (
          <div className="space-y-6">
            {/* AI Summary */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-gradient-to-br from-indigo-600 to-purple-600 rounded-xl p-6 text-white"
            >
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 bg-white/20 rounded-lg">
                  <BrainIcon />
                </div>
                <h3 className="text-lg font-semibold">AI-Powered Insights</h3>
              </div>
              {insightsLoading ? (
                <div className="flex items-center gap-3">
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Analyzing your performance...</span>
                </div>
              ) : (
                <p className="text-indigo-100 leading-relaxed">
                  {aiInsights?.summary || 'Based on your performance data, you are making steady progress. Focus on practicing weak areas and maintain your current study schedule.'}
                </p>
              )}
            </motion.div>

            {/* Recommendations */}
            <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Personalized Recommendations</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {(aiInsights?.recommendations || [
                  'Focus more on Trees and Graphs - practice at least 3 problems daily',
                  'Review Dynamic Programming concepts before the upcoming exam',
                  'Improve attendance to maintain eligibility for end-term exams',
                  'Complete pending assignments to boost overall performance'
                ]).map((rec, idx) => (
                  <motion.div
                    key={idx}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.1 }}
                    className="flex items-start gap-3 p-4 bg-gray-50 rounded-xl"
                  >
                    <div className="w-8 h-8 bg-indigo-100 rounded-full flex items-center justify-center flex-shrink-0">
                      <span className="text-indigo-600 font-bold text-sm">{idx + 1}</span>
                    </div>
                    <p className="text-gray-700 text-sm">{rec}</p>
                  </motion.div>
                ))}
              </div>
            </div>

            {/* Study Tips */}
            <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Study Tips for You</h3>
              <div className="space-y-3">
                {(aiInsights?.studyTips || [
                  'Use active recall technique - test yourself regularly on concepts',
                  'Apply spaced repetition for topics you find difficult',
                  'Take breaks every 45-50 minutes to maintain focus',
                  'Teach concepts to peers - it reinforces your understanding'
                ]).map((tip, idx) => (
                  <div key={idx} className="flex items-center gap-3 p-3 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
                    <div className="w-2 h-2 bg-indigo-500 rounded-full" />
                    <span className="text-gray-700">{tip}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Refresh Button */}
            <div className="text-center">
              <button
                onClick={generateAIInsights}
                disabled={insightsLoading}
                className="px-6 py-3 bg-indigo-600 text-white rounded-xl font-medium hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 mx-auto"
              >
                {insightsLoading ? (
                  <>
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <BrainIcon />
                    Refresh AI Insights
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default StudentAnalytics;
