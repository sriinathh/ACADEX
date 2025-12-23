import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import client from '../api/client';
import { useAuth } from '../context/AuthContext';

import EventCreationForm from '../components/events/EventCreationForm';
import EventStatusList from '../components/events/EventStatusList';
import EventAnalyticsCard from '../components/events/EventAnalyticsCard';
import RegistrationViewer from '../components/events/RegistrationViewer';
import NotificationSender from '../components/events/NotificationSender';
import CommunityQueries from '../components/events/CommunityQueries';
import { motion } from 'framer-motion';
import { io } from 'socket.io-client';
import { getUpcomingEvents } from '../api/eventsApi';
import { useToast } from '../context/ToastContext';
import SafeImg from '../components/SafeImg';
import TopNavbar from '../components/layout/TopNavbar';
import EventTimeline from '../components/ui/events/EventTimeline';
import ProgressTracker from '../components/ui/events/ProgressTracker';
import TeamAssignees from '../components/ui/events/TeamAssignees';
import ActivityHeatmap from '../components/ui/events/ActivityHeatmap';
import EventRoadmapBoard from '../components/ui/events/EventRoadmapBoard';
import BudgetTracker from '../components/ui/events/BudgetTracker';
import EventReviews from '../components/ui/events/EventReviews';
// QRScanner removed per layout request
import LiveRegistrationCounter from '../components/ui/events/LiveRegistrationCounter';
import CountdownTimer from '../components/ui/events/CountdownTimer';
import PosterWall from '../components/ui/events/PosterWall';
import NotificationCenter from '../components/ui/events/NotificationCenter';
// RegistrationCharts removed per request

export default function EventManagerDashboard() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [stats, setStats] = useState(null);
  const [loadingStats, setLoadingStats] = useState(true);
  const [registrationsFor, setRegistrationsFor] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [activeTab, setActiveTab] = useState('create');
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const toast = useToast();
  const [upcomingEvents, setUpcomingEvents] = useState([]);
  const [statsModalOpen, setStatsModalOpen] = useState(false);
  const [statsModalData, setStatsModalData] = useState(null);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);

  const openStatsModal = (type) => {
    setStatsModalData({ type, title: type === 'total' ? 'All Events' : type === 'approved' ? 'Approved Events' : type === 'pending' ? 'Pending Events' : 'Registrations' });
    setStatsModalOpen(true);
  };

  useEffect(() => {
    // if there's no authenticated user, redirect to login for event managers
    if (!user) return navigate('/login/events');
    // basic role check - allow students and faculty to access as well
    const roles = Array.isArray(user?.roles) ? user.roles : (user?.role ? [user.role] : []);
    const allowed = ['clubCoordinator','club','events','eventManager','organizer','eventsOrganizer','admin','faculty','student'];
    if (!roles.some(r => allowed.includes(r))) return navigate('/login/events');
  }, [navigate, user]);

  const fetchStats = async () => {
    setLoadingStats(true);
    try {
      const res = await client.get('/api/events/stats');
      // normalize shape: backend may return { success:true, stats: {...} }
      const data = res?.data?.stats ? res.data.stats : (res?.data || {});
      setStats(data);
    } catch (err) { console.error(err); }
    setLoadingStats(false);
  };

  useEffect(() => { fetchStats(); }, []);

  // load upcoming approved events for preview (dynamic)
  const fetchUpcoming = async () => {
    try {
      // request a fresh copy to avoid 304 cached responses
      const res = await getUpcomingEvents({ noCache: true });
      const list = res?.data || [];
      let merged = Array.isArray(list) ? list : (list?.events || []);

      // Also include any pending/upcoming events created by current user so creators see their submissions immediately
      try {
        if (user && user.id) {
          const myRes = await client.get('/api/events?mine=true');
          const myEvents = Array.isArray(myRes?.data) ? myRes.data : (myRes?.data?.events || []);
          const today = new Date(); today.setHours(0,0,0,0);
          const myPendingUpcoming = (myEvents || []).filter(ev => ev && ev._id && ev.status !== 'Approved' && new Date(ev.eventDate || ev.date) >= today);
          // Merge without duplicates (keep existing approved events first)
          const byId = new Map((merged || []).map(e => [String(e._id), e]));
          myPendingUpcoming.forEach(e => { if (!byId.has(String(e._id))) byId.set(String(e._id), e); });
          merged = Array.from(byId.values()).sort((a,b)=> new Date(a.date || a.eventDate) - new Date(b.date || b.eventDate));
        }
      } catch (e) {
        console.warn('fetchUpcoming: failed to merge my events', e);
      }

      setUpcomingEvents(merged);
    } catch (err) {
      console.warn('Failed to load upcoming events', err);
    }
  };

  useEffect(() => {
    fetchUpcoming();
  }, []);

  const fetchNotifications = async () => {
    if (!user) return;
    try {
      const res = await client.get('/api/notifications/me');
      const data = res?.data?.notifications || res?.data || [];
      setNotifications(Array.isArray(data) ? data : (data?.notifications || []));
    } catch (e) { console.warn('failed to load notifications', e); }
  };

  const openNotifications = async () => { setNotifOpen(true); await fetchNotifications(); };
  const closeNotifications = () => setNotifOpen(false);

  // Socket: listen for new-approved-event so preview updates in realtime
  useEffect(() => {
    if (!user) return;
    const SOCKET_URL = process.env.REACT_APP_SOCKET_URL || 'http://localhost:5000';
    const socket = io(SOCKET_URL);
    socket.on('connect', () => {
      console.log('EventManager socket connected', socket.id);
      try { socket.emit('join-room', 'events'); } catch (e) {}
    });
    socket.on('new-approved-event', (ev) => {
      try {
        const eventObj = ev && ev._id ? ev : (ev?.event || ev?.data || ev);
        if (!eventObj || !eventObj._id) return;
        setUpcomingEvents(prev => {
          if (prev.some(p => String(p._id) === String(eventObj._id))) return prev;
          return [eventObj, ...(prev || [])].sort((a,b)=> new Date(a.date || a.eventDate) - new Date(b.date || b.eventDate));
        });
        toast?.success(`New approved event: ${eventObj.title || 'Untitled'}`);
      } catch (e) { console.warn('socket handler error', e); }
    });
    // Listen for local created-event fallback (dispatched by EventCreationForm)
    const createdHandler = (e) => {
      const eventObj = e?.detail;
      if (!eventObj || !eventObj._id) return;
      setUpcomingEvents(prev => {
        if (!prev) return [eventObj];
        if (prev.some(p => String(p._id) === String(eventObj._id))) return prev;
        return [eventObj, ...prev].sort((a,b)=> new Date(a.date || a.eventDate) - new Date(b.date || b.eventDate));
      });
    };
    window.addEventListener('event:created', createdHandler);
    return () => socket.close();
  }, [user]);

  const handleCreated = async () => { await fetchStats(); fetchUpcoming(); };

  // increment to force child lists to re-fetch when an event is created/changed
  const handleRefresh = () => { fetchStats(); setRefreshKey(k => k + 1); };

  const openRegistrations = (eventId) => { setRegistrationsFor(eventId); setModalOpen(true); };

  // Bulk approve pending upcoming events (dev/admin helper)
  const bulkApprovePendingUpcoming = async () => {
    try {
      toast?.info('Approving pending upcoming events...');
      // Server-side bulk approve: ask server to approve pending upcoming events
      const res = await client.post('/api/events/bulk-approve');
      if (res?.data?.approved) {
        toast?.success(`Approved ${res.data.approved} events`);
      } else {
        toast?.info('No pending upcoming events to approve');
      }
      // refresh lists
      await fetchUpcoming();
      handleRefresh();
    } catch (err) {
      console.error('bulkApprove error', err);
      toast?.error('Bulk approve failed');
    }
  };

  // Approve a single event
  const approveSingle = async (id) => {
    if (!window.confirm('Approve this event?')) return;
    try {
      // optimistic update
      setUpcomingEvents(prev => prev.map(ev => ev._id === id ? { ...ev, status: 'Approved' } : ev));
      await client.patch(`/api/events/${id}/approve`);
      toast?.success('Event approved');
      fetchUpcoming();
      handleRefresh();
    } catch (err) {
      console.error('approve error', err);
      toast?.error('Approve failed');
      fetchUpcoming();
    }
  };

  // Reject a single event
  const rejectSingle = async (id) => {
    const reason = window.prompt('Optional rejection reason (leave blank to reject):');
    if (!window.confirm('Reject this event?')) return;
    try {
      // optimistic update
      setUpcomingEvents(prev => prev.map(ev => ev._id === id ? { ...ev, status: 'Rejected' } : ev));
      await client.patch(`/api/events/${id}/reject`, { reason });
      toast?.success('Event rejected');
      fetchUpcoming();
      handleRefresh();
    } catch (err) {
      console.error('reject error', err);
      toast?.error('Reject failed');
      fetchUpcoming();
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white p-6">
      <div className="max-w-7xl mx-auto px-4 relative">
          {/* Header */}
          {typeof TopNavbar === 'function' ? (
            <TopNavbar user={user} stats={stats} logout={logout} navigate={navigate} onOpenNotifications={openNotifications} />
          ) : (
            <div className="bg-red-50 p-3 rounded mb-4">TopNavbar not available</div>
          )}
          {/* Notification center (controlled by TopNavbar button) */}
          <div className="absolute right-6 top-20 z-50">
            {typeof NotificationCenter === 'function' ? (
              <NotificationCenter isOpen={notifOpen} onClose={closeNotifications} items={notifications} userId={user?.id} />
            ) : (
              <div className="bg-red-50 p-2 rounded">Notifications component missing</div>
            )}
          </div>

        {/* Quick stats */}
        {(!user || (user && (!(Array.isArray(user.roles) ? user.roles.length > 0 : !!user.role)))) && (
          <div className="max-w-7xl mx-auto mb-4">
            <div className="bg-red-50 border border-red-200 text-red-700 p-3 rounded-lg">Missing authentication — you may see "Access denied" when creating events. Check roles in DevTools.</div>
          </div>
        )}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-5 mb-6">
          {loadingStats ? (
            [1,2,3,4].map(i => (
              <div key={i} className="bg-white border border-gray-200 rounded-xl shadow-sm p-5 animate-pulse h-28" />
            ))
          ) : (
            <>
              <div 
                onClick={() => openStatsModal('total')} 
                className="bg-white/80 rounded-xl shadow-lg p-6 hover:shadow-2xl transition-all cursor-pointer transform hover:-translate-y-0.5"
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="text-sm font-medium text-blue-700">Total Events</div>
                  <svg className="w-8 h-8 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                </div>
                <div className="text-3xl font-bold text-blue-900">{stats?.totalEvents ?? 0}</div>
                <div className="text-xs text-gray-500 mt-1">All time • Click for details</div>
              </div>
              <div 
                onClick={() => openStatsModal('approved')} 
                className="bg-white/80 rounded-xl shadow-lg p-6 hover:shadow-2xl transition-all cursor-pointer transform hover:-translate-y-0.5"
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="text-sm font-medium text-green-700">Approved</div>
                  <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                </div>
                <div className="text-3xl font-bold text-green-900">{stats?.approvedEvents ?? 0}</div>
                <div className="text-xs text-gray-500 mt-1">Live events • Click for details</div>
              </div>
              <div 
                onClick={() => openStatsModal('pending')} 
                className="bg-white/80 rounded-xl shadow-lg p-6 hover:shadow-2xl transition-all cursor-pointer transform hover:-translate-y-0.5"
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="text-sm font-medium text-yellow-700">Pending</div>
                  <svg className="w-8 h-8 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                </div>
                <div className="text-3xl font-bold text-yellow-900">{stats?.pendingApprovals ?? 0}</div>
                <div className="text-xs text-gray-500 mt-1">Awaiting approval • Click for details</div>
              </div>
              <div 
                onClick={() => openStatsModal('registrations')} 
                className="bg-white/80 rounded-xl shadow-lg p-6 hover:shadow-2xl transition-all cursor-pointer transform hover:-translate-y-0.5"
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="text-sm font-medium text-purple-700">Registrations</div>
                  <svg className="w-8 h-8 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" /></svg>
                </div>
                <div className="text-3xl font-bold text-purple-900">{stats?.totalRegistrations ?? 0}</div>
                <div className="text-xs text-gray-500 mt-1">Total sign-ups • Click for details</div>
              </div>
            </>
          )}
        </div>

        {/* Main grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-gradient-to-r from-white via-gray-50 to-white border border-gray-100 rounded-2xl p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div className="flex items-center gap-2">
                <button onClick={() => setActiveTab('create')} className={`px-3 py-2 rounded-lg ${activeTab==='create' ? 'bg-indigo-600 text-white shadow' : 'text-gray-700 bg-white border'}`}>
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 inline-block mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4"/></svg>
                  Create
                </button>
                <button onClick={() => setActiveTab('my-events')} className={`px-3 py-2 rounded-lg ${activeTab==='my-events' ? 'bg-indigo-600 text-white shadow' : 'text-gray-700 bg-white border'}`}>My Events</button>
                <button onClick={() => setActiveTab('analytics')} className={`px-3 py-2 rounded-lg ${activeTab==='analytics' ? 'bg-indigo-600 text-white shadow' : 'text-gray-700 bg-white border'}`}>Analytics</button>
              </div>
              <div className="flex items-center gap-3">
                <div className="hidden sm:flex items-center gap-2">
                  <div className="relative">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 absolute left-3 top-3 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-4.35-4.35M11 19a8 8 0 100-16 8 8 0 000 16z"/></svg>
                    <input value={searchTerm} onChange={(e)=>setSearchTerm(e.target.value)} placeholder="Search events..." className="input-box pl-10 pr-3 py-2 w-64 bg-white border rounded shadow-sm focus:ring-2 focus:ring-indigo-200" />
                  </div>
                  <select value={sortBy} onChange={(e)=>setSortBy(e.target.value)} className="input-box px-3 py-2">
                    <option value="newest">Newest</option>
                    <option value="oldest">Oldest</option>
                    <option value="most-registered">Most Registrations</option>
                  </select>
                </div>
                <div className="text-xs text-gray-500 p-2 bg-white border rounded">Roles: <strong className="text-gray-800">{user ? (Array.isArray(user.roles) ? user.roles.join(', ') : (user.role || 'none')) : 'none'}</strong></div>
                <button onClick={() => { handleRefresh(); toast?.success('Refreshed'); }} className="px-3 py-2 bg-blue-600 text-white rounded-lg">Refresh</button>
              </div>
            </div>

            <motion.div key={activeTab} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.18 }}>
              {activeTab === 'create' && (
                  <div className="bg-white border border-gray-100 rounded-2xl shadow-lg p-6">
                  <div className="flex items-center justify-between">
                    <div className="text-lg font-semibold">Create New Event</div>
                    <div className="flex items-center gap-2">
                        <button onClick={() => setIsCreateOpen(true)} className="px-3 py-2 bg-indigo-600 text-white rounded inline-flex items-center shadow hover:bg-indigo-700 transition">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4"/></svg>
                        New Event
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'my-events' && (
                <EventStatusList onViewRegistrations={openRegistrations} refreshKey={refreshKey} searchTerm={searchTerm} sortBy={sortBy} onApproved={async () => { await fetchUpcoming(); handleRefresh(); }} />
              )}

              {activeTab === 'analytics' && (
                <EventAnalyticsCard stats={stats} />
              )}
            </motion.div>

            

            {/* Calendar View Section */}
            <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                  <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                  Events Calendar
                </h3>
                <div className="text-sm text-gray-500">{upcomingEvents.length} events scheduled</div>
              </div>
              
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {upcomingEvents.length === 0 ? (
                  <div className="text-center py-8 text-gray-400">
                    <svg className="w-16 h-16 mx-auto mb-3 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                    <p>No events scheduled</p>
                  </div>
                ) : (
                  upcomingEvents.map((ev, idx) => {
                    const eventDate = new Date(ev.date || ev.eventDate);
                    const isToday = eventDate.toDateString() === new Date().toDateString();
                    const isPast = eventDate < new Date();
                    
                    return (
                      <motion.div
                        key={ev._id || idx}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: idx * 0.05 }}
                        onClick={() => navigate('/events/' + (ev._id || ev.id))}
                        role="link"
                        tabIndex={0}
                        onKeyDown={(e) => { if (e.key === 'Enter') navigate('/events/' + (ev._id || ev.id)); }}
                        className={`flex items-center gap-3 p-3 rounded-lg border transition-all hover:shadow-md cursor-pointer ${
                          isToday ? 'bg-blue-50 border-blue-300' : 
                          isPast ? 'bg-gray-50 border-gray-200 opacity-60' : 
                          'bg-white border-gray-200 hover:border-blue-200'
                        }`}
                      >
                        {/* Calendar Date Box */}
                        <div className={`w-16 h-16 rounded-lg flex flex-col items-center justify-center flex-shrink-0 ${
                          isToday ? 'bg-blue-600 text-white' : 
                          isPast ? 'bg-gray-300 text-gray-600' : 
                          'bg-gradient-to-br from-blue-500 to-purple-600 text-white'
                        }`}>
                          <div className="text-xs font-semibold uppercase">
                            {eventDate.toLocaleDateString('en-US', { month: 'short' })}
                          </div>
                          <div className="text-2xl font-bold">
                            {eventDate.getDate()}
                          </div>
                          <div className="text-xs">
                            {eventDate.toLocaleDateString('en-US', { weekday: 'short' })}
                          </div>
                        </div>
                        
                        {/* Event Details */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2 mb-1">
                            <h4 className="font-bold text-gray-900 truncate">{ev.title}</h4>
                            <span className={`px-2 py-1 rounded-full text-xs font-semibold flex-shrink-0 ${
                              ev.status === 'Approved' ? 'bg-green-100 text-green-700' : 
                              ev.status === 'Pending' ? 'bg-yellow-100 text-yellow-700' : 
                              'bg-red-100 text-red-700'
                            }`}>
                              {ev.status}
                            </span>
                          </div>
                          <div className="flex items-center gap-3 text-xs text-gray-600">
                            {ev.time && (
                              <span className="flex items-center gap-1">
                                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                                {ev.time}
                              </span>
                            )}
                            <span className="flex items-center gap-1">
                              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /></svg>
                              {ev.venue || 'TBA'}
                            </span>
                            <span className="flex items-center gap-1">
                              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" /></svg>
                              {ev.category || 'Event'}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="text-xs text-gray-500">
                              <svg className="w-3 h-3 inline" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" /></svg>
                              {ev.registrations?.length || 0} registered
                            </span>
                            {isToday && (
                              <span className="px-2 py-0.5 bg-blue-600 text-white text-xs font-bold rounded-full animate-pulse">
                                TODAY
                              </span>
                            )}
                          </div>
                        </div>
                      </motion.div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Community queries moved: placed below the Calendar */}
            <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-4">
              <CommunityQueries />
            </div>

            <div className="flex flex-col md:flex-row md:items-start md:gap-6">
              <div className="w-full">
                <div className="grid grid-cols-1 gap-4">
                  <EventTimeline events={upcomingEvents || []} />
                  <div className="grid grid-cols-2 gap-3">
                    <CountdownTimer date={upcomingEvents?.[0]?.date || upcomingEvents?.[0]?.eventDate} />
                    <ProgressTracker status={upcomingEvents?.[0]?.status || 'Draft'} />
                  </div>

                  <div className="grid grid-cols-1 gap-3">
                    <TeamAssignees event={upcomingEvents?.[0]} assignees={upcomingEvents?.[0]?.team || []} />
                    <PosterWall posters={(upcomingEvents || []).map(e => e.posterURL).filter(Boolean)} />
                  </div>

                  {/* QRScanner removed as requested */}
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-6">
            {/* Upcoming events preview (moved to top) */}
            <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-4">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-lg font-bold text-gray-900">Upcoming Events</h3>
                  <p className="text-xs text-gray-500 mt-1">{upcomingEvents.length} event{upcomingEvents.length !== 1 ? 's' : ''} scheduled</p>
                </div>
                <div className="flex items-center gap-2">
                  <button 
                    onClick={() => { fetchUpcoming(); toast?.success('Reloaded upcoming'); }} 
                    className="px-3 py-1.5 text-xs bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors flex items-center gap-1"
                  >
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
                    Reload
                  </button>
                  <button 
                    onClick={bulkApprovePendingUpcoming} 
                    className="px-3 py-1.5 text-xs bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white rounded-lg transition-all shadow-sm flex items-center gap-1"
                  >
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                    Bulk Approve
                  </button>
                  <button 
                    onClick={() => {
                      const csv = 'Title,Category,Date,Venue,Status,Registrations\n' + 
                        upcomingEvents.map(ev => `"${ev.title}","${ev.category}","${new Date(ev.date || ev.eventDate).toLocaleDateString()}","${ev.venue}","${ev.status}",${ev.registrations?.length || 0}`).join('\n');
                      const blob = new Blob([csv], { type: 'text/csv' });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = `events-${new Date().toISOString().split('T')[0]}.csv`;
                      a.click();
                      toast?.success('Exported to CSV');
                    }}
                    className="px-3 py-1.5 text-xs bg-blue-100 hover:bg-blue-200 text-blue-700 rounded-lg transition-colors flex items-center gap-1"
                  >
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                    Export
                  </button>
                </div>
              </div>
              <div className="space-y-3">
                {upcomingEvents.length === 0 ? (
                  <div className="text-sm text-gray-500">No upcoming events.</div>
                ) : (
                  upcomingEvents.slice(0,6).map(ev => (
                    <motion.div
                      key={ev._id || ev.id}
                      whileHover={{ y: -4, scale: 1.01 }}
                      transition={{ duration: 0.2 }}
                      onClick={() => navigate('/events/' + (ev._id || ev.id))}
                      role="link"
                      tabIndex={0}
                      onKeyDown={(e) => { if (e.key === 'Enter') navigate('/events/' + (ev._id || ev.id)); }}
                      className="bg-gradient-to-r from-white to-gray-50 p-3 rounded-xl shadow-sm hover:shadow-md border border-gray-200 flex items-center gap-3 transition-all cursor-pointer"
                    >
                      <div className="w-20 h-16 rounded-lg overflow-hidden bg-gradient-to-br from-gray-100 to-gray-200 flex-shrink-0 shadow-inner">
                        {ev.posterURL ? (
                          <SafeImg src={ev.posterURL} alt={ev.title} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                          </div>
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-3 mb-2">
                          <div className="min-w-0 flex-1">
                            <div className="text-sm font-bold text-gray-900 truncate mb-1">{ev.title}</div>
                            <div className="flex items-center gap-2 text-xs text-gray-500">
                              <span className="px-2 py-0.5 bg-blue-100 text-blue-700 rounded-full font-medium">{ev.category || 'Event'}</span>
                              <span className="flex items-center gap-1">
                                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                                {ev.venue || 'TBA'}
                              </span>
                            </div>
                          </div>
                          <div className="text-right flex-shrink-0">
                            <div className="text-xs font-semibold text-gray-700">{ev.createdBy?.name || 'Organizer'}</div>
                            <div className="text-xs text-gray-500 flex items-center gap-1 justify-end mt-0.5">
                              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                              {new Date(ev.date || ev.eventDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center justify-between gap-3 pt-2 border-t border-gray-100">
                          <div className="flex items-center gap-2">
                            <div className={`px-2 py-1 text-xs font-semibold rounded-full ${ev.status === 'Approved' ? 'bg-green-100 text-green-700' : ev.status === 'Pending' ? 'bg-yellow-100 text-yellow-700' : 'bg-red-100 text-red-700'}`}>{ev.status}</div>
                            <div className="text-xs text-gray-500 flex items-center gap-1">
                              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" /></svg>
                              {ev.registrations?.length || 0}
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5">
                            {ev.status === 'Pending' ? (
                              <>
                                <button onClick={(e) => { e.stopPropagation(); approveSingle(ev._id); }} className="text-xs px-2.5 py-1 bg-green-600 hover:bg-green-700 text-white rounded-md transition-colors font-medium">Approve</button>
                                <button onClick={(e) => { e.stopPropagation(); rejectSingle(ev._id); }} className="text-xs px-2.5 py-1 bg-red-600 hover:bg-red-700 text-white rounded-md transition-colors font-medium">Reject</button>
                              </>
                            ) : (
                              <>
                                <button onClick={(e) => { e.stopPropagation(); navigator.clipboard?.writeText(window.location.origin + '/events/' + (ev._id || ev.id)); toast?.success('Link copied'); }} className="text-xs px-2.5 py-1 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-md transition-colors font-medium">Share</button>
                                <button onClick={(e) => { e.stopPropagation(); openRegistrations(ev._id); }} className="text-xs px-2.5 py-1 bg-blue-100 hover:bg-blue-200 text-blue-700 rounded-md transition-colors font-medium">View</button>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  ))
                )}
              </div>
            </div>
            
            
            <NotificationSender />

            {/* Duplicate Upcoming events preview removed (already shown at top) */}
          </div>
        </div>
      </div>

      <RegistrationViewer eventId={registrationsFor} open={modalOpen} onClose={() => setModalOpen(false)} />
      
      {/* Stats Details Modal */}
      {statsModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50" onClick={() => setStatsModalOpen(false)} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[80vh] overflow-hidden">
            <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-6 text-white">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-bold">{statsModalData?.title}</h2>
                <button onClick={() => setStatsModalOpen(false)} className="text-white hover:bg-white/20 rounded-lg p-2 transition-colors">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                </button>
              </div>
            </div>
            <div className="p-6 overflow-y-auto max-h-[60vh]">
              {statsModalData?.type === 'total' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="bg-blue-50 p-4 rounded-lg">
                      <div className="text-sm text-blue-600">Total Events</div>
                      <div className="text-2xl font-bold text-blue-900">{stats?.totalEvents ?? 0}</div>
                    </div>
                    <div className="bg-green-50 p-4 rounded-lg">
                      <div className="text-sm text-green-600">Approved</div>
                      <div className="text-2xl font-bold text-green-900">{stats?.approvedEvents ?? 0}</div>
                    </div>
                    <div className="bg-yellow-50 p-4 rounded-lg">
                      <div className="text-sm text-yellow-600">Pending</div>
                      <div className="text-2xl font-bold text-yellow-900">{stats?.pendingApprovals ?? 0}</div>
                    </div>
                    <div className="bg-red-50 p-4 rounded-lg">
                      <div className="text-sm text-red-600">This Month</div>
                      <div className="text-2xl font-bold text-red-900">{upcomingEvents.filter(e => new Date(e.date || e.eventDate).getMonth() === new Date().getMonth()).length}</div>
                    </div>
                  </div>
                  <div className="mt-6">
                    <h3 className="text-lg font-bold mb-3">Calendar View</h3>
                    <div className="grid grid-cols-1 gap-2">
                      {upcomingEvents.slice(0, 10).map(ev => (
                        <div key={ev._id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 bg-blue-100 rounded flex items-center justify-center">
                              <div className="text-center">
                                <div className="text-xs text-blue-600 font-semibold">{new Date(ev.date || ev.eventDate).toLocaleDateString('en-US', { month: 'short' })}</div>
                                <div className="text-lg font-bold text-blue-900">{new Date(ev.date || ev.eventDate).getDate()}</div>
                              </div>
                            </div>
                            <div>
                              <div className="font-semibold text-gray-900">{ev.title}</div>
                              <div className="text-sm text-gray-500">{ev.venue} • {ev.category}</div>
                            </div>
                          </div>
                          <span className={`px-3 py-1 rounded-full text-xs font-semibold ${ev.status === 'Approved' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>
                            {ev.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
              {statsModalData?.type === 'approved' && (
                <div className="space-y-4">
                  <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-4">
                    <div className="flex items-center gap-3">
                      <svg className="w-12 h-12 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                      <div>
                        <div className="text-2xl font-bold text-green-900">{stats?.approvedEvents ?? 0}</div>
                        <div className="text-sm text-green-600">Live Events Ready for Students</div>
                      </div>
                    </div>
                  </div>
                  <div className="space-y-2">
                    {upcomingEvents.filter(e => e.status === 'Approved').slice(0, 10).map(ev => (
                      <div key={ev._id} className="p-4 border border-gray-200 rounded-lg hover:shadow-md transition-all">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <h4 className="font-bold text-gray-900 mb-1">{ev.title}</h4>
                            <div className="flex items-center gap-4 text-sm text-gray-500">
                              <span> {new Date(ev.date || ev.eventDate).toLocaleDateString()}</span>
                              <span> {ev.venue}</span>
                              <span> {ev.registrations?.length || 0} registered</span>
                            </div>
                          </div>
                          <button onClick={() => {
                            navigator.clipboard?.writeText(window.location.origin + '/events/' + ev._id);
                            toast?.success('Link copied!');
                          }} className="px-3 py-1 bg-green-100 text-green-700 rounded-lg text-sm font-semibold hover:bg-green-200">
                            Share
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {statsModalData?.type === 'pending' && (
                <div className="space-y-4">
                  <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-4">
                    <div className="flex items-center gap-3">
                      <svg className="w-12 h-12 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                      <div>
                        <div className="text-2xl font-bold text-yellow-900">{stats?.pendingApprovals ?? 0}</div>
                        <div className="text-sm text-yellow-600">Events Awaiting Your Approval</div>
                      </div>
                    </div>
                  </div>
                  <div className="space-y-2">
                    {upcomingEvents.filter(e => e.status === 'Pending').map(ev => (
                      <div key={ev._id} className="p-4 border border-yellow-200 bg-yellow-50 rounded-lg">
                        <div className="flex items-start justify-between mb-3">
                          <div className="flex-1">
                            <h4 className="font-bold text-gray-900 mb-1">{ev.title}</h4>
                            <div className="flex items-center gap-4 text-sm text-gray-600">
                              <span> {new Date(ev.date || ev.eventDate).toLocaleDateString()}</span>
                              <span> {ev.venue}</span>
                              <span> {ev.createdBy?.name}</span>
                            </div>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <button onClick={async () => { await approveSingle(ev._id); setStatsModalOpen(false); }} className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-semibold hover:bg-green-700">
                            Approve
                          </button>
                          <button onClick={async () => { await rejectSingle(ev._id); setStatsModalOpen(false); }} className="px-4 py-2 bg-red-600 text-white rounded-lg text-sm font-semibold hover:bg-red-700">
                            Reject
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {statsModalData?.type === 'registrations' && (
                <div className="space-y-4">
                  <div className="bg-purple-50 border border-purple-200 rounded-lg p-4 mb-4">
                    <div className="flex items-center gap-3">
                      <svg className="w-12 h-12 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" /></svg>
                      <div>
                        <div className="text-2xl font-bold text-purple-900">{stats?.totalRegistrations ?? 0}</div>
                        <div className="text-sm text-purple-600">Total Student Sign-ups Across All Events</div>
                      </div>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <h3 className="font-bold text-gray-900 mb-3">Most Popular Events</h3>
                    {upcomingEvents
                      .filter(e => e.status === 'Approved' && e.registrations && e.registrations.length > 0)
                      .sort((a, b) => (b.registrations?.length || 0) - (a.registrations?.length || 0))
                      .slice(0, 10)
                      .map(ev => (
                        <div key={ev._id} className="p-4 border border-gray-200 rounded-lg hover:shadow-md transition-all">
                          <div className="flex items-center justify-between">
                            <div className="flex-1">
                              <h4 className="font-bold text-gray-900 mb-1">{ev.title}</h4>
                              <div className="flex items-center gap-4 text-sm text-gray-500">
                                <span> {new Date(ev.date || ev.eventDate).toLocaleDateString()}</span>
                                <span> {ev.venue}</span>
                              </div>
                            </div>
                            <div className="text-right">
                              <div className="text-2xl font-bold text-purple-900">{ev.registrations?.length || 0}</div>
                              <div className="text-xs text-gray-500">registrations</div>
                            </div>
                          </div>
                          <button onClick={() => openRegistrations(ev._id)} className="mt-3 w-full px-4 py-2 bg-purple-100 text-purple-700 rounded-lg text-sm font-semibold hover:bg-purple-200">
                            View Participants
                          </button>
                        </div>
                      ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      
      {/* Create event modal */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/40" onClick={() => setIsCreateOpen(false)} />
          <div className="relative w-11/12 max-w-3xl mx-auto">
            <EventCreationForm onCreated={async (created) => {
                // Refresh stats and upcoming approved events first
                await fetchUpcoming();
                // If the created event exists (may be Pending), merge it into preview so creator sees it immediately
                if (created && created._id) {
                  setUpcomingEvents(prev => {
                    if (!prev) return [created];
                    if (prev.some(p => String(p._id) === String(created._id))) return prev;
                    return [created, ...prev].sort((a,b)=> new Date(a.date || a.eventDate) - new Date(b.date || b.eventDate));
                  });
                  
                  // Show success notification
                  toast?.success(`Event "${created.title}" created successfully!`);
                }
                handleRefresh();
              }} onClose={() => setIsCreateOpen(false)} />
          </div>
        </div>
      )}
    </div>
  );
}
