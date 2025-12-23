import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { FaBell, FaClock, FaExclamationTriangle, FaChalkboardTeacher } from 'react-icons/fa';
import axios from 'axios';

const API_BASE = 'http://localhost:5000/api';

export default function SmartFacultyHeader({ user }) {
  const [greeting, setGreeting] = useState('');
  const [currentDate, setCurrentDate] = useState('');
  const [nextClass, setNextClass] = useState(null);
  const [atRiskCount, setAtRiskCount] = useState(0);
  const [pendingReviews, setPendingReviews] = useState(0);
  const [healthData, setHealthData] = useState(null);

  useEffect(() => {
    // Set greeting based on time
    const hour = new Date().getHours();
    if (hour < 12) setGreeting('Good Morning');
    else if (hour < 17) setGreeting('Good Afternoon');
    else setGreeting('Good Evening');

    // Set current date
    const date = new Date();
    setCurrentDate(date.toLocaleDateString('en-US', { 
      weekday: 'long', 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    }));

    fetchTeachingHealth();
    fetchNextClass();
  }, []);

  const fetchTeachingHealth = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API_BASE}/ml/teaching-health`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      setHealthData(response.data);
      setAtRiskCount(response.data.atRiskStudents || 0);
      setPendingReviews(response.data.pendingReviews || 0);
    } catch (error) {
      console.error('Error fetching teaching health:', error);
    }
  };

  const fetchNextClass = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API_BASE}/faculty/live-classes`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      // Find next upcoming class
      const now = new Date();
      const upcoming = response.data
        ?.filter(cls => new Date(cls.scheduledDate) > now)
        .sort((a, b) => new Date(a.scheduledDate) - new Date(b.scheduledDate))[0];
      
      if (upcoming) {
        setNextClass({
          title: upcoming.title,
          time: new Date(upcoming.scheduledDate)
        });
      }
    } catch (error) {
      console.error('Error fetching next class:', error);
    }
  };

  const getTimeUntil = (date) => {
    const now = new Date();
    const diff = date - now;
    
    if (diff < 0) return 'Starting soon';
    
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    
    if (hours > 0) return `in ${hours}h ${minutes}m`;
    return `in ${minutes}m`;
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-2xl p-6 mb-6 shadow-xl"
    >
      <div className="flex justify-between items-start">
        <div className="flex-1">
          <h1 className="text-3xl font-bold mb-2">
            {greeting}, {user?.name || 'Professor'}! 👋
          </h1>
          <p className="text-blue-100 mb-4">📅 {currentDate}</p>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
            {/* Next Class */}
            {nextClass && (
              <motion.div
                whileHover={{ scale: 1.02 }}
                className="bg-white/10 backdrop-blur-sm rounded-xl p-4 border border-white/20"
              >
                <div className="flex items-center gap-2 mb-2">
                  <FaClock className="text-yellow-300" />
                  <span className="text-sm font-semibold">Next Class</span>
                </div>
                <p className="text-lg font-bold">{nextClass.title}</p>
                <p className="text-sm text-blue-100">{getTimeUntil(nextClass.time)}</p>
              </motion.div>
            )}

            {/* At-Risk Students */}
            <motion.div
              whileHover={{ scale: 1.02 }}
              className={`backdrop-blur-sm rounded-xl p-4 border ${
                atRiskCount > 5 
                  ? 'bg-red-500/20 border-red-300/30 shadow-red-500/20 shadow-lg' 
                  : 'bg-white/10 border-white/20'
              }`}
            >
              <div className="flex items-center gap-2 mb-2">
                <FaExclamationTriangle className={atRiskCount > 5 ? 'text-red-300' : 'text-yellow-300'} />
                <span className="text-sm font-semibold">At-Risk Students</span>
              </div>
              <p className="text-3xl font-bold">{atRiskCount}</p>
              <p className="text-sm text-blue-100">Need attention</p>
            </motion.div>

            {/* Pending Reviews */}
            <motion.div
              whileHover={{ scale: 1.02 }}
              className="bg-white/10 backdrop-blur-sm rounded-xl p-4 border border-white/20"
            >
              <div className="flex items-center gap-2 mb-2">
                <FaBell className="text-orange-300" />
                <span className="text-sm font-semibold">Pending Reviews</span>
              </div>
              <p className="text-3xl font-bold">{pendingReviews}</p>
              <p className="text-sm text-blue-100">Assignments to grade</p>
            </motion.div>
          </div>
        </div>

        {/* AI Health Badge */}
        {healthData && (
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.3 }}
            className={`ml-4 p-4 rounded-xl ${
              healthData.healthStatus === 'HEALTHY' 
                ? 'bg-green-500/20 border-2 border-green-300' 
                : healthData.healthStatus === 'MONITOR'
                ? 'bg-yellow-500/20 border-2 border-yellow-300'
                : 'bg-red-500/20 border-2 border-red-300'
            }`}
          >
            <div className="text-center">
              <FaChalkboardTeacher className="text-4xl mx-auto mb-2" />
              <p className="text-sm font-semibold">AI Engagement</p>
              <p className="text-3xl font-bold">{healthData.aiEngagementScore}%</p>
              <p className="text-xs mt-1 capitalize">{healthData.healthStatus?.toLowerCase()}</p>
            </div>
          </motion.div>
        )}
      </div>
    </motion.div>
  );
}
