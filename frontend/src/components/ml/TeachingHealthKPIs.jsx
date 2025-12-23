import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { FaUsers, FaBook, FaClipboardCheck, FaChartLine, FaBrain, FaExclamationCircle } from 'react-icons/fa';
import axios from 'axios';

const API_BASE = 'http://localhost:5000/api';

export default function TeachingHealthKPIs() {
  const [kpis, setKpis] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchKPIs();
    const interval = setInterval(fetchKPIs, 60000); // Refresh every minute
    return () => clearInterval(interval);
  }, []);

  const fetchKPIs = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API_BASE}/ml/teaching-health`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setKpis(response.data);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching KPIs:', error);
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="bg-white rounded-xl p-6 animate-pulse">
            <div className="h-8 bg-gray-200 rounded mb-4"></div>
            <div className="h-12 bg-gray-200 rounded"></div>
          </div>
        ))}
      </div>
    );
  }

  const kpiCards = [
    {
      id: 'students',
      label: 'Students Taught',
      value: kpis?.totalStudents || 0,
      icon: FaUsers,
      color: 'blue',
      bgGradient: 'from-blue-500 to-blue-600'
    },
    {
      id: 'courses',
      label: 'Active Courses',
      value: kpis?.totalCourses || 0,
      icon: FaBook,
      color: 'purple',
      bgGradient: 'from-purple-500 to-purple-600'
    },
    {
      id: 'reviews',
      label: 'Pending Reviews',
      value: kpis?.pendingReviews || 0,
      icon: FaClipboardCheck,
      color: kpis?.pendingReviews > 10 ? 'red' : 'orange',
      bgGradient: kpis?.pendingReviews > 10 ? 'from-red-500 to-red-600' : 'from-orange-500 to-orange-600',
      highlight: kpis?.pendingReviews > 10
    },
    {
      id: 'attendance',
      label: 'Avg Attendance',
      value: `${kpis?.avgAttendance || 0}%`,
      icon: FaChartLine,
      color: kpis?.avgAttendance < 70 ? 'red' : 'green',
      bgGradient: kpis?.avgAttendance < 70 ? 'from-red-500 to-red-600' : 'from-green-500 to-green-600',
      highlight: kpis?.avgAttendance < 70
    },
    {
      id: 'ai-engagement',
      label: 'AI Engagement Score',
      value: `${kpis?.aiEngagementScore || 0}%`,
      icon: FaBrain,
      color: 'indigo',
      bgGradient: 'from-indigo-500 to-indigo-600',
      badge: 'AI'
    }
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
      {kpiCards.map((kpi, index) => (
        <motion.div
          key={kpi.id}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.1 }}
          whileHover={{ scale: 1.05 }}
          className={`relative bg-gradient-to-br ${kpi.bgGradient} text-white rounded-xl p-6 shadow-lg overflow-hidden ${
            kpi.highlight ? 'animate-pulse ring-4 ring-red-300' : ''
          }`}
        >
          {/* Background Icon */}
          <div className="absolute top-0 right-0 opacity-10">
            <kpi.icon className="text-9xl transform translate-x-6 -translate-y-6" />
          </div>

          {/* Badge */}
          {kpi.badge && (
            <div className="absolute top-2 right-2 bg-white/20 backdrop-blur-sm px-2 py-1 rounded-full text-xs font-bold">
              {kpi.badge}
            </div>
          )}

          {/* Warning Icon */}
          {kpi.highlight && (
            <div className="absolute top-2 left-2">
              <FaExclamationCircle className="text-yellow-300 text-xl animate-bounce" />
            </div>
          )}

          {/* Content */}
          <div className="relative z-10">
            <div className="flex items-center gap-2 mb-3">
              <kpi.icon className="text-2xl" />
              <p className="text-sm font-semibold opacity-90">{kpi.label}</p>
            </div>
            <p className="text-4xl font-bold">{kpi.value}</p>
          </div>

          {/* Shine Effect */}
          <motion.div
            className="absolute inset-0 bg-gradient-to-r from-transparent via-white to-transparent opacity-0"
            animate={{ 
              x: ['-100%', '200%'],
              opacity: [0, 0.3, 0]
            }}
            transition={{ 
              duration: 2, 
              repeat: Infinity, 
              repeatDelay: 5 
            }}
          />
        </motion.div>
      ))}
    </div>
  );
}
