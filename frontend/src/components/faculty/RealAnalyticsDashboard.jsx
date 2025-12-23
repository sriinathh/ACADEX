import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  FaUsers, FaBook, FaClipboardCheck, FaTasks, FaExclamationTriangle,
  FaChartLine, FaArrowUp, FaArrowDown, FaSync
} from 'react-icons/fa';
import { facultyAPI } from '../../api/facultyApi';

// Simple bar chart component
const SimpleBarChart = ({ data, dataKey, labelKey, color = 'blue' }) => {
  const maxValue = Math.max(...data.map(d => d[dataKey] || 0), 1);
  
  return (
    <div className="flex items-end gap-2 h-32">
      {data.map((item, idx) => (
        <div key={idx} className="flex-1 flex flex-col items-center gap-1">
          <div className="w-full flex flex-col items-center justify-end h-24">
            <motion.div
              initial={{ height: 0 }}
              animate={{ height: `${((item[dataKey] || 0) / maxValue) * 100}%` }}
              transition={{ duration: 0.5, delay: idx * 0.1 }}
              className={`w-full bg-${color}-500 rounded-t-sm min-h-[4px]`}
              style={{ backgroundColor: color === 'blue' ? '#3B82F6' : color === 'green' ? '#10B981' : '#8B5CF6' }}
            />
          </div>
          <span className="text-xs text-gray-500 truncate w-full text-center">
            {item[labelKey]}
          </span>
          <span className="text-xs font-medium text-gray-700">
            {item[dataKey]}%
          </span>
        </div>
      ))}
    </div>
  );
};

export default function RealAnalyticsDashboard() {
  const [loading, setLoading] = useState(true);
  const [analytics, setAnalytics] = useState(null);
  const [error, setError] = useState(null);
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [courseAnalytics, setCourseAnalytics] = useState(null);

  const fetchDashboardAnalytics = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await facultyAPI.getAnalyticsDashboard();
      setAnalytics(response.data);
    } catch (err) {
      console.error('Error fetching analytics:', err);
      setError('Failed to load analytics data');
    } finally {
      setLoading(false);
    }
  };

  const fetchCourseAnalytics = async (courseId) => {
    try {
      const response = await facultyAPI.getCourseAnalytics(courseId);
      setCourseAnalytics(response.data);
    } catch (err) {
      console.error('Error fetching course analytics:', err);
    }
  };

  useEffect(() => {
    fetchDashboardAnalytics();
  }, []);

  useEffect(() => {
    if (selectedCourse) {
      fetchCourseAnalytics(selectedCourse);
    } else {
      setCourseAnalytics(null);
    }
  }, [selectedCourse]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading analytics...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-center">
        <FaExclamationTriangle className="text-4xl text-red-500 mx-auto mb-3" />
        <p className="text-red-700">{error}</p>
        <button
          onClick={fetchDashboardAnalytics}
          className="mt-4 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Analytics Dashboard</h2>
          <p className="text-gray-600 mt-1">Real-time insights from your courses</p>
        </div>
        <button
          onClick={fetchDashboardAnalytics}
          className="flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200"
        >
          <FaSync /> Refresh
        </button>
      </div>

      {/* Overview Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-xl p-4 shadow-sm border border-gray-200"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
              <FaBook className="text-blue-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{analytics?.overview?.totalCourses || 0}</p>
              <p className="text-xs text-gray-500">Courses</p>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-white rounded-xl p-4 shadow-sm border border-gray-200"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
              <FaUsers className="text-green-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{analytics?.overview?.totalStudents || 0}</p>
              <p className="text-xs text-gray-500">Students</p>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-white rounded-xl p-4 shadow-sm border border-gray-200"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
              <FaClipboardCheck className="text-purple-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{analytics?.overview?.avgAttendance || 0}%</p>
              <p className="text-xs text-gray-500">Avg Attendance</p>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-white rounded-xl p-4 shadow-sm border border-gray-200"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center">
              <FaTasks className="text-orange-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{analytics?.overview?.totalAssignments || 0}</p>
              <p className="text-xs text-gray-500">Assignments</p>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="bg-white rounded-xl p-4 shadow-sm border border-gray-200"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-yellow-100 rounded-lg flex items-center justify-center">
              <FaChartLine className="text-yellow-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{analytics?.overview?.avgGrade || 0}</p>
              <p className="text-xs text-gray-500">Avg Grade</p>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="bg-white rounded-xl p-4 shadow-sm border border-gray-200"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center">
              <FaExclamationTriangle className="text-red-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{analytics?.overview?.pendingGrading || 0}</p>
              <p className="text-xs text-gray-500">To Grade</p>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Attendance Trend */}
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Attendance Trend (Last 7 Days)</h3>
          {analytics?.attendanceTrend?.length > 0 ? (
            <SimpleBarChart
              data={analytics.attendanceTrend}
              dataKey="attendance"
              labelKey="day"
              color="blue"
            />
          ) : (
            <p className="text-gray-500 text-center py-8">No attendance data available</p>
          )}
        </div>

        {/* Submission Stats */}
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Submission Statistics</h3>
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-green-50 rounded-lg p-4 text-center">
              <p className="text-3xl font-bold text-green-600">{analytics?.submissionStats?.graded || 0}</p>
              <p className="text-sm text-gray-600">Graded</p>
            </div>
            <div className="bg-yellow-50 rounded-lg p-4 text-center">
              <p className="text-3xl font-bold text-yellow-600">{analytics?.submissionStats?.pending || 0}</p>
              <p className="text-sm text-gray-600">Pending</p>
            </div>
            <div className="bg-red-50 rounded-lg p-4 text-center">
              <p className="text-3xl font-bold text-red-600">{analytics?.submissionStats?.late || 0}</p>
              <p className="text-sm text-gray-600">Late</p>
            </div>
            <div className="bg-blue-50 rounded-lg p-4 text-center">
              <p className="text-3xl font-bold text-blue-600">{analytics?.submissionStats?.total || 0}</p>
              <p className="text-sm text-gray-600">Total</p>
            </div>
          </div>
        </div>
      </div>

      {/* Course Performance Table */}
      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Course Performance</h3>
        {analytics?.coursePerformance?.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700">Course</th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-gray-700">Students</th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-gray-700">Classes</th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-gray-700">Avg Attendance</th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-gray-700">Assignments</th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-gray-700">Submission Rate</th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-gray-700">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {analytics.coursePerformance.map((course, idx) => (
                  <tr key={course.courseId || idx} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <p className="font-medium text-gray-900">{course.courseName}</p>
                    </td>
                    <td className="px-4 py-3 text-center text-gray-600">{course.studentCount}</td>
                    <td className="px-4 py-3 text-center text-gray-600">{course.totalClasses}</td>
                    <td className="px-4 py-3 text-center">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        course.avgAttendance >= 75 ? 'bg-green-100 text-green-700' :
                        course.avgAttendance >= 50 ? 'bg-yellow-100 text-yellow-700' :
                        'bg-red-100 text-red-700'
                      }`}>
                        {course.avgAttendance}%
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center text-gray-600">{course.totalAssignments}</td>
                    <td className="px-4 py-3 text-center">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        course.submissionRate >= 80 ? 'bg-green-100 text-green-700' :
                        course.submissionRate >= 50 ? 'bg-yellow-100 text-yellow-700' :
                        'bg-red-100 text-red-700'
                      }`}>
                        {course.submissionRate}%
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <button
                        onClick={() => setSelectedCourse(selectedCourse === course.courseId ? null : course.courseId)}
                        className="text-sm text-blue-600 hover:underline"
                      >
                        {selectedCourse === course.courseId ? 'Hide Details' : 'View Details'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-gray-500 text-center py-8">No course data available</p>
        )}
      </div>

      {/* Course Details Panel */}
      {courseAnalytics && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          className="bg-blue-50 rounded-xl p-6 border border-blue-200"
        >
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            {courseAnalytics.course?.title} - Detailed Analytics
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Top Performers */}
            <div className="bg-white rounded-lg p-4">
              <h4 className="font-medium text-gray-700 mb-3">Top Performers</h4>
              <div className="space-y-2">
                {courseAnalytics.topPerformers?.slice(0, 5).map((student, idx) => (
                  <div key={student._id || idx} className="flex items-center justify-between p-2 bg-green-50 rounded">
                    <span className="text-sm text-gray-900">{student.name}</span>
                    <span className="text-sm font-medium text-green-600">{student.percentage}%</span>
                  </div>
                ))}
                {(!courseAnalytics.topPerformers || courseAnalytics.topPerformers.length === 0) && (
                  <p className="text-gray-500 text-sm">No data available</p>
                )}
              </div>
            </div>

            {/* Defaulters */}
            <div className="bg-white rounded-lg p-4">
              <h4 className="font-medium text-gray-700 mb-3">At-Risk Students (Attendance &lt; 75%)</h4>
              <div className="space-y-2 max-h-40 overflow-y-auto">
                {courseAnalytics.defaulters?.slice(0, 5).map((item, idx) => (
                  <div key={item.student?._id || idx} className="flex items-center justify-between p-2 bg-red-50 rounded">
                    <span className="text-sm text-gray-900">{item.student?.name}</span>
                    <span className="text-sm font-medium text-red-600">{item.attendance}%</span>
                  </div>
                ))}
                {(!courseAnalytics.defaulters || courseAnalytics.defaulters.length === 0) && (
                  <p className="text-gray-500 text-sm">No at-risk students</p>
                )}
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {/* At-Risk Students Global */}
      {analytics?.atRiskStudents?.length > 0 && (
        <div className="bg-red-50 rounded-xl p-6 border border-red-200">
          <h3 className="text-lg font-semibold text-red-800 mb-4 flex items-center gap-2">
            <FaExclamationTriangle /> At-Risk Students (Low Attendance)
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {analytics.atRiskStudents.slice(0, 6).map((item, idx) => (
              <div key={idx} className="bg-white rounded-lg p-4 shadow-sm">
                <p className="font-medium text-gray-900">{item.student?.name}</p>
                <p className="text-sm text-gray-500">{item.student?.rollNo}</p>
                <p className="text-sm text-gray-600 mt-1">Course: {item.courseName}</p>
                <div className="mt-2 flex items-center justify-between">
                  <span className="text-xs text-gray-500">Attendance</span>
                  <span className="text-sm font-bold text-red-600">{item.attendance}%</span>
                </div>
                <div className="mt-1 w-full bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-red-500 h-2 rounded-full"
                    style={{ width: `${item.attendance}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
