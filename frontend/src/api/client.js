import axios from 'axios';

let BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

// Defensive: ensure BASE_URL is a valid absolute URL. If not, fall back to localhost.
try {
  // Using the URL constructor will throw for invalid URLs like ':5000'
  // If BASE_URL is a relative path (starting with /), prepend localhost
  if (BASE_URL.startsWith(':')) {
    console.warn('Invalid REACT_APP_API_URL detected; falling back to http://localhost:5000');
    BASE_URL = 'http://localhost:5000';
  } else {
    // try to construct — if this throws we'll catch below
    // allow values like 'http://localhost:5000' or 'https://api.example.com'
    new URL(BASE_URL);
  }
} catch (e) {
  console.warn('REACT_APP_API_URL is invalid, defaulting to http://localhost:5000', e?.message || e);
  BASE_URL = 'http://localhost:5000';
}

// Log resolved base URL for runtime debugging (helps catch ':5000' cases)
try {
  // eslint-disable-next-line no-console
  console.info(`[api client] resolved BASE_URL = ${BASE_URL}`);
} catch (e) {}

const client = axios.create({
  baseURL: BASE_URL,
  headers: { 'Content-Type': 'application/json' },
});

// Attach token if present
client.interceptors.request.use((config) => {
  try {
    const token = localStorage.getItem('token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
  } catch (e) {
    // ignore
  }
  // Dev debug: log outgoing request and Authorization header to help diagnose 403s
  try {
    // eslint-disable-next-line no-console
    console.debug('[api client] request', config.method?.toUpperCase(), config.baseURL + (config.url || ''), 'Authorization:', config.headers?.Authorization);
  } catch (e) {}
  return config;
});

// Global response handler
client.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      try { window.location.href = '/login'; } catch (e) {}
    }
    return Promise.reject(err);
  }
);

// Export convenience API wrappers (prefix paths with /api where appropriate)
export const authAPI = {
  register: (data) => client.post('/api/auth/register', data),
  login: (data) => client.post('/api/auth/login', data),
  me: () => client.get('/api/auth/me'),
};

export const hallTicketAPI = {
  latest: () => client.get('/api/student/halltickets/latest'),
};

export const seatingAPI = {
  getCurrent: () => client.get('/api/student/seating/current'),
  getByExam: (examId) => client.get(`/api/student/seating/${examId}`),
};

export const eventsAPI = {
  getAll: () => client.get('/api/student/events'),
  register: (eventId) => client.post(`/api/student/events/${eventId}/register`),
};

export const coursesAPI = {
  getEnrolled: () => client.get('/api/student/courses'),
  getQuizzes: (courseId) => client.get(`/api/student/courses/${courseId}/quizzes`),
};

export const quizzesAPI = {
  submit: (quizId, answers) => client.post(`/api/student/quizzes/${quizId}/submit`, answers),
};

export const analyticsAPI = {
  performance: () => client.get('/api/student/analytics/performance'),
  timeline: () => client.get('/api/student/analytics/timeline'),
};

export const communityAPI = {
  getPosts: () => client.get('/api/student/community/posts'),
  createPost: (formData) => client.post('/api/student/community/posts', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  likePost: (postId) => client.post(`/api/student/community/posts/${postId}/like`),
  commentPost: (postId, comment) => client.post(`/api/student/community/posts/${postId}/comments`, { comment }),
};

export const chatAPI = {
  sendMessage: (roomId, message) => client.post(`/api/student/chat/${roomId}/messages`, { message }),
  getRoomMessages: (roomId) => client.get(`/api/student/chat/${roomId}/messages`),
};

export const notificationsAPI = {
  getAll: () => client.get('/api/student/notifications'),
  markRead: (id) => client.put(`/api/student/notifications/${id}/read`),
};

export const userAPI = {
  get: () => client.get('/api/student/profile'),
  update: (data) => client.put('/api/student/profile', data),
};

export const certificatesAPI = {
  getAll: () => client.get('/api/student/certificates'),
};

export default client;
