import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FaBrain, FaExclamationTriangle, FaLightbulb, FaTrophy, FaInfoCircle } from 'react-icons/fa';
import axios from 'axios';

const API_BASE = 'http://localhost:5000/api';

export default function AITeachingInsights() {
  const [insights, setInsights] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchInsights();
    const interval = setInterval(fetchInsights, 120000); // Refresh every 2 minutes
    return () => clearInterval(interval);
  }, []);

  const fetchInsights = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API_BASE}/ml/insights/faculty`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      setInsights(response.data.insights || []);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching insights:', error);
      setLoading(false);
    }
  };

  const getInsightIcon = (type) => {
    switch (type) {
      case 'WARNING':
        return <FaExclamationTriangle className="text-red-500" />;
      case 'SUGGESTION':
        return <FaLightbulb className="text-yellow-500" />;
      case 'ACHIEVEMENT':
        return <FaTrophy className="text-green-500" />;
      default:
        return <FaInfoCircle className="text-blue-500" />;
    }
  };

  const getInsightColor = (type, priority) => {
    if (priority >= 5) return 'border-red-500 bg-red-50';
    if (priority >= 4) return 'border-orange-500 bg-orange-50';
    if (priority >= 3) return 'border-yellow-500 bg-yellow-50';
    return 'border-blue-500 bg-blue-50';
  };

  if (loading) {
    return (
      <div className="bg-white rounded-2xl shadow-lg p-6 mb-6">
        <div className="flex items-center gap-3 mb-4">
          <FaBrain className="text-3xl text-purple-600 animate-pulse" />
          <h2 className="text-2xl font-bold text-gray-800">AI Teaching Insights</h2>
        </div>
        <div className="space-y-3">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="animate-pulse">
              <div className="h-20 bg-gray-200 rounded-xl"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-2xl shadow-lg p-6 mb-6"
    >
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <motion.div
            animate={{ rotate: [0, 10, -10, 0] }}
            transition={{ duration: 2, repeat: Infinity, repeatDelay: 3 }}
          >
            <FaBrain className="text-3xl text-purple-600" />
          </motion.div>
          <div>
            <h2 className="text-2xl font-bold text-gray-800">AI Teaching Insights</h2>
            <p className="text-sm text-gray-600">ML-powered recommendations for better teaching</p>
          </div>
        </div>
        <div className="px-3 py-1 bg-purple-100 text-purple-700 rounded-full text-sm font-semibold">
          {insights.length} Active
        </div>
      </div>

      <AnimatePresence>
        {insights.length === 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-12"
          >
            <FaBrain className="text-6xl text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500">No insights available yet</p>
            <p className="text-sm text-gray-400 mt-2">AI will analyze your teaching data soon</p>
          </motion.div>
        ) : (
          <div className="space-y-4">
            {insights.slice(0, 10).map((insight, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.1 }}
                whileHover={{ scale: 1.02, x: 5 }}
                className={`border-l-4 ${getInsightColor(insight.type, insight.priority)} rounded-r-xl p-4 cursor-pointer transition-shadow hover:shadow-md`}
              >
                <div className="flex items-start gap-4">
                  <div className="flex-shrink-0 text-2xl">
                    {getInsightIcon(insight.type)}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-bold uppercase tracking-wide text-gray-600">
                        {insight.type}
                      </span>
                      {insight.priority >= 4 && (
                        <span className="px-2 py-0.5 bg-red-500 text-white text-xs rounded-full">
                          High Priority
                        </span>
                      )}
                    </div>
                    <p className="text-gray-800 font-medium mb-2">{insight.message}</p>
                    
                    {insight.affectedStudents && insight.affectedStudents.length > 0 && (
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <span className="font-semibold">{insight.affectedStudents.length}</span>
                        <span>student{insight.affectedStudents.length > 1 ? 's' : ''} affected</span>
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </AnimatePresence>

      {insights.length > 10 && (
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          className="mt-4 w-full py-2 bg-gradient-to-r from-purple-600 to-blue-600 text-white rounded-xl font-semibold hover:shadow-lg transition-shadow"
        >
          View All {insights.length} Insights
        </motion.button>
      )}
    </motion.div>
  );
}
