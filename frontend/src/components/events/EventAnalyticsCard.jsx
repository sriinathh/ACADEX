import React, { useEffect, useState, useCallback } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from '../../context/AuthContext';
import { getStats } from '../../api/eventsApi';

export default function EventAnalyticsCard({ stats: initialStats }) {
  const { token } = useAuth();
  const [stats, setStats] = useState(initialStats || null);
  const [loading, setLoading] = useState(!initialStats);
  const [error, setError] = useState('');

  const fetchStats = useCallback(async (opts = {}) => {
    if (!token) return;
    setLoading(true);
    setError('');
    try {
      const res = await getStats(token);
      // backend returns { success: true, stats: {...} } or plain stats
      const payload = res?.data?.stats ? res.data.stats : (res?.data || {});
      setStats(payload);
    } catch (err) {
      console.error('Failed to load event stats', err?.response?.data || err?.message || err);
      setError(err?.response?.data?.message || err?.message || 'Failed to load stats');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    // If parent provided stats don't re-fetch immediately
    if (!initialStats) fetchStats();
  }, [initialStats, fetchStats]);

  useEffect(() => {
    // Subscribe to realtime approved event updates to keep analytics live
    let socket;
    try {
      socket = io();
      socket.on('connect', () => {
        // join generic room if server uses it
        try { socket.emit('join', 'events'); } catch (e) {}
      });

      socket.on('new-approved-event', (ev) => {
        try {
          setStats((s) => {
            if (!s) return s;
            const totalEvents = (s.totalEvents || 0) + 1;
            const approvedEvents = (s.approvedEvents || 0) + 1;
            return { ...s, totalEvents, approvedEvents };
          });
        } catch (e) { console.warn('analytics socket handler', e); }
      });
    } catch (e) {
      console.warn('Failed to init analytics socket', e);
    }

    return () => {
      try { if (socket) socket.disconnect(); } catch (e) {}
    };
  }, []);

  const approvalRate = stats && stats.totalEvents ? Math.round((stats.approvedEvents / stats.totalEvents) * 100) : 0;

  return (
    <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-5">
      <div className="flex items-start justify-between">
        <h4 className="text-md font-semibold text-gray-800">Event Analytics</h4>
        <div className="flex items-center gap-2">
          <button
            onClick={() => fetchStats()}
            className="text-sm px-2 py-1 rounded border hover:bg-gray-50"
            disabled={loading}
          >
            {loading ? 'Refreshing...' : 'Refresh'}
          </button>
        </div>
      </div>

      {loading && (
        <div className="mt-4 animate-pulse space-y-3">
          <div className="h-6 bg-gray-100 rounded w-3/4" />
          <div className="h-4 bg-gray-100 rounded w-1/2" />
          <div className="h-24 bg-gray-100 rounded" />
        </div>
      )}

      {error && !loading && (
        <div className="mt-4 text-sm text-red-600">{error}</div>
      )}

      {!loading && stats && (
        <>
          <div className="mt-4 grid grid-cols-2 gap-4">
            <div className="p-4 bg-gray-50 rounded-lg">
              <div className="text-sm text-gray-500">Approval Rate</div>
              <div className="text-2xl font-bold text-gray-800">{approvalRate}%</div>
            </div>
            <div className="p-4 bg-gray-50 rounded-lg">
              <div className="text-sm text-gray-500">Total Registrations</div>
              <div className="text-2xl font-bold text-gray-800">{stats.totalRegistrations || 0}</div>
            </div>
          </div>

          {stats.categoryDistribution && (
            <div className="mt-4">
              <div className="text-sm text-gray-500 mb-2">Category distribution</div>
              <div className="space-y-2">
                {Object.entries(stats.categoryDistribution).map(([cat, val]) => (
                  <div key={cat} className="flex items-center gap-3">
                    <div className="w-2 h-2 bg-gray-300 rounded-full" />
                    <div className="flex-1 text-sm text-gray-700">{cat}</div>
                    <div className="text-sm text-gray-600">{val}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {!loading && !stats && !error && (
        <div className="mt-4 text-sm text-gray-600">No analytics data available.</div>
      )}
    </div>
  );
}
