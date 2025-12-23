import client from './client';

export const facultyAPI = {
  // ============= COURSES =============
  getCourses: () => client.get('/api/faculty/courses'),
  createCourse: (data) => client.post('/api/courses/create', data), // Open endpoint - any user
  createCourseWithAutoEnroll: (data) => client.post('/api/courses/create', data), // Open endpoint - any user
  getMyCourses: () => client.get('/api/courses/my'),
  enrollStudents: (courseId, data) => client.post(`/api/faculty-enhanced/courses/${courseId}/enroll-students`, data),
  getCourseStudents: (courseId) => client.get(`/api/faculty-enhanced/courses/${courseId}/students`),
  
  // ============= NOTES & CONTENT =============
  uploadNotes: (formData) => {
    try {
      // runtime debug: show resolved axios baseURL and full request target
      // eslint-disable-next-line no-console
      console.info('[facultyAPI] uploadNotes -> baseURL=', client.defaults?.baseURL, ' target=/api/faculty/notes');
    } catch (e) {}
    return client.post('/api/faculty/notes', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
  },
  
  // ============= LIVE CLASSES =============
  getLiveClasses: () => client.get('/api/faculty/live-classes'),
  createLiveClass: (data) => client.post('/api/faculty/live-classes', data),
  updateLiveClass: (id, data) => client.put(`/api/faculty/live-classes/${id}`, data),
  deleteLiveClass: (id) => client.delete(`/api/faculty/live-classes/${id}`),
  shareLiveClass: (id, message) => client.post(`/api/faculty/live-classes/${id}/share`, { message }),
  
  // ============= EXAMS =============
  getExams: () => client.get('/api/faculty/exams'),
  createExam: (data) => client.post('/api/faculty/exams', data),
  updateExam: (id, data) => client.put(`/api/faculty/exams/${id}`, data),
  deleteExam: (id) => client.delete(`/api/faculty/exams/${id}`),
  
  // ============= ATTENDANCE =============
  markAttendance: (data) => client.post('/api/faculty/attendance/mark', data),
  uploadAttendanceCSV: (formData) => client.post('/api/faculty-enhanced/attendance/upload-csv', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  getDefaulters: (courseId, threshold = 75) => 
    client.get(`/api/faculty-enhanced/attendance/defaulters/${courseId}?threshold=${threshold}`),
  getAttendanceSummary: (courseId, startDate, endDate) => {
    let url = `/api/faculty-enhanced/attendance/summary/${courseId}`;
    const params = [];
    if (startDate) params.push(`startDate=${startDate}`);
    if (endDate) params.push(`endDate=${endDate}`);
    if (params.length) url += `?${params.join('&')}`;
    return client.get(url);
  },
  
  // ============= ASSIGNMENTS =============
  getAssignments: () => client.get('/api/faculty/assignments'),
  createAssignment: (data) => client.post('/api/faculty/assignments', data),
  createAssignmentEnhanced: (formData) => client.post('/api/faculty-enhanced/assignments/create', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  getAssignmentSubmissions: (assignmentId) => client.get(`/api/faculty-enhanced/assignments/${assignmentId}/submissions`),
  gradeSubmission: (submissionId, data) => client.post(`/api/faculty-enhanced/submissions/${submissionId}/grade`, data),
  
  // ============= CERTIFICATES =============
  issueCertificate: (data) => client.post('/api/faculty-enhanced/certificates/issue', data),
  bulkIssueCertificates: (data) => client.post('/api/faculty-enhanced/certificates/bulk-issue', data),
  getIssuedCertificates: (courseId) => {
    let url = '/api/faculty-enhanced/certificates/issued';
    if (courseId) url += `?courseId=${courseId}`;
    return client.get(url);
  },
  
  // ============= ANALYTICS =============
  getAnalyticsDashboard: () => client.get('/api/faculty-enhanced/analytics/dashboard'),
  getCourseAnalytics: (courseId) => client.get(`/api/faculty-enhanced/analytics/course/${courseId}`),
  
  // ============= LEGACY ENDPOINTS =============
  postAnnouncement: (data) => client.post('/api/faculty/announcements', data),
  getDashboard: () => client.get('/api/faculty/dashboard'),
  getProfile: () => client.get('/api/faculty/profile'),
  updateProfile: (data) => client.put('/api/faculty/profile', data)
};

export const facultyExtrasAPI = {
  getApprovals: () => client.get('/api/faculty/extras/approvals'),
  approveEvent: (id) => client.post(`/api/faculty/extras/approvals/${id}/approve`),
  rejectEvent: (id, body) => client.post(`/api/faculty/extras/approvals/${id}/reject`, body),
  getStaff: () => client.get('/api/faculty/extras/staff'),
  getBadges: () => client.get('/api/faculty/extras/badges'),
  getLeaderboard: () => client.get('/api/faculty/extras/leaderboard'),
  getAnalytics: () => client.get('/api/faculty/extras/analytics'),
  getProfile: () => client.get('/api/faculty/extras/profile'),
  updateProfile: (data) => client.put('/api/faculty/extras/profile', data),
};

// Public API for certificate verification
export const publicAPI = {
  verifyCertificate: (certificateNumber) => client.get(`/api/certificate/verify/${certificateNumber}`)
};

export default facultyAPI;
