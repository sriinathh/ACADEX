import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FaSearch, FaFilter, FaUserGraduate, FaChartLine, FaExclamationTriangle, FaTimes } from 'react-icons/fa';
import axios from 'axios';

const API_BASE = 'http://localhost:5000/api';

export default function StudentRiskMonitor({ courseId }) {
  const [students, setStudents] = useState([]);
  const [predictions, setPredictions] = useState({});
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterRisk, setFilterRisk] = useState('ALL');
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    if (courseId) {
      fetchStudentRiskData();
    }
  }, [courseId]);

  const fetchStudentRiskData = async () => {
    try {
      const token = localStorage.getItem('token');
      
      // Trigger ML predictions for the course
      await axios.post(`${API_BASE}/ml/predict/course/${courseId}`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      // Fetch updated predictions
      const response = await axios.get(`${API_BASE}/faculty/courses/${courseId}/students`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      setStudents(response.data || []);
      
      // Fetch ML predictions for each student
      const predictionPromises = (response.data || []).map(student =>
        axios.get(`${API_BASE}/ml/predict/student/${student._id}/course/${courseId}`, {
          headers: { Authorization: `Bearer ${token}` }
        }).catch(e => null)
      );
      
      const predictionResults = await Promise.all(predictionPromises);
      const predictionsMap = {};
      
      predictionResults.forEach((result, index) => {
        if (result && result.data) {
          predictionsMap[response.data[index]._id] = result.data;
        }
      });
      
      setPredictions(predictionsMap);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching student risk data:', error);
      setLoading(false);
    }
  };

  const getRiskBadge = (riskLevel) => {
    switch (riskLevel) {
      case 'HIGH':
        return (
          <span className="px-3 py-1 bg-red-500 text-white rounded-full text-xs font-bold flex items-center gap-1">
            🔴 HIGH RISK
          </span>
        );
      case 'MEDIUM':
        return (
          <span className="px-3 py-1 bg-yellow-500 text-white rounded-full text-xs font-bold flex items-center gap-1">
            🟡 MEDIUM RISK
          </span>
        );
      case 'LOW':
        return (
          <span className="px-3 py-1 bg-green-500 text-white rounded-full text-xs font-bold flex items-center gap-1">
            🟢 LOW RISK
          </span>
        );
      default:
        return (
          <span className="px-3 py-1 bg-gray-400 text-white rounded-full text-xs font-bold">
            No Data
          </span>
        );
    }
  };

  const filteredStudents = students.filter(student => {
    const prediction = predictions[student._id];
    const matchesSearch = student.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         student.rollNo?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesFilter = filterRisk === 'ALL' || prediction?.riskLevel === filterRisk;
    return matchesSearch && matchesFilter;
  });

  const riskCounts = {
    HIGH: Object.values(predictions).filter(p => p.riskLevel === 'HIGH').length,
    MEDIUM: Object.values(predictions).filter(p => p.riskLevel === 'MEDIUM').length,
    LOW: Object.values(predictions).filter(p => p.riskLevel === 'LOW').length
  };

  if (loading) {
    return (
      <div className="bg-white rounded-2xl shadow-lg p-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/3 mb-4"></div>
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-20 bg-gray-200 rounded-xl"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-2xl shadow-lg p-6"
      >
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
              <FaUserGraduate className="text-blue-600" />
              Student Risk Monitor
            </h2>
            <p className="text-sm text-gray-600 mt-1">AI-powered student performance predictions</p>
          </div>
          <div className="flex gap-2">
            <div className="px-3 py-1 bg-red-100 text-red-700 rounded-lg text-sm font-semibold">
              🔴 {riskCounts.HIGH}
            </div>
            <div className="px-3 py-1 bg-yellow-100 text-yellow-700 rounded-lg text-sm font-semibold">
              🟡 {riskCounts.MEDIUM}
            </div>
            <div className="px-3 py-1 bg-green-100 text-green-700 rounded-lg text-sm font-semibold">
              🟢 {riskCounts.LOW}
            </div>
          </div>
        </div>

        {/* Search and Filter */}
        <div className="flex gap-4 mb-6">
          <div className="flex-1 relative">
            <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search students..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <select
            value={filterRisk}
            onChange={(e) => setFilterRisk(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="ALL">All Students</option>
            <option value="HIGH">High Risk Only</option>
            <option value="MEDIUM">Medium Risk Only</option>
            <option value="LOW">Low Risk Only</option>
          </select>
        </div>

        {/* Students List */}
        <div className="space-y-3 max-h-96 overflow-y-auto">
          {filteredStudents.map((student, index) => {
            const prediction = predictions[student._id];
            return (
              <motion.div
                key={student._id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.05 }}
                whileHover={{ scale: 1.02, x: 5 }}
                onClick={() => {
                  setSelectedStudent({ ...student, prediction });
                  setShowModal(true);
                }}
                className="border border-gray-200 rounded-xl p-4 cursor-pointer hover:shadow-md transition-all"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4 flex-1">
                    <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-500 rounded-full flex items-center justify-center text-white font-bold text-lg">
                      {student.name?.charAt(0).toUpperCase()}
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-gray-800">{student.name}</h3>
                      <p className="text-sm text-gray-600">{student.rollNo}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    {prediction && (
                      <>
                        <div className="text-center">
                          <p className="text-2xl font-bold text-blue-600">{Math.round(prediction.predictedScore)}</p>
                          <p className="text-xs text-gray-600">Predicted</p>
                        </div>
                        <div className="text-center">
                          <p className="text-2xl font-bold text-green-600">{Math.round(student.attendance || 75)}%</p>
                          <p className="text-xs text-gray-600">Attendance</p>
                        </div>
                      </>
                    )}
                    {getRiskBadge(prediction?.riskLevel)}
                  </div>
                </div>

                {prediction?.interventionRequired && (
                  <div className="mt-3 p-2 bg-orange-50 border border-orange-200 rounded-lg flex items-center gap-2">
                    <FaExclamationTriangle className="text-orange-500" />
                    <p className="text-sm text-orange-700">{prediction.interventionSuggestion}</p>
                  </div>
                )}
              </motion.div>
            );
          })}

          {filteredStudents.length === 0 && (
            <div className="text-center py-12">
              <FaUserGraduate className="text-6xl text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500">No students found</p>
            </div>
          )}
        </div>
      </motion.div>

      {/* Student Detail Modal */}
      <AnimatePresence>
        {showModal && selectedStudent && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setShowModal(false)}
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-2xl p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto"
            >
              <div className="flex justify-between items-start mb-6">
                <div>
                  <h2 className="text-2xl font-bold text-gray-800">{selectedStudent.name}</h2>
                  <p className="text-gray-600">{selectedStudent.rollNo}</p>
                </div>
                <button
                  onClick={() => setShowModal(false)}
                  className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                >
                  <FaTimes className="text-gray-600" />
                </button>
              </div>

              {selectedStudent.prediction && (
                <>
                  <div className="grid grid-cols-2 gap-4 mb-6">
                    <div className="bg-blue-50 rounded-xl p-4">
                      <p className="text-sm text-gray-600 mb-1">Predicted Score</p>
                      <p className="text-3xl font-bold text-blue-600">
                        {Math.round(selectedStudent.prediction.predictedScore)}/100
                      </p>
                    </div>
                    <div className="bg-purple-50 rounded-xl p-4">
                      <p className="text-sm text-gray-600 mb-1">Risk Level</p>
                      <div className="mt-2">
                        {getRiskBadge(selectedStudent.prediction.riskLevel)}
                      </div>
                    </div>
                  </div>

                  <div className="mb-6">
                    <h3 className="font-semibold text-gray-800 mb-3">Top Factors</h3>
                    <div className="space-y-2">
                      {selectedStudent.prediction.topFactors?.slice(0, 5).map((factor, i) => (
                        <div key={i} className="flex items-center gap-3">
                          <div className="flex-1">
                            <div className="flex justify-between mb-1">
                              <span className="text-sm font-medium capitalize">{factor.feature}</span>
                              <span className="text-sm text-gray-600">{Math.round(factor.importance * 100)}%</span>
                            </div>
                            <div className="w-full bg-gray-200 rounded-full h-2">
                              <div
                                className="bg-blue-600 h-2 rounded-full"
                                style={{ width: `${factor.importance * 100}%` }}
                              />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h3 className="font-semibold text-gray-800 mb-3">AI Recommendations</h3>
                    <div className="space-y-2">
                      {selectedStudent.prediction.recommendations?.map((rec, i) => (
                        <div key={i} className="flex items-start gap-2 p-3 bg-gray-50 rounded-lg">
                          <span className="text-blue-600 font-bold">{i + 1}.</span>
                          <p className="text-gray-700">{rec}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
