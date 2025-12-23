import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { FaBook, FaVideo, FaFilePdf, FaClipboardCheck, FaArrowLeft, FaCertificate, FaClock, FaTrophy } from 'react-icons/fa';
import axios from 'axios';
import QuizTaker from './QuizTaker';

const API_URL = process.env.REACT_APP_API_URL || "http://localhost:5000/api";

export default function CoursePage() {
  const { courseId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [coursesList, setCoursesList] = useState([]);
  const [course, setCourse] = useState(null);
  const [quizzes, setQuizzes] = useState([]);
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeQuiz, setActiveQuiz] = useState(null);

  useEffect(() => {
    fetchCourseData();
    if (!courseId) {
      fetchCoursesList();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [courseId]);

  const fetchCoursesList = async () => {
    try {
      const token = localStorage.getItem('token');
      const headers = { Authorization: `Bearer ${token}` };
      const res = await axios.get(`${API_URL}/student/courses`, { headers });
      setCoursesList(res.data || []);
    } catch (err) {
      console.error('Error fetching courses list:', err);
    }
  };

  const fetchCourseData = async () => {
    try {
      const token = localStorage.getItem('token');
      const headers = { Authorization: `Bearer ${token}` };

      if (!courseId) return;

      const [courseRes, quizzesRes] = await Promise.allSettled([
        axios.get(`${API_URL}/student/courses/${courseId}`, { headers }),
        axios.get(`${API_URL}/quiz/course/${courseId}`, { headers })
      ]);

      if (courseRes.status === 'fulfilled') {
        setCourse(courseRes.value.data);
      }

      if (quizzesRes.status === 'fulfilled') {
        setQuizzes(quizzesRes.value.data || []);
      }

      // If navigation state asked to open a specific quiz, do so
      const openQuizId = location.state?.openQuizId;
      if (openQuizId && quizzesRes.status === 'fulfilled') {
        const found = (quizzesRes.value.data || []).find(q => q._id === openQuizId);
        if (found) setActiveQuiz(found);
      }

      setLoading(false);
    } catch (error) {
      console.error('Error fetching course data:', error);
      setLoading(false);
    }
  };

  const handleQuizComplete = (certificate) => {
    setActiveQuiz(null);
    if (certificate) {
      // navigate to certificates page and show the generated certificate
      navigate('/student/certificates', { state: { certificate } });
      return;
    }
    fetchCourseData(); // Refresh to update quiz attempts
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading course...</p>
        </div>
      </div>
    );
  }

  if (activeQuiz) {
    return <QuizTaker quiz={activeQuiz} onComplete={handleQuizComplete} />;
  }

  // If no courseId provided, render courses listing (overview with video lectures / quizzes)
  if (!courseId) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex items-center justify-between mb-6">
            <h1 className="text-2xl font-bold text-gray-900">All Courses</h1>
            <button
              onClick={() => navigate('/student/dashboard')}
              className="px-4 py-2 bg-gray-100 rounded-lg text-sm hover:bg-gray-200"
            >
              Back to Dashboard
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {coursesList.map((c) => (
              <div key={c._id || c.id} className="bg-white rounded-2xl p-6 shadow-md">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">{c.name}</h3>
                    <p className="text-sm text-gray-600">{c.code} • {c.credits} Credits</p>
                  </div>
                  <div className="text-sm text-gray-600">{c.progress || 0}%</div>
                </div>

                <div className="mb-4 text-sm text-gray-700">
                  <p>Videos: {c.videos?.length || 0} • Quizzes: {c.quizCount || c.quizzes?.length || 0}</p>
                </div>

                <div className="flex gap-3">
                  <button
                    onClick={() => navigate(`/student/course/${c._id || c.id}`)}
                    className="flex-1 px-4 py-2 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg font-semibold hover:shadow-lg"
                  >
                    View Course
                  </button>
                  <button
                    onClick={() => {
                      // if course has quizzes, open first quiz in course page
                      const firstQuizId = c.quizzes?.[0]?._id || null;
                      navigate(`/student/course/${c._id || c.id}`, { state: { openQuizId: firstQuizId } });
                    }}
                    className="px-4 py-2 bg-gray-100 rounded-lg text-sm hover:bg-gray-200"
                  >
                    Start Quiz
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4">
        {/* Header */}
        <button
          onClick={() => navigate('/student/dashboard')}
          className="mb-6 flex items-center gap-2 text-gray-600 hover:text-blue-600 transition-colors"
        >
          <FaArrowLeft />
          <span>Back to Dashboard</span>
        </button>

        {/* Course Info */}
        <div className="bg-white rounded-2xl p-8 shadow-md mb-8">
          <div className="flex items-start justify-between mb-6">
            <div>
              <h1 className="text-4xl font-bold text-gray-900 mb-2">{course?.name || 'Course'}</h1>
              <p className="text-gray-600">{course?.code} • {course?.credits} Credits</p>
            </div>
            <div className="text-right">
              <p className="text-sm text-gray-600">Progress</p>
              <p className="text-3xl font-bold text-blue-600">{course?.progress || 0}%</p>
            </div>
          </div>

          <div className="w-full bg-gray-200 rounded-full h-3">
            <div
              className="bg-gradient-to-r from-blue-600 to-purple-600 h-3 rounded-full transition-all"
              style={{ width: `${course?.progress || 0}%` }}
            ></div>
          </div>

          <div className="mt-6 grid grid-cols-3 gap-4">
            <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
              <p className="text-sm text-gray-600 mb-1">Faculty</p>
              <p className="font-semibold text-gray-900">{course?.faculty || 'TBA'}</p>
            </div>
            <div className="p-4 bg-green-50 rounded-lg border border-green-200">
              <p className="text-sm text-gray-600 mb-1">Department</p>
              <p className="font-semibold text-gray-900">{course?.department || 'N/A'}</p>
            </div>
            <div className="p-4 bg-purple-50 rounded-lg border border-purple-200">
              <p className="text-sm text-gray-600 mb-1">Semester</p>
              <p className="font-semibold text-gray-900">{course?.semester || 'Current'}</p>
            </div>
          </div>
        </div>

        {/* Quizzes Section */}
        <div className="bg-white rounded-2xl p-8 shadow-md mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-3">
            <FaClipboardCheck className="text-blue-600" />
            Quizzes & Assessments
          </h2>

          {quizzes.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {quizzes.map((quiz) => {
                const attempted = quiz.attempts?.length > 0;
                const lastAttempt = attempted ? quiz.attempts[quiz.attempts.length - 1] : null;
                const passed = lastAttempt?.passed;

                return (
                  <div
                    key={quiz._id}
                    className="border border-gray-200 rounded-xl p-6 hover:shadow-lg transition-all"
                  >
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex-1">
                        <h3 className="text-lg font-semibold text-gray-900 mb-2">{quiz.title}</h3>
                        <div className="flex items-center gap-4 text-sm text-gray-600">
                          <span className="flex items-center gap-1">
                            <FaClock className="text-blue-600" />
                            {quiz.duration} min
                          </span>
                          <span>{quiz.questions?.length || 0} Questions</span>
                          <span>{quiz.totalMarks} Marks</span>
                        </div>
                      </div>
                      
                      {passed && (
                        <div className="ml-4">
                          <FaTrophy className="text-yellow-500 text-2xl" />
                        </div>
                      )}
                    </div>

                    {attempted && (
                      <div className="mb-4 p-3 bg-gray-50 rounded-lg">
                        <p className="text-sm text-gray-600 mb-1">Last Attempt</p>
                        <div className="flex items-center justify-between">
                          <p className="font-semibold text-gray-900">
                            Score: {lastAttempt.score}/{quiz.totalMarks}
                          </p>
                          <span
                            className={`px-3 py-1 rounded-full text-xs font-semibold ${
                              passed
                                ? 'bg-green-100 text-green-700'
                                : 'bg-red-100 text-red-700'
                            }`}
                          >
                            {passed ? 'PASSED' : 'FAILED'}
                          </span>
                        </div>
                      </div>
                    )}

                    <div className="flex gap-3">
                      <button
                        onClick={() => setActiveQuiz(quiz)}
                        className={`flex-1 px-4 py-2 rounded-lg font-semibold transition-all ${
                          passed
                            ? 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                            : 'bg-gradient-to-r from-blue-600 to-purple-600 text-white hover:shadow-lg'
                        }`}
                      >
                        {attempted ? 'Retake Quiz' : 'Start Quiz'}
                      </button>
                      
                      {passed && lastAttempt.certificate && (
                        <button
                          onClick={() => navigate('/student/certificates', { state: { certificate: lastAttempt.certificate } })}
                          className="px-4 py-2 bg-gradient-to-r from-yellow-500 to-orange-500 text-white rounded-lg font-semibold hover:shadow-lg transition-all flex items-center gap-2"
                        >
                          <FaCertificate />
                          View Certificate
                        </button>
                      )}
                    </div>

                    <div className="mt-3 text-xs text-gray-500">
                      Passing Score: {quiz.passingMarks} / {quiz.totalMarks}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-12 text-gray-500">
              <FaClipboardCheck className="text-6xl mx-auto mb-4 opacity-30" />
              <p className="text-lg">No quizzes available yet</p>
              <p className="text-sm mt-2">Check back later for assessments</p>
            </div>
          )}
        </div>

        {/* Study Materials Section */}
        <div className="bg-white rounded-2xl p-8 shadow-md">
          <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-3">
            <FaBook className="text-purple-600" />
            Study Materials
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="p-6 border border-gray-200 rounded-lg hover:shadow-md transition-all cursor-pointer">
              <FaFilePdf className="text-4xl text-red-500 mb-3" />
              <h3 className="font-semibold text-gray-900 mb-1">Lecture Notes</h3>
              <p className="text-sm text-gray-600">PDF Documents</p>
            </div>

            <div className="p-6 border border-gray-200 rounded-lg hover:shadow-md transition-all cursor-pointer">
              <FaVideo className="text-4xl text-blue-500 mb-3" />
              <h3 className="font-semibold text-gray-900 mb-1">Video Lectures</h3>
              <p className="text-sm text-gray-600">Recorded Sessions</p>
            </div>

            <div className="p-6 border border-gray-200 rounded-lg hover:shadow-md transition-all cursor-pointer">
              <FaBook className="text-4xl text-green-500 mb-3" />
              <h3 className="font-semibold text-gray-900 mb-1">Reference Books</h3>
              <p className="text-sm text-gray-600">Reading Materials</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
