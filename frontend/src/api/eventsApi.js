import axios from 'axios';

const RAW_API = process.env.REACT_APP_API_URL || 'http://localhost:5000';
const API_URL = RAW_API.endsWith('/api') ? RAW_API : RAW_API.replace(/\/$/, '') + '/api';

export const createEvent = (formData, token) => {
  return axios.post(`${API_URL}/events`, formData, { headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'multipart/form-data' } });
};

export const getMyEvents = (token) => axios.get(`${API_URL}/events?mine=true`, { headers: { Authorization: `Bearer ${token}` } });
export const getAllEvents = (token) => axios.get(`${API_URL}/events`, { headers: { Authorization: `Bearer ${token}` } });
export const getApprovedEvents = () => axios.get(`${API_URL}/events/approved`);
// getUpcomingEvents accepts an optional options object: { noCache: true }
// When noCache=true a timestamp param and Cache-Control header are sent to avoid 304 Not Modified responses
export const getUpcomingEvents = (opts = {}) => {
  const { noCache = false } = opts || {};
  if (noCache) {
    return axios.get(`${API_URL}/events/upcoming`, {
      params: { _ts: Date.now() },
      headers: { 'Cache-Control': 'no-cache' }
    });
  }
  return axios.get(`${API_URL}/events/upcoming`);
};
export const approveEvent = (id, token) => axios.patch(`${API_URL}/events/${id}/approve`, {}, { headers: { Authorization: `Bearer ${token}` } });
export const rejectEvent = (id, token) => axios.patch(`${API_URL}/events/${id}/reject`, {}, { headers: { Authorization: `Bearer ${token}` } });
export const registerForEvent = (id, token) => axios.post(`${API_URL}/events/${id}/register`, {}, { headers: { Authorization: `Bearer ${token}` } });
export const getStats = (token) => axios.get(`${API_URL}/events/stats`, { headers: { Authorization: `Bearer ${token}` } });
