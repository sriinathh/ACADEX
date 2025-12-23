import client from './client';

export const getStudentProfile = async () => {
  const res = await client.get('/api/student/profile');
  return res.data;
};

export const updateStudentProfile = async (payload) => {
  const res = await client.put('/api/student/profile', payload);
  return res.data;
};

export const uploadStudentAvatar = async (file) => {
  const formData = new FormData();
  formData.append('avatar', file);
  const res = await client.post('/api/student/profile/avatar', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data;
};

export const getStudentExams = async () => {
  const res = await client.get('/api/student/exams');
  return res.data;
};

export const getHallTicket = async () => {
  const res = await client.get('/api/student/hallticket');
  return res.data;
};

export const getSeating = async () => {
  const res = await client.get('/api/student/seating');
  return res.data;
};

export const uploadSyllabusForMindMap = async (file) => {
  const formData = new FormData();
  formData.append('syllabus', file);
  const res = await client.post('/api/student/mindmap', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data;
};

export const getNotifications = async () => {
  const res = await client.get('/api/student/notifications');
  return res.data;
};

export const getStudentEvents = async () => {
  // Fetch upcoming events from the main events endpoint so events created
  // via the Event Manager are visible on the student dashboard.
  const res = await client.get('/api/events/upcoming');
  // normalize response to an array of events
  const data = res.data;
  return Array.isArray(data) ? data : (data?.events || data?.data || []);
};

export const getCertificates = async () => {
  const res = await client.get('/api/student/certificates');
  return res.data;
};

export const getStudentProgress = async () => {
  const res = await client.get('/api/student/progress');
  return res.data;
};

// Courses & Quiz endpoints
export const getStudentCourses = async () => {
  const res = await client.get('/api/student/courses');
  return res.data;
};

export const getCourseQuiz = async (courseId) => {
  const res = await client.get(`/api/student/courses/${courseId}/quiz`);
  return res.data;
};

export const submitQuiz = async (payload) => {
  // payload: { courseId, answers }
  const res = await client.post('/api/student/quiz/submit', payload);
  return res.data;
};

// AI Learning Path APIs
export const generateLearningPath = async (payload) => {
  // payload: { type: 'pdf' | 'keyword', file?: File, keyword?: string }
  const formData = new FormData();
  if (payload.type === 'pdf' && payload.file) {
    formData.append('file', payload.file);
    formData.append('type', 'pdf');
  } else if (payload.type === 'keyword' && payload.keyword) {
    formData.append('keyword', payload.keyword);
    formData.append('type', 'keyword');
  }
  const res = await client.post('/api/student/learning/generate', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data;
};

export const getLearningPath = async () => {
  const res = await client.get('/api/student/learning/path');
  return res.data;
};

export const updateLearningProgress = async (payload) => {
  // payload: { stepId, completed, score }
  const res = await client.put('/api/student/learning/progress', payload);
  return res.data;
};

// Video Learning APIs
export const getRecommendedVideos = async (topic) => {
  const res = await client.get('/api/student/videos/recommended', {
    params: { topic },
  });
  return res.data;
};

export const trackVideoProgress = async (videoId, progress) => {
  // progress: { currentTime, duration, completed }
  const res = await client.post(`/api/student/videos/${videoId}/track`, progress);
  return res.data;
};

export const getVideoHistory = async () => {
  const res = await client.get('/api/student/videos/history');
  return res.data;
};

// Adaptive Quiz APIs
export const getAdaptiveQuiz = async (topic, difficulty) => {
  const res = await client.get('/api/student/quiz/adaptive', {
    params: { topic, difficulty },
  });
  return res.data;
};

export const submitAdaptiveQuiz = async (payload) => {
  // payload: { quizId, answers, timeTaken, difficulty }
  const res = await client.post('/api/student/quiz/adaptive/submit', payload);
  return res.data;
};

export const getQuizAnalytics = async () => {
  const res = await client.get('/api/student/quiz/analytics');
  return res.data;
};

// Certificate APIs
export const generateCertificate = async (payload) => {
  // payload: { quizId, courseName, score }
  const res = await client.post('/api/student/certificates/generate', payload);
  return res.data;
};

export const verifyCertificate = async (certificateId, qrCode) => {
  const res = await client.get(`/api/student/certificates/${certificateId}/verify`, {
    params: { qrCode },
  });
  return res.data;
};

// Achievements & Analytics APIs
export const getAchievements = async () => {
  const res = await client.get('/api/student/achievements');
  return res.data;
};

export const getLearningAnalytics = async () => {
  const res = await client.get('/api/student/analytics/learning');
  return res.data;
};

export const getSkillBadges = async () => {
  const res = await client.get('/api/student/skills/badges');
  return res.data;
};

// AI Study Assistant APIs
export const sendChatMessage = async (message, context) => {
  // context: { currentTopic, learningPath, courseId }
  const res = await client.post('/api/student/ai-assistant/chat', {
    message,
    context,
  });
  return res.data;
};

export const getChatHistory = async () => {
  const res = await client.get('/api/student/ai-assistant/history');
  return res.data;
};

// Live Classes APIs
export const getStudentLiveClasses = async (upcoming = false) => {
  const res = await client.get('/api/smart-learning/live-class/student', {
    params: { upcoming: upcoming ? 'true' : undefined },
  });
  return res.data?.classes || [];
};

// ============================
// Hall Ticket V2 API (QR-based)
// ============================

export const getMyHallTicketsV2 = async () => {
  const res = await client.get('/api/hallticket-v2/my-tickets');
  return res.data;
};

export const generateHallTicketV2 = async (examId) => {
  const res = await client.post('/api/hallticket-v2/generate', { examId });
  return res.data;
};

export const getHallTicketByIdV2 = async (ticketId) => {
  const res = await client.get(`/api/hallticket-v2/ticket/${ticketId}`);
  return res.data;
};

export const verifyHallTicketV2 = async (ticketId) => {
  // Note: This is a public endpoint - no auth needed
  const res = await client.get(`/api/hallticket-v2/verify/${ticketId}`);
  return res.data;
};

// Simple Hall Ticket with Plain Text QR
export const getSimpleHallTicket = async () => {
  const res = await client.get('/api/simple-hallticket/my-ticket');
  return res.data;
};

// Notes & Assignments
export const getStudentNotes = async () => {
  const res = await client.get('/api/student/notes');
  return res.data;
};

export const getStudentAssignments = async () => {
  const res = await client.get('/api/student/assignments');
  return res.data;
};

// Attendance
export const getStudentAttendance = async () => {
  const res = await client.get('/api/student/attendance');
  return res.data;
};

// Video Learning
export const getVideoLectures = async () => {
  const res = await client.get('/api/student/videos');
  return res.data;
};

export const markVideoComplete = async (videoId) => {
  const res = await client.post(`/api/student/videos/${videoId}/complete`);
  return res.data;
};

export const getVideoQuiz = async (videoId) => {
  const res = await client.get(`/api/student/videos/${videoId}/quiz`);
  return res.data;
};

export const submitVideoQuiz = async (videoId, answers) => {
  const res = await client.post(`/api/student/videos/${videoId}/quiz/submit`, { answers });
  return res.data;
};

// Certificates
export const getStudentCertificates = async () => {
  const res = await client.get('/api/student/certificates');
  return res.data;
};

export default {
  getStudentProfile,
  updateStudentProfile,
  uploadStudentAvatar,
  getStudentExams,
  getHallTicket,
  getSeating,
  uploadSyllabusForMindMap,
  getNotifications,
  getStudentEvents,
  getCertificates,
  getStudentProgress,
  getStudentCourses,
  getCourseQuiz,
  submitQuiz,
  // AI Learning
  generateLearningPath,
  getLearningPath,
  updateLearningProgress,
  // Video Learning
  getRecommendedVideos,
  trackVideoProgress,
  getVideoHistory,
  getVideoLectures,
  markVideoComplete,
  getVideoQuiz,
  submitVideoQuiz,
  // Adaptive Quiz
  getAdaptiveQuiz,
  submitAdaptiveQuiz,
  getQuizAnalytics,
  // Certificates
  generateCertificate,
  verifyCertificate,
  getStudentCertificates,
  // Achievements
  getAchievements,
  getLearningAnalytics,
  getSkillBadges,
  // AI Assistant
  sendChatMessage,
  getChatHistory,
  // Hall Ticket V2 (QR-based)
  getMyHallTicketsV2,
  generateHallTicketV2,
  getHallTicketByIdV2,
  verifyHallTicketV2,
  // Simple Hall Ticket
  getSimpleHallTicket,
  // Notes & Attendance
  getStudentNotes,
  getStudentAssignments,
  getStudentAttendance,
};