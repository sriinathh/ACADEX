import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaVideo, FaClipboardCheck, FaFilePdf, FaClock } from 'react-icons/fa';
import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

export default function CoursesPage() {
  const navigate = useNavigate();
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchCourses = async () => {
      try {
        const token = localStorage.getItem('token');
        const headers = { Authorization: `Bearer ${token}` };
        const res = await axios.get(`${API_URL}/student/courses`, { headers });
        setCourses(res.data || []);
      } catch (err) {
        console.error('Error fetching courses:', err?.response || err?.message || err);
      } finally {
        setLoading(false);
      }
    };

    fetchCourses();
  }, []);

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      <main className="max-w-7xl mx-auto px-4 py-8 pt-20">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold">My Courses</h1>
          <p className="text-sm text-gray-600">View course details, quizzes and materials</p>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-36 bg-white rounded-2xl shadow-md animate-pulse" />
            ))}
          </div>
        ) : courses.length === 0 ? (
          <div className="text-center py-20 text-gray-500">
            <p className="text-lg">No courses found</p>
            <p className="text-sm mt-2">Contact your administrator to enroll in courses.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {courses.map((course, idx) => (
              <div
                key={course._id || course.id || idx}
                className="bg-white border border-gray-200 rounded-2xl p-6 shadow-md hover:shadow-lg transition-all cursor-pointer"
                onClick={() => navigate(`/student/course/${course.id || course._id}`)}
              >
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">{course.name}</h3>
                    <p className="text-sm text-gray-600">{course.code}</p>
                  </div>
                  <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-semibold">
                    {course.credits} Credits
                  </span>
                </div>

                <div className="mb-3 text-sm text-gray-700 flex items-center gap-4">
                  <div className="flex items-center gap-2"><FaVideo className="text-blue-600" /> {course.videos?.length || 0} Videos</div>
                  <div className="flex items-center gap-2"><FaClipboardCheck className="text-green-600" /> {course.quizzes?.length || course.quizCount || 0} Quizzes</div>
                  <div className="flex items-center gap-2"><FaFilePdf className="text-red-600" /> {course.notes?.length || 0} Notes</div>
                </div>

                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-gray-600">Progress</span>
                    <span className="text-green-600">{course.progress || 0}%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-gradient-to-r from-green-600 to-blue-600 h-2 rounded-full"
                      style={{ width: `${course.progress || 0}%` }}
                    ></div>
                  </div>
                </div>

                <div className="pt-3 border-t border-gray-200 mt-4">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(`/student/course/${course.id || course._id}`);
                    }}
                    className="w-full px-4 py-2 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg text-sm font-semibold hover:shadow-md transition-all"
                  >
                    View Course Details
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
