// Academic & Exam Administration System - Student Dashboard
import React, { useEffect, useState } from 'react';
import { useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FaHome,
  FaClipboardList,
  FaTicketAlt,
  FaChair,
  FaBrain,
  FaCalendar,
  FaSignOutAlt,
  FaBell,
  FaDownload,
  FaUpload,
  FaClock,
  FaCheckCircle,
  FaExclamationTriangle,
  FaTimesCircle,
  FaBars,
  FaMapMarkedAlt,
  FaUser,
  FaChevronDown,
  FaBook,
  FaGraduationCap,
  FaIdCard,
  FaEnvelope,
  FaHistory,
  FaArrowRight,
  FaInfoCircle,
  FaTrophy,
  FaMedal,
  FaStar,
  FaFire,
  FaCertificate,
  FaVideo,
  FaChartLine,
  FaFileAlt,
  FaFilePdf,
  FaLightbulb,
  FaChartBar,
  FaChevronRight,
  FaCreditCard,
  FaReceipt,
  FaPrint,
  FaRupeeSign,
} from 'react-icons/fa';
import {
  getStudentProfile,
  getStudentExams,
  getHallTicket,
  getSeating,
  uploadSyllabusForMindMap,
  getNotifications,
  getStudentEvents,
  getCertificates,
  getStudentProgress,
  updateStudentProfile,
  uploadStudentAvatar,
  getStudentCourses,
  getCourseQuiz,
  submitQuiz,
  getStudentLiveClasses,
  getMyHallTicketsV2,
  generateHallTicketV2,
  getSimpleHallTicket,
  getStudentNotes,
  getStudentAssignments,
  getStudentAttendance,
  getVideoLectures,
  markVideoComplete,
  getVideoQuiz,
  submitVideoQuiz,
  getStudentCertificates,
} from '../api/studentApi';
import SafeImg from '../components/SafeImg';
import ChatBot from '../components/common/ChatBot';
// AI learning components
import AILearningEntry from '../components/student/AILearningEntry';
import AILearningPathGenerator from '../components/student/AILearningPathGenerator';
import AdaptiveLearningPath from '../components/student/AdaptiveLearningPath';
import VideoPlayer from '../components/student/VideoPlayer';
import AdaptiveQuiz from '../components/student/AdaptiveQuiz';
import AchievementsDashboard from '../components/student/AchievementsDashboard';
import AIStudyAssistant from '../components/student/AIStudyAssistant';
import InteractiveMindMap from '../components/student/InteractiveMindMap';
import StudentAnalytics from '../components/student/StudentAnalytics';

export default function StudentDashboard() {
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [activeSection, setActiveSection] = useState('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileDropdown, setShowProfileDropdown] = useState(false);
  const [user, setUser] = useState(null);

  // Profile edit state
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profileForm, setProfileForm] = useState(null);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSaveError, setProfileSaveError] = useState(null);
  const [profileSaveSuccess, setProfileSaveSuccess] = useState(false);
  const [profilePicture, setProfilePicture] = useState(null);
  const [profilePicturePreview, setProfilePicturePreview] = useState(null);

  // Data states
  const [profile, setProfile] = useState(null);
  const [exams, setExams] = useState([]);
  const [hallTicket, setHallTicket] = useState(null);
  const [hallTickets, setHallTickets] = useState([]);
  const [hallTicketsV2, setHallTicketsV2] = useState([]); // New QR-based hall tickets
  const [generatingTicket, setGeneratingTicket] = useState(false);
  const [selectedExamForTicket, setSelectedExamForTicket] = useState(null);
  const [seating, setSeating] = useState(null);
  const [mindMap, setMindMap] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [events, setEvents] = useState([]);
  const socketRef = useRef(null);
  const [assignments, setAssignments] = useState([]);
  const [syllabusList, setSyllabusList] = useState([]);
  const [coverageData, setCoverageData] = useState(null);
  const [analyticsData, setAnalyticsData] = useState(null);
  const [syllabusFile, setSyllabusFile] = useState(null);
  const [uploadingMindMap, setUploadingMindMap] = useState(false);
  const [certificates, setCertificates] = useState([]);
  const [gamificationData, setGamificationData] = useState(null);
  const [liveClasses, setLiveClasses] = useState([]);

  // Simple Hall Ticket state (Plain text QR)
  const [simpleHallTicket, setSimpleHallTicket] = useState(null);
  const [simpleTicketLoading, setSimpleTicketLoading] = useState(false);

  // Notes & Learning Materials
  const [notes, setNotes] = useState([]);
  const [notesLoading, setNotesLoading] = useState(false);

  // Video Learning states
  const [videoLectures, setVideoLectures] = useState([]);
  const [selectedVideo, setSelectedVideo] = useState(null);
  const [videoQuiz, setVideoQuiz] = useState(null);
  const [videoQuizAnswers, setVideoQuizAnswers] = useState({});
  const [videoQuizResult, setVideoQuizResult] = useState(null);
  const [showVideoQuiz, setShowVideoQuiz] = useState(false);

  // Attendance & Assignment states
  const [attendance, setAttendance] = useState({ records: [], summary: [], overall: { percentage: 0 } });
  const [attendanceLoading, setAttendanceLoading] = useState(false);
  
  // AI Insights state
  const [aiInsights, setAiInsights] = useState(null);
  const [insightsLoading, setInsightsLoading] = useState(false);

  // PDF export state
  const [exportingPdf, setExportingPdf] = useState(false);

  // Loading states
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Courses/quiz states
  const [courses, setCourses] = useState([]);
  const [coursesLoading, setCoursesLoading] = useState(true);
  const [selectedCourseQuiz, setSelectedCourseQuiz] = useState(null);
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [quizAnswers, setQuizAnswers] = useState({});
  const [quizModalOpen, setQuizModalOpen] = useState(false);
  const [quizSubmitting, setQuizSubmitting] = useState(false);
  const [quizResult, setQuizResult] = useState(null);

  // Countdown timer state
  const [countdown, setCountdown] = useState(null);

  // AI Learning states
  const [learningPath, setLearningPath] = useState(null);
  const [selectedTopic, setSelectedTopic] = useState(null);
  const [showAIAssistant, setShowAIAssistant] = useState(false);
  const [adaptiveQuizTopic, setAdaptiveQuizTopic] = useState(null);

  // Payment states
  const [paymentExams, setPaymentExams] = useState([]);
  const [selectedPaymentExam, setSelectedPaymentExam] = useState(null);
  const [paymentProcessing, setPaymentProcessing] = useState(false);
  const [paymentHistory, setPaymentHistory] = useState([]);
  const [paymentReceipt, setPaymentReceipt] = useState(null);
  const [showReceiptModal, setShowReceiptModal] = useState(false);
  const [eligibilityStatus, setEligibilityStatus] = useState(null);
  const [checkingEligibility, setCheckingEligibility] = useState(false);

  // Auth check
  useEffect(() => {
    const token = localStorage.getItem('token');
    const userStr = localStorage.getItem('user');

    if (!token || !userStr) {
      navigate('/');
      return;
    }

    try {
      const userData = JSON.parse(userStr);
      const hasStudentRole = userData.roles?.includes('student') || userData.role === 'student';
      if (!hasStudentRole) {
        navigate('/');
        return;
      }
      setUser(userData);
    } catch {
      navigate('/');
    }
  }, [navigate]);

  // Fetch all data
  // Request notification permission
  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, []);

  // Socket connection for real-time event updates and notifications
  useEffect(() => {
    const setupSocketForEvents = async () => {
      try {
        const { io } = await import('socket.io-client');
        const socket = io(process.env.REACT_APP_SOCKET_URL || 'http://localhost:5000');
        socketRef.current = socket;
        
        socket.on('connect', () => {
          console.log('StudentDashboard connected to socket');
          try { socket.emit('join-room', 'events'); } catch (e) {}
          try {
            const localUser = user || (localStorage.getItem('user') ? JSON.parse(localStorage.getItem('user')) : null);
            const uid = localUser?.id || localUser?._id;
            if (uid) {
              try { socket.emit('join-room', `user:${uid}`); } catch (e2) { try { socket.emit('join', `user:${uid}`); } catch (e3) {} }
            }
          } catch (e) {}
        });

        socket.on('new-approved-event', (ev) => {
          try {
            const eventObj = ev && ev._id ? ev : (ev?.event || ev?.data || ev);
            if (!eventObj || !eventObj._id) return;
            
            // Add to events list
            setEvents(prev => {
              if (prev.some(p => String(p._id) === String(eventObj._id))) return prev;
              return [eventObj, ...prev].sort((a, b) => 
                new Date(a.date || a.eventDate) - new Date(b.date || b.eventDate)
              );
            });
            
            // Add notification about new event
            const notification = {
              _id: `event-${eventObj._id}-${Date.now()}`,
              title: 'New Event Created!',
              message: `${eventObj.title} - ${new Date(eventObj.date || eventObj.eventDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })} at ${eventObj.venue || 'TBA'}`,
              type: 'event',
              createdAt: new Date(),
              isNew: true,
              event: eventObj
            };
            
            setNotifications(prev => [notification, ...prev]);
            
            // Show browser notification if permitted
            if ('Notification' in window && Notification.permission === 'granted') {
              new Notification('New Event Created!', {
                body: `${eventObj.title}\n${new Date(eventObj.date || eventObj.eventDate).toLocaleDateString()} at ${eventObj.venue}`,
                icon: eventObj.posterURL || '/logo192.png',
                badge: '/logo192.png'
              });
            }
            
            console.log('New event added:', eventObj.title);
          } catch (e) {
            console.warn('Socket event handler error', e);
          }
          });

          // Real-time notification handler (backend emits 'notification:new')
          socket.on('notification:new', (n) => {
            try {
              const notif = n?.notification || n;
              if (!notif) return;
              setNotifications(prev => [notif, ...prev]);
              if ('Notification' in window && Notification.permission === 'granted') {
                try {
                  new Notification(notif.title || 'Notification', { body: notif.message || JSON.stringify(notif), icon: notif.icon || '/logo192.png' });
                } catch (e) { console.warn('Browser notification failed', e); }
              }
            } catch (e) { console.warn('notification:new handler', e); }
          });

        // additional listeners: courses, assignments, attendance updates
        socket.on('course-created', (course) => {
          try {
            const c = course?.course || course;
            if (!c) return;
            setCourses(prev => {
              if (prev.some(p => String(p._id || p.id) === String(c._id || c.id))) return prev;
              return [c, ...prev];
            });
            const n = { _id: `course-${c._id || c.id}-${Date.now()}`, title: 'New course available', message: c.name || c.title || 'A new course was added', type: 'course', createdAt: new Date(), isNew: true };
            setNotifications(prev => [n, ...prev]);
            // show browser notification
            if ('Notification' in window && Notification.permission === 'granted') {
              new Notification('New Course Available', { body: n.message });
            }
          } catch (e) { console.warn('course-created handler', e); }
        });

        socket.on('assignment-created', (a) => {
          try {
            const as = a?.assignment || a;
            if (!as) return;
            setAssignments(prev => [as, ...prev]);
            const n = { _id: `assignment-${as._id || as.id}-${Date.now()}`, title: 'New assignment', message: as.title || as.name || 'New assignment posted', type: 'assignment', createdAt: new Date(), isNew: true };
            setNotifications(prev => [n, ...prev]);
            if ('Notification' in window && Notification.permission === 'granted') {
              new Notification('New Assignment', { body: n.message });
            }
          } catch (e) { console.warn('assignment-created handler', e); }
        });

        socket.on('attendance-updated', (payload) => {
          try {
            const p = payload?.data || payload;
            const n = { _id: `attendance-${Date.now()}`, title: 'Attendance updated', message: p?.message || 'Attendance records changed', type: 'attendance', createdAt: new Date(), isNew: true };
            setNotifications(prev => [n, ...prev]);
            if ('Notification' in window && Notification.permission === 'granted') {
              new Notification('Attendance Updated', { body: n.message });
            }
          } catch (e) { console.warn('attendance-updated handler', e); }
        });

        // Live Classes Socket.IO handlers
        socket.on('live-class-created', (payload) => {
          try {
            const lc = payload?.liveClass || payload;
            if (!lc) return;
            setLiveClasses(prev => [lc, ...prev].sort((a, b) => new Date(b.scheduledDate) - new Date(a.scheduledDate)));
            const n = { _id: `liveclass-${lc.id || Date.now()}`, title: 'New Live Class Scheduled', message: payload?.message || `${lc.title || lc.subject} - ${new Date(lc.scheduledDate).toLocaleDateString()}`, type: 'live-class', createdAt: new Date(), isNew: true };
            setNotifications(prev => [n, ...prev]);
            if ('Notification' in window && Notification.permission === 'granted') {
              new Notification('New Live Class Scheduled', { body: n.message });
            }
          } catch (e) { console.warn('live-class-created handler', e); }
        });

        socket.on('live-class-deleted', (payload) => {
          try {
            const classId = payload?.classId;
            if (!classId) return;
            setLiveClasses(prev => prev.filter(c => String(c._id || c.id) !== String(classId)));
            const n = { _id: `liveclass-del-${classId}-${Date.now()}`, title: 'Live Class Cancelled', message: payload?.message || 'A live class has been cancelled', type: 'live-class', createdAt: new Date(), isNew: true };
            setNotifications(prev => [n, ...prev]);
            if ('Notification' in window && Notification.permission === 'granted') {
              new Notification('Live Class Cancelled', { body: n.message });
            }
          } catch (e) { console.warn('live-class-deleted handler', e); }
        });

        // Hall Ticket Generation Socket.IO handler
        socket.on('hall_ticket_generated', (payload) => {
          try {
            const ticket = payload?.hallTicket || payload;
            if (!ticket) return;
            
            // Add to hall tickets list
            setHallTickets(prev => {
              const exists = prev.some(t => String(t.id) === String(ticket.id));
              if (exists) return prev;
              return [ticket, ...prev];
            });
            
            // Set as current hall ticket if it's the first one
            setHallTicket(ticket);
            
            // Add notification
            const n = {
              _id: `hallticket-${ticket.id}-${Date.now()}`,
              title: 'Hall Ticket Generated!',
              message: `Your hall ticket for ${ticket.examTitle || 'exam'} is ready. Download it now!`,
              type: 'hall-ticket',
              createdAt: new Date(),
              isNew: true
            };
            setNotifications(prev => [n, ...prev]);
            
            // Browser notification
            if ('Notification' in window && Notification.permission === 'granted') {
              new Notification('Hall Ticket Ready', { body: n.message });
            }
          } catch (e) { console.warn('hall_ticket_generated handler', e); }
        });

        return () => { try { socket.close(); } catch (e) {} };
      } catch (err) {
        console.warn('Socket.io not available:', err);
      }
    };
    
    setupSocketForEvents();
    // re-run when user changes so we can join user room
  }, [user]);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setError(null);

      try {
        const results = await Promise.allSettled([
          getStudentProfile(),
          getStudentExams(),
          getHallTicket(),
          getSeating(),
          getNotifications(),
          getStudentEvents(),
          getCertificates(),
          getStudentProgress(),
          getStudentCourses(),
          getStudentLiveClasses(true),
          getMyHallTicketsV2(), // Fetch V2 hall tickets
          getSimpleHallTicket(), // Fetch simple hall ticket with plain text QR
          getStudentNotes(), // Fetch notes uploaded by faculty
          getStudentAttendance(), // Fetch attendance data
          getVideoLectures(), // Fetch video lectures
          getStudentAssignments(), // Fetch assignments
        ]);

        if (results[0].status === 'fulfilled') {
          // Check for localStorage profile data first
          const localProfileData = localStorage.getItem('profileData');
          let profileData = results[0].value;
          
          if (localProfileData) {
            try {
              const parsedLocal = JSON.parse(localProfileData);
              // Merge localStorage data with API data (localStorage takes precedence)
              profileData = { ...profileData, ...parsedLocal };
              console.log('Loaded profile from localStorage:', parsedLocal);
            } catch (e) {
              console.error('Error parsing localStorage profile:', e);
            }
          }
          
          setProfile(profileData);
          setProfileForm(profileData);
          
          // Load profile picture from localStorage or API
          const savedPicture = localStorage.getItem('profilePicture');
          if (savedPicture) {
            setProfilePicture(savedPicture);
          } else if (profileData?.profilePicture) {
            setProfilePicture(profileData.profilePicture);
          }
        }
        if (results[1].status === 'fulfilled') setExams(results[1].value || []);
        if (results[2].status === 'fulfilled') {
          const hallTicketData = results[2].value;
          if (hallTicketData?.success && hallTicketData?.hallTickets) {
            setHallTickets(hallTicketData.hallTickets);
            // Set the first hall ticket as current if available
            if (hallTicketData.hallTickets.length > 0) {
              setHallTicket(hallTicketData.hallTickets[0]);
            }
          } else if (hallTicketData && !hallTicketData?.success) {
            // Legacy single hall ticket format
            setHallTicket(hallTicketData);
            setHallTickets([hallTicketData]);
          }
        }
        if (results[3].status === 'fulfilled') setSeating(results[3].value);
        if (results[4].status === 'fulfilled') setNotifications(results[4].value || []);
        if (results[5].status === 'fulfilled') setEvents(results[5].value || []);
        if (results[6].status === 'fulfilled') setCertificates(results[6].value || []);
        if (results[7].status === 'fulfilled') setGamificationData(results[7].value);
        if (results[8].status === 'fulfilled') setCourses(results[8].value || []);
        if (results[9].status === 'fulfilled') setLiveClasses(results[9].value || []);
        if (results[10].status === 'fulfilled') {
          setHallTicketsV2(results[10].value?.hallTickets || []);
        }
        if (results[11].status === 'fulfilled' && results[11].value?.success) {
          setSimpleHallTicket(results[11].value);
        }
        // Notes from faculty
        if (results[12].status === 'fulfilled') {
          setNotes(results[12].value || []);
        }
        // Attendance data
        if (results[13].status === 'fulfilled') {
          setAttendance(results[13].value || { records: [], summary: [], overall: { percentage: 0 } });
        }
        // Video lectures
        if (results[14].status === 'fulfilled') {
          setVideoLectures(results[14].value || []);
        }
        // Assignments
        if (results[15].status === 'fulfilled') {
          setAssignments(results[15].value || []);
        }
        setCoursesLoading(false);
      } catch (err) {
        console.error('Error fetching dashboard data:', err);
        setError(err.response?.data?.message || 'Failed to load dashboard data');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  // Countdown timer for next exam
  useEffect(() => {
    const nextExam = exams.find((exam) => {
      const examDate = new Date(exam.date);
      return examDate > new Date() && exam.status === 'Upcoming';
    });

    if (!nextExam) {
      setCountdown(null);
      return;
    }

    const updateCountdown = () => {
    const now = new Date();
      const examDate = new Date(nextExam.date);
      const diff = examDate - now;

      if (diff <= 0) {
        setCountdown(null);
        return;
      }

      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diff % (1000 * 60)) / 1000);

      setCountdown({ days, hours, minutes, seconds });
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);

    return () => clearInterval(interval);
  }, [exams]);

  const handleLogout = () => {
    localStorage.clear();
    navigate('/');
  };

  const handleProfileInputChange = (field, value) => {
    setProfileForm((prev) => ({
      ...prev,
      [field]: value,
    }));
    setProfileSaveError(null);
    setProfileSaveSuccess(false);
  };

  const handleProfileAvatarChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    // Validate file type
    if (!file.type.startsWith('image/')) {
      setProfileSaveError('Please select a valid image file');
      return;
    }
    
    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      setProfileSaveError('Image size must be less than 5MB');
      return;
    }
    
    try {
      setSavingProfile(true);
      setProfileSaveError(null);
      setProfileSaveSuccess(false);
      
      // Create preview
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result;
        setProfilePicturePreview(base64String);
      };
      reader.readAsDataURL(file);
      
      // Try to upload to backend
      try {
        const updated = await uploadStudentAvatar(file);
        if (updated?.profilePicture) {
          setProfilePicture(updated.profilePicture);
          localStorage.setItem('profilePicture', updated.profilePicture);
        }
        setProfile(updated);
        setProfileForm(updated);
        setProfileSaveSuccess(true);
      } catch (apiErr) {
        // If backend fails, save locally
        console.log('Backend upload failed, saving locally:', apiErr);
        const reader2 = new FileReader();
        reader2.onloadend = () => {
          const base64String = reader2.result;
          setProfilePicture(base64String);
          localStorage.setItem('profilePicture', base64String);
          setProfileSaveSuccess(true);
        };
        reader2.readAsDataURL(file);
      }
    } catch (err) {
      console.error('Avatar upload error:', err);
      setProfileSaveError(err?.message || 'Failed to upload profile picture');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSaveProfile = async () => {
    console.log('=== SAVE PROFILE STARTED ===');
    console.log('Current profileForm:', profileForm);
    console.log('Current profile:', profile);
    
    if (!profileForm) {
      console.error('No profileForm data!');
      setProfileSaveError('No profile data to save');
      return;
    }
    
    // Get name and email from profileForm or fallback to profile or user
    const finalName = profileForm.name || profile?.name || user?.name || '';
    const finalEmail = profileForm.email || profile?.email || user?.email || '';
    
    console.log('Final name:', finalName);
    console.log('Final email:', finalEmail);
    
    // Validate required fields
    if (!finalName || !finalEmail) {
      console.error('Validation failed - missing name or email');
      setProfileSaveError('Name and Email are required fields. Please fill them in.');
      return;
    }
    
    try {
      setSavingProfile(true);
      setProfileSaveError(null);
      setProfileSaveSuccess(false);
      
      const payload = {
        name: finalName,
        email: finalEmail,
        rollNo: profileForm.rollNo || profile?.rollNo || '',
        branch: profileForm.branch || profile?.branch || '',
        semester: profileForm.semester || profile?.semester || '',
        year: profileForm.year || profile?.year || '',
        class: profileForm.class || profile?.class || '',
        attendance: typeof profileForm.attendance !== 'undefined' ? profileForm.attendance : (profile?.attendance),
        gpa: typeof profileForm.gpa !== 'undefined' ? profileForm.gpa : (profile?.gpa),
      };
      
      // Include profile picture if it exists
      if (profilePicture || profilePicturePreview) {
        payload.profilePicture = profilePicturePreview || profilePicture;
      }
      
      console.log('=== PAYLOAD TO SAVE ===');
      console.log({
        ...payload,
        profilePicture: payload.profilePicture ? 'Image data present (' + payload.profilePicture.substring(0, 50) + '...)' : 'No image'
      });
      
      try {
        // Try to save to backend
        const updated = await updateStudentProfile(payload);
        console.log('Backend save successful:', updated);
        
        // Update states
        setProfile(updated);
        setProfileForm(updated);
        // Update local copies of attendance/gpa if returned
        if (typeof updated.attendance !== 'undefined') setProfile(prev => ({ ...prev, attendance: updated.attendance }));
        if (typeof updated.gpa !== 'undefined') setProfile(prev => ({ ...prev, gpa: updated.gpa }));
        
        // If profile picture was included and backend returned it, use that
        if (updated.profilePicture) {
          setProfilePicture(updated.profilePicture);
          localStorage.setItem('profilePicture', updated.profilePicture);
        } else if (profilePicturePreview) {
          // If backend didn't return picture but we have preview, save preview
          setProfilePicture(profilePicturePreview);
          localStorage.setItem('profilePicture', profilePicturePreview);
        }
        
        // Clear preview
        setProfilePicturePreview(null);
        
        // Save full profile to localStorage as backup
        const profileToSave = {
          ...updated,
          profilePicture: profilePicture || profilePicturePreview
        };
        localStorage.setItem('profileData', JSON.stringify(profileToSave));
        
        setProfileSaveSuccess(true);
        
        // Auto-close modal after 1.5 seconds
        setTimeout(() => {
          setIsEditingProfile(false);
        }, 1500);
      } catch (apiErr) {
        // If backend fails, save to localStorage
        console.log('Backend save failed, using localStorage:', apiErr);
        
        const localProfile = {
          ...profile,
          ...payload,
          profilePicture: profilePicturePreview || profilePicture
        };
        
        setProfile(localProfile);
        setProfileForm(localProfile);
        
        // Save profile picture
        if (profilePicturePreview || profilePicture) {
          setProfilePicture(profilePicturePreview || profilePicture);
          localStorage.setItem('profilePicture', profilePicturePreview || profilePicture);
        }
        
        // Clear preview
        setProfilePicturePreview(null);
        
        localStorage.setItem('profileData', JSON.stringify(localProfile));
        
        setProfileSaveSuccess(true);
        setProfileSaveError('Saved locally (backend unavailable)');
        
        // Auto-close modal after 1.5 seconds
        setTimeout(() => {
          setIsEditingProfile(false);
        }, 1500);
      }
    } catch (err) {
      console.error('Profile update error:', err);
      setProfileSaveError(err?.message || err?.response?.data?.message || 'Failed to update profile');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSyllabusUpload = async () => {
    if (!syllabusFile) return;

    setUploadingMindMap(true);
    try {
      const result = await uploadSyllabusForMindMap(syllabusFile);
      setMindMap(result);
      setSyllabusFile(null);
    } catch (err) {
      console.error('Error uploading syllabus:', err);
      alert(err.response?.data?.message || 'Failed to generate mind map');
    } finally {
      setUploadingMindMap(false);
    }
  };

  const openQuizForCourse = async (course) => {
    setSelectedCourse(course);
    setQuizResult(null);
    setSelectedCourseQuiz(null);
    setQuizAnswers({});
    setQuizModalOpen(true);
    try {
      const q = await getCourseQuiz(course._id || course.id || course.courseId);
      setSelectedCourseQuiz(q);
    } catch (err) {
      console.error('Failed to load quiz:', err);
      setSelectedCourseQuiz({ error: err?.response?.data?.message || 'Failed to load quiz' });
    }
  };

  const handleAnswerChange = (questionId, value) => {
    setQuizAnswers((prev) => ({ ...prev, [questionId]: value }));
  };

  const handleSubmitQuiz = async () => {
    if (!selectedCourse) return;
    setQuizSubmitting(true);
    try {
      const payload = { courseId: selectedCourse._id || selectedCourse.id || selectedCourse.courseId, answers: quizAnswers };
      const res = await submitQuiz(payload);
      setQuizResult(res);
      // update local course status if backend returns pass info
      if (res?.passed) {
        setCourses((prev) => prev.map((c) => (c._id === (selectedCourse._id || selectedCourse.id) ? { ...c, quizPassed: true } : c)));
      }
    } catch (err) {
      console.error('Quiz submit failed:', err);
      setQuizResult({ error: err?.response?.data?.message || 'Quiz submission failed' });
    } finally {
      setQuizSubmitting(false);
    }
  };

  // Download Hall Ticket as PDF
  const downloadHallTicketPDF = () => {
    if (!hallTicket && !profile) return;

    const ticket = {
      name: hallTicket?.studentName || profile?.name || 'Student',
      rollNo: hallTicket?.studentRollNo || profile?.rollNo || '',
      branch: hallTicket?.branch || profile?.branch || '',
      semester: hallTicket?.semester || profile?.semester || '',
      examName: hallTicket?.exam?.name || hallTicket?.examTitle || 'Final Examination',
      examDate: hallTicket?.exam?.date || hallTicket?.examDate || '',
      examTime: hallTicket?.exam?.time || hallTicket?.examTime || '',
      hall: hallTicket?.hallId || hallTicket?.hall || hallTicket?.room || '',
      seat: hallTicket?.seatNumber || hallTicket?.seat || '',
      qrCode: hallTicket?.qrCode || '',
      photo: profile?.profilePic || profile?.avatar || ''
    };

    // Generate QR code with comprehensive human-readable details
    // Format as plain text so Google Lens shows it nicely
    const qrTextData = `
═══════════════════════════════
    ACADEX HALL TICKET
═══════════════════════════════

STUDENT DETAILS
─────────────────────
Name: ${ticket.name}
Roll No: ${ticket.rollNo}
Branch: ${ticket.branch || 'N/A'}
Semester: ${ticket.semester || 'N/A'}

EXAM DETAILS
─────────────────────
Exam: ${ticket.examName}
Date: ${ticket.examDate ? new Date(ticket.examDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }) : 'To Be Announced'}
Time: ${ticket.examTime || 'As per schedule'}

VENUE
─────────────────────
Hall/Room: ${ticket.hall || 'TBA'}
Seat No: ${ticket.seat || 'TBA'}

STATUS: VERIFIED
═══════════════════════════════
Generated: ${new Date().toLocaleString('en-IN')}
`.trim();

    const qrSrc = ticket.qrCode || `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(qrTextData)}`;

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>Hall Ticket - ${ticket.rollNo}</title>
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body { 
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; 
            background: #f0f4f8; 
            padding: 20px;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
          .ticket {
            width: 700px;
            margin: 0 auto;
            background: white;
            border-radius: 16px;
            overflow: hidden;
            box-shadow: 0 4px 20px rgba(0,0,0,0.1);
            border: 2px solid #0d9488;
          }
          .header {
            background: linear-gradient(135deg, #0d9488 0%, #0f766e 100%);
            color: white;
            padding: 24px 32px;
            display: flex;
            justify-content: space-between;
            align-items: center;
          }
          .header-left h1 {
            font-size: 28px;
            font-weight: 700;
            margin-bottom: 4px;
          }
          .header-left p {
            opacity: 0.9;
            font-size: 14px;
          }
          .header-right {
            text-align: right;
          }
          .header-right .roll-label {
            font-size: 12px;
            opacity: 0.8;
          }
          .header-right .roll-no {
            font-size: 24px;
            font-weight: 700;
          }
          .body {
            padding: 32px;
          }
          .main-content {
            display: flex;
            gap: 24px;
          }
          .info-section {
            flex: 1;
          }
          .qr-section {
            width: 150px;
            text-align: center;
          }
          .qr-section img {
            width: 120px;
            height: 120px;
            border: 2px solid #e5e7eb;
            border-radius: 8px;
          }
          .qr-section p {
            font-size: 10px;
            color: #6b7280;
            margin-top: 8px;
          }
          .info-row {
            display: flex;
            margin-bottom: 16px;
          }
          .info-item {
            flex: 1;
          }
          .info-label {
            font-size: 11px;
            color: #6b7280;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            margin-bottom: 4px;
          }
          .info-value {
            font-size: 15px;
            font-weight: 600;
            color: #1f2937;
          }
          .exam-details {
            background: #f8fafc;
            border-radius: 12px;
            padding: 20px;
            margin-top: 24px;
            border: 1px solid #e5e7eb;
          }
          .exam-details h3 {
            font-size: 14px;
            color: #0d9488;
            margin-bottom: 16px;
            font-weight: 600;
          }
          .venue-grid {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 16px;
          }
          .venue-item {
            text-align: center;
            padding: 12px;
            background: white;
            border-radius: 8px;
            border: 1px solid #e5e7eb;
          }
          .venue-item .label {
            font-size: 10px;
            color: #6b7280;
            margin-bottom: 4px;
          }
          .venue-item .value {
            font-size: 18px;
            font-weight: 700;
            color: #0d9488;
          }
          .instructions {
            margin-top: 24px;
            padding: 16px;
            background: #fef3c7;
            border-radius: 8px;
            border-left: 4px solid #f59e0b;
          }
          .instructions h4 {
            font-size: 12px;
            font-weight: 600;
            color: #92400e;
            margin-bottom: 8px;
          }
          .instructions ul {
            font-size: 11px;
            color: #78350f;
            padding-left: 16px;
          }
          .instructions li {
            margin-bottom: 4px;
          }
          .footer {
            background: #f8fafc;
            padding: 16px 32px;
            border-top: 1px solid #e5e7eb;
            display: flex;
            justify-content: space-between;
            align-items: center;
          }
          .footer-left {
            font-size: 10px;
            color: #6b7280;
          }
          .footer-right {
            text-align: right;
          }
          .signature-line {
            width: 120px;
            border-top: 1px solid #1f2937;
            margin-top: 30px;
          }
          .signature-label {
            font-size: 10px;
            color: #6b7280;
            margin-top: 4px;
          }
          @media print {
            body { padding: 0; background: white; }
            .ticket { box-shadow: none; border: 2px solid #0d9488; }
          }
        </style>
      </head>
      <body>
        <div class="ticket">
          <div class="header">
            <div class="header-left">
              <h1>ACADEX</h1>
              <p>Examination Hall Ticket</p>
            </div>
            <div class="header-right">
              <div class="roll-label">Roll Number</div>
              <div class="roll-no">${ticket.rollNo}</div>
            </div>
          </div>
          
          <div class="body">
            <div class="main-content">
              <div class="info-section">
                <div class="info-row">
                  <div class="info-item">
                    <div class="info-label">Student Name</div>
                    <div class="info-value">${ticket.name}</div>
                  </div>
                </div>
                <div class="info-row">
                  <div class="info-item">
                    <div class="info-label">Branch</div>
                    <div class="info-value">${ticket.branch || 'N/A'}</div>
                  </div>
                  <div class="info-item">
                    <div class="info-label">Semester</div>
                    <div class="info-value">${ticket.semester || 'N/A'}</div>
                  </div>
                </div>
                <div class="info-row">
                  <div class="info-item">
                    <div class="info-label">Examination</div>
                    <div class="info-value">${ticket.examName}</div>
                  </div>
                </div>
                <div class="info-row">
                  <div class="info-item">
                    <div class="info-label">Date</div>
                    <div class="info-value">${ticket.examDate ? new Date(ticket.examDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }) : 'To Be Announced'}</div>
                  </div>
                  <div class="info-item">
                    <div class="info-label">Time</div>
                    <div class="info-value">${ticket.examTime || 'As per schedule'}</div>
                  </div>
                </div>
              </div>
              
              <div class="qr-section">
                <img src="${qrSrc}" alt="QR Code" />
                <p>Scan for verification</p>
              </div>
            </div>
            
            <div class="exam-details">
              <h3>📍 VENUE DETAILS</h3>
              <div class="venue-grid">
                <div class="venue-item">
                  <div class="label">HALL/ROOM</div>
                  <div class="value">${ticket.hall || 'TBA'}</div>
                </div>
                <div class="venue-item">
                  <div class="label">SEAT NO</div>
                  <div class="value">${ticket.seat || 'TBA'}</div>
                </div>
                <div class="venue-item">
                  <div class="label">STATUS</div>
                  <div class="value" style="color: #059669;">VALID</div>
                </div>
              </div>
            </div>
            
            <div class="instructions">
              <h4>IMPORTANT INSTRUCTIONS</h4>
              <ul>
                <li>Carry this hall ticket along with a valid photo ID (College ID / Aadhar / Passport)</li>
                <li>Report to the examination hall 30 minutes before the scheduled time</li>
                <li>Electronic devices including mobile phones are strictly prohibited</li>
                <li>Follow all examination rules and regulations</li>
              </ul>
            </div>
          </div>
          
          <div class="footer">
            <div class="footer-left">
              <p>Generated on: ${new Date().toLocaleString('en-IN')}</p>
              <p>This is a computer-generated document</p>
            </div>
            <div class="footer-right">
              <div class="signature-line"></div>
              <div class="signature-label">Controller of Examinations</div>
            </div>
          </div>
        </div>
        
        <script>
          window.onload = function() {
            setTimeout(function() {
              window.print();
            }, 500);
          };
        </script>
      </body>
      </html>
    `;

    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      alert('Please allow popups to download the hall ticket');
      return;
    }
    printWindow.document.write(html);
    printWindow.document.close();
  };

  const getEligibilityBadge = (status) => {
    const statusUpper = status?.toUpperCase() || '';
    if (statusUpper === 'ELIGIBLE') {
  return (
        <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-xs font-semibold flex items-center gap-1">
          <FaCheckCircle /> Eligible
        </span>
      );
    }
    if (statusUpper === 'CREDIT_SHORTAGE' || statusUpper.includes('CREDIT')) {
                  return (
        <span className="px-3 py-1 bg-yellow-100 text-yellow-700 rounded-full text-xs font-semibold flex items-center gap-1">
          <FaExclamationTriangle /> Credit Shortage
        </span>
      );
    }
    if (statusUpper === 'DETAINED') {
      return (
        <span className="px-3 py-1 bg-red-100 text-red-700 rounded-full text-xs font-semibold flex items-center gap-1">
          <FaTimesCircle /> Detained
        </span>
      );
    }
    return null;
  };

  const LoadingSpinner = () => (
    <div className="flex items-center justify-center p-8">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
              </div>
  );

  const sidebarItems = [
    { id: 'dashboard', label: 'Dashboard', icon: FaHome },
    { id: 'my-hallticket', label: 'My Hall Ticket', icon: FaIdCard },
    { id: 'live-classes', label: 'Live Classes', icon: FaVideo },
    { id: 'ai-learning', label: 'AI Learning Path', icon: FaBrain },
    { id: 'video-learning', label: 'Video Learning', icon: FaBook },
    { id: 'adaptive-quiz', label: 'Adaptive Quiz', icon: FaClipboardList },
    { id: 'notes-assignments', label: 'Notes & Assignments', icon: FaFileAlt },
    { id: 'attendance', label: 'Attendance & Assignments', icon: FaChartBar },
    { id: 'ai-insights', label: 'AI Insights', icon: FaLightbulb },
    { id: 'achievements', label: 'Achievements', icon: FaTrophy },
    { id: 'exams', label: 'Exams', icon: FaClipboardList },
    { id: 'payments', label: 'Fee Payment', icon: FaCreditCard },
    { id: 'hallticket', label: 'Hall Ticket', icon: FaTicketAlt },
    { id: 'seating', label: 'Seating', icon: FaChair },
    { id: 'mindmaps', label: 'Mind Maps', icon: FaBrain },
    { id: 'events', label: 'Events', icon: FaCalendar },
  ];

  return (
    <div className="min-h-screen bg-white">
      {/* Top Navbar */}
      <nav className="bg-white border-b border-gray-200 sticky top-0 z-50 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Left: Logo & Menu Toggle */}
            <div className="flex items-center gap-4">
              <button
                onClick={() => setSidebarOpen(!sidebarOpen)}
                className="lg:hidden p-2 rounded-md text-gray-600 hover:bg-gray-100"
              >
                <FaBars className="text-xl" />
              </button>
              <div className="flex items-center gap-3">
                <img
                  src="https://res.cloudinary.com/dfeyi8eom/image/upload/acadex_tz3ew5.jpg"
                  alt="ACADEX"
                  className="h-16 w-15 object-cover"
                />
                <div className="hidden sm:block">
                  <h1 className="text-xl font-bold text-gray-900">ACADEX</h1>
                  <p className="text-xs text-gray-500">Student Portal</p>
                </div>
                <h1 className="sr-only">ACADEX</h1>
              </div>
            </div>

            {/* Right: Notifications & Profile */}
            <div className="flex items-center gap-4">
              {/* Notifications */}
              <div className="relative">
                <button
                  onClick={() => setShowNotifications(!showNotifications)}
                  className="p-2 rounded-md text-gray-600 hover:bg-gray-100 relative"
                >
                  <FaBell className="text-xl" />
                  {notifications.length > 0 && (
                    <span className="absolute top-0 right-0 inline-flex items-center justify-center px-1.5 py-0.5 text-xs font-bold text-white bg-red-500 rounded-full">
                      {notifications.length > 99 ? '99+' : notifications.length}
                    </span>
                  )}
                </button>

                {/* Notifications Dropdown */}
                {showNotifications && (
                  <div className="absolute right-0 mt-2 w-80 bg-white rounded-lg shadow-xl border border-gray-200 z-50 max-h-96 overflow-y-auto">
                    <div className="p-4 border-b border-gray-200">
                      <h3 className="font-semibold text-gray-900">Notifications</h3>
                    </div>
                    <div className="divide-y divide-gray-200">
                      {notifications.length > 0 ? (
                        notifications.map((notif, idx) => (
                          <div key={idx} className="p-4 hover:bg-gray-50">
                            <p className="text-sm text-gray-900">{notif.message || notif.title}</p>
                            <p className="text-xs text-gray-500 mt-1">
                              {new Date(notif.createdAt || notif.date).toLocaleString()}
                            </p>
                          </div>
                        ))
                      ) : (
                        <div className="p-4 text-center text-gray-500 text-sm">No notifications</div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Profile Dropdown */}
              <div className="relative">
                <button
                  onClick={() => {
                    setShowProfileDropdown(!showProfileDropdown);
                    setShowNotifications(false);
                  }}
                  className="hidden sm:flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-gray-100 transition-colors"
                >
                  {profilePicture ? (
                    <img
                      src={profilePicture}
                      alt="Profile"
                      className="w-8 h-8 rounded-full object-cover border-2 border-gray-200"
                    />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-white font-semibold text-sm">
                      {(profile?.name || user?.name)?.charAt(0)?.toUpperCase() || 'S'}
                    </div>
                  )}
                  <span className="text-sm font-medium text-gray-700">
                    {profile?.name || user?.name || 'Student'}
                  </span>
                  <FaChevronDown className={`text-xs text-gray-500 transition-transform ${showProfileDropdown ? 'rotate-180' : ''}`} />
                </button>

                {/* Profile Dropdown Menu */}
                {showProfileDropdown && (
                  <>
                    <div
                      className="fixed inset-0 z-40"
                      onClick={() => setShowProfileDropdown(false)}
                    />
                    <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-xl border border-gray-200 z-50">
                      <div className="py-2">
                    <button
                          onClick={() => {
                            setActiveSection('profile');
                            setShowProfileDropdown(false);
                          }}
                          className="w-full px-4 py-2 text-left hover:bg-gray-50 flex items-center gap-3 text-gray-700 transition-colors"
                        >
                          <FaUser className="text-sm" />
                          <span className="text-sm font-medium">Profile</span>
                    </button>
                    <button
                          onClick={() => {
                            handleLogout();
                            setShowProfileDropdown(false);
                          }}
                          className="w-full px-4 py-2 text-left hover:bg-red-50 flex items-center gap-3 text-red-600 transition-colors"
                        >
                          <FaSignOutAlt className="text-sm" />
                          <span className="text-sm font-medium">Logout</span>
                    </button>
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* Mobile Profile Button */}
              <div className="sm:hidden relative">
                    <button
                  onClick={() => {
                    setShowProfileDropdown(!showProfileDropdown);
                    setShowNotifications(false);
                  }}
                  className="p-2 rounded-md text-gray-600 hover:bg-gray-100"
                >
                  {profilePicture ? (
                    <img
                      src={profilePicture}
                      alt="Profile"
                      className="w-8 h-8 rounded-full object-cover border-2 border-gray-200"
                    />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-white font-semibold text-sm">
                      {(profile?.name || user?.name)?.charAt(0)?.toUpperCase() || 'S'}
                    </div>
                  )}
                    </button>

                {/* Mobile Profile Dropdown */}
                {showProfileDropdown && (
                  <>
                    <div
                      className="fixed inset-0 z-40"
                      onClick={() => setShowProfileDropdown(false)}
                    />
                    <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-xl border border-gray-200 z-50">
                      <div className="py-2">
                        <div className="px-4 py-2 border-b border-gray-200">
                          <p className="text-sm font-semibold text-gray-900">{profile?.name || user?.name || 'Student'}</p>
                          <p className="text-xs text-gray-500">{profile?.email || user?.email || ''}</p>
                        </div>
                    <button
                          onClick={() => {
                            setActiveSection('profile');
                            setShowProfileDropdown(false);
                          }}
                          className="w-full px-4 py-2 text-left hover:bg-gray-50 flex items-center gap-3 text-gray-700 transition-colors"
                        >
                          <FaUser className="text-sm" />
                          <span className="text-sm font-medium">Profile</span>
                        </button>
                        <button
                          onClick={() => {
                            handleLogout();
                            setShowProfileDropdown(false);
                          }}
                          className="w-full px-4 py-2 text-left hover:bg-red-50 flex items-center gap-3 text-red-600 transition-colors"
                        >
                          <FaSignOutAlt className="text-sm" />
                          <span className="text-sm font-medium">Logout</span>
                    </button>
                  </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </nav>
      
      {/* ChatBot */}
      <ChatBot />

      <div className="flex">
        {/* Sidebar */}
          <aside
          className={`${
            sidebarOpen ? 'translate-x-0' : '-translate-x-full'
          } lg:translate-x-0 fixed lg:static inset-y-0 left-0 z-40 w-64 bg-white border-r border-gray-200 transition-transform duration-300 ease-in-out pt-16 lg:pt-0`}
        >
          <div className="h-full overflow-y-auto py-4">
            <nav className="space-y-1 px-3">
              {sidebarItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeSection === item.id;
                  return (
                    <button
                    key={item.id}
                      onClick={() => {
                      setActiveSection(item.id);
                        setMobileMenuOpen(false);
                      }}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left transition-colors ${
                      isActive
                        ? 'bg-blue-50 text-blue-600 font-semibold'
                        : 'text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    <Icon className="text-lg" />
                    <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>
          </aside>

        {/* Mobile Overlay */}
        {mobileMenuOpen && (
          <div
            className="fixed inset-0 bg-black bg-opacity-50 z-30 lg:hidden"
            onClick={() => setMobileMenuOpen(false)}
          />
        )}

        {/* Main Content */}
        <main className="flex-1 p-6 lg:p-8">
              {loading ? (
            <LoadingSpinner />
          ) : error ? (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700">
              {error}
            </div>
          ) : (
            <>
              {/* Dashboard Section */}
              {activeSection === 'dashboard' && (
                <div className="space-y-6">
                  {/* Section 1: Student Profile Card */}
                  <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
                    <h2 className="text-xl font-semibold text-gray-900 mb-4">Student Profile</h2>
                    {profile ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <p className="text-sm text-gray-600">Name</p>
                          <p className="text-lg font-semibold text-gray-900">{profile.name}</p>
                    </div>
                        <div>
                          <p className="text-sm text-gray-600">Roll Number</p>
                          <p className="text-lg font-semibold text-gray-900">{profile.rollNo}</p>
                  </div>
                    <div>
                          <p className="text-sm text-gray-600">Branch</p>
                          <p className="text-lg font-semibold text-gray-900">{profile.branch}</p>
                    </div>
                        <div>
                          <p className="text-sm text-gray-600">Semester</p>
                          <p className="text-lg font-semibold text-gray-900">{profile.semester}</p>
                      </div>
                        <div className="md:col-span-2">
                          <p className="text-sm text-gray-600 mb-2">Eligibility Status</p>
                          {getEligibilityBadge(profile.eligibilityStatus)}
                      </div>
                    </div>
                    ) : (
                      <p className="text-gray-500">No profile data available</p>
                    )}
                  </div>

                  {/* Section 2: Next Exam Countdown */}
                  <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm">
                    <h2 className="text-xl font-semibold text-gray-900 mb-4">Next Exam</h2>
                    {countdown ? (
                      <div>
                        <div className="flex items-center gap-2 mb-4">
                          <FaClock className="text-blue-600" />
                          <p className="text-lg font-semibold text-gray-900">
                            {exams.find((e) => {
                              const examDate = new Date(e.date);
                              return examDate > new Date() && e.status === 'Upcoming';
                            })?.subject || 'Upcoming Exam'}
                        </p>
                      </div>
                        <div className="grid grid-cols-4 gap-4">
                          <div className="text-center bg-white rounded-lg p-4">
                            <p className="text-3xl font-bold text-blue-600">{countdown.days}</p>
                            <p className="text-xs text-gray-600 mt-1">Days</p>
                        </div>
                          <div className="text-center bg-white rounded-lg p-4">
                            <p className="text-3xl font-bold text-blue-600">{countdown.hours}</p>
                            <p className="text-xs text-gray-600 mt-1">Hours</p>
                        </div>
                          <div className="text-center bg-white rounded-lg p-4">
                            <p className="text-3xl font-bold text-blue-600">{countdown.minutes}</p>
                            <p className="text-xs text-gray-600 mt-1">Minutes</p>
                      </div>
                          <div className="text-center bg-white rounded-lg p-4">
                            <p className="text-3xl font-bold text-blue-600">{countdown.seconds}</p>
                            <p className="text-xs text-gray-600 mt-1">Seconds</p>
                    </div>
                    </div>
                        <p className="text-sm text-gray-600 mt-4">
                          Exam Date:{' '}
                          {new Date(
                            exams.find((e) => {
                              const examDate = new Date(e.date);
                              return examDate > new Date() && e.status === 'Upcoming';
                            })?.date
                          ).toLocaleString()}
                        </p>
                </div>
                    ) : (
                      <p className="text-gray-500">No upcoming exams</p>
                    )}
                  </div>

                  {/* Section 3: Quick Action Cards */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <button
                      onClick={() => setActiveSection('hallticket')}
                      className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm hover:shadow-md transition-shadow text-left"
                    >
                      <FaTicketAlt className="text-3xl text-blue-600 mb-3" />
                      <h3 className="font-semibold text-gray-900 mb-1">Download Hall Ticket</h3>
                      <p className="text-sm text-gray-600">Get your exam hall ticket</p>
                            </button>

                    <button
                      onClick={() => setActiveSection('seating')}
                      className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm hover:shadow-md transition-shadow text-left"
                    >
                      <FaChair className="text-3xl text-purple-600 mb-3" />
                      <h3 className="font-semibold text-gray-900 mb-1">View Seating</h3>
                      <p className="text-sm text-gray-600">Check your seat allocation</p>
                    </button>

                    <button
                      onClick={() => setActiveSection('mindmaps')}
                      className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm hover:shadow-md transition-shadow text-left"
                    >
                      <FaUpload className="text-3xl text-green-600 mb-3" />
                      <h3 className="font-semibold text-gray-900 mb-1">Upload Syllabus</h3>
                      <p className="text-sm text-gray-600">Generate mind map</p>
                    </button>

                    <button
                      onClick={() => setActiveSection('events')}
                      className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm hover:shadow-md transition-shadow text-left"
                    >
                      <FaCalendar className="text-3xl text-orange-600 mb-3" />
                      <h3 className="font-semibold text-gray-900 mb-1">View Events</h3>
                      <p className="text-sm text-gray-600">Academic calendar</p>
                    </button>
                </div>

                  {/* ========== MY HALL TICKET SECTION (Simple QR) ========== */}
                  {simpleHallTicket && (
                    <div className="bg-white border-2 border-indigo-200 rounded-xl shadow-lg overflow-hidden">
                      <div className="bg-gradient-to-r from-indigo-600 to-purple-600 px-6 py-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <FaIdCard className="text-3xl text-white" />
                            <div>
                              <h2 className="text-xl font-bold text-white">My Hall Ticket</h2>
                              <p className="text-indigo-100 text-sm">Scan QR with Google Scanner</p>
                            </div>
                          </div>
                          <button
                            onClick={() => {
                              // Download hall ticket as image
                              const link = document.createElement('a');
                              link.download = `HallTicket_${simpleHallTicket.student?.rollNo || 'student'}.png`;
                              link.href = simpleHallTicket.qrCode;
                              link.click();
                            }}
                            className="flex items-center gap-2 px-4 py-2 bg-white text-indigo-700 rounded-lg font-semibold hover:bg-indigo-50 transition-colors"
                          >
                            <FaDownload />
                            Download
                          </button>
                        </div>
                      </div>
                      <div className="p-6">
                        <div className="flex flex-col md:flex-row gap-6">
                          {/* Student Details */}
                          <div className="flex-1 space-y-3">
                            <div className="grid grid-cols-2 gap-4">
                              <div>
                                <p className="text-xs text-gray-500 uppercase tracking-wide">Student Name</p>
                                <p className="text-lg font-bold text-gray-900">{simpleHallTicket.student?.name}</p>
                              </div>
                              <div>
                                <p className="text-xs text-gray-500 uppercase tracking-wide">Roll Number</p>
                                <p className="text-lg font-bold text-indigo-600">{simpleHallTicket.student?.rollNo}</p>
                              </div>
                              <div>
                                <p className="text-xs text-gray-500 uppercase tracking-wide">Branch</p>
                                <p className="font-semibold text-gray-800">{simpleHallTicket.student?.branch}</p>
                              </div>
                              <div>
                                <p className="text-xs text-gray-500 uppercase tracking-wide">Year</p>
                                <p className="font-semibold text-gray-800">{simpleHallTicket.student?.year}</p>
                              </div>
                              <div>
                                <p className="text-xs text-gray-500 uppercase tracking-wide">Section</p>
                                <p className="font-semibold text-gray-800">{simpleHallTicket.student?.section}</p>
                              </div>
                            </div>
                            {/* QR Text Preview */}
                            <div className="mt-4 p-3 bg-gray-50 rounded-lg border border-gray-200">
                              <p className="text-xs text-gray-500 mb-2 font-semibold">QR Content (Plain Text):</p>
                              <pre className="text-xs text-gray-700 font-mono whitespace-pre-wrap">{simpleHallTicket.qrText}</pre>
                            </div>
                          </div>
                          {/* QR Code */}
                          <div className="flex flex-col items-center">
                            <div className="bg-white border-2 border-indigo-200 rounded-xl p-4 shadow-md">
                              <img 
                                src={simpleHallTicket.qrCode} 
                                alt="Hall Ticket QR Code" 
                                className="w-48 h-48"
                              />
                            </div>
                            <p className="text-xs text-gray-500 mt-3 text-center">
                              📱 Scan with Google Lens/Scanner
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* ========== LIVE CLASSES PREVIEW ========== */}
                  {liveClasses && liveClasses.length > 0 && (
                    <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
                      <div className="flex items-center justify-between mb-4">
                        <h2 className="text-xl font-semibold text-gray-900 flex items-center gap-2">
                          <FaVideo className="text-blue-600" />
                          Upcoming Live Classes
                        </h2>
                        <button
                          onClick={() => setActiveSection('live-classes')}
                          className="text-sm text-blue-600 hover:text-blue-700 font-semibold flex items-center gap-1"
                        >
                          View All <FaChevronRight />
                        </button>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {liveClasses.slice(0, 3).map((lc) => {
                          const schedDate = new Date(lc.scheduledDate);
                          const isToday = schedDate.toDateString() === new Date().toDateString();
                          return (
                            <div key={lc._id} className={`border rounded-lg p-4 ${isToday ? 'border-green-400 bg-green-50' : 'border-gray-200'}`}>
                              <div className="flex items-start justify-between mb-2">
                                <h3 className="font-semibold text-gray-900">{lc.title || lc.subject}</h3>
                                {isToday && <span className="text-xs bg-green-600 text-white px-2 py-1 rounded-full">Today</span>}
                              </div>
                              <p className="text-sm text-gray-600 mb-2">{lc.faculty?.name || lc.facultyName}</p>
                              <div className="flex items-center gap-2 text-xs text-gray-500">
                                <FaClock />
                                <span>{schedDate.toLocaleDateString()} at {lc.startTime || lc.time}</span>
                              </div>
                              {(lc.meetingLink || lc.meetLink) && (
                                <a
                                  href={lc.meetingLink || lc.meetLink}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="mt-3 inline-flex items-center gap-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-lg transition-colors"
                                >
                                  <FaVideo /> Join Class
                                </a>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Section: Courses Module */}
                  <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm lg:col-span-2">
                    <h2 className="text-xl font-semibold text-gray-900 mb-4">Courses & Quizzes</h2>
                    {coursesLoading ? (
                      <LoadingSpinner />
                    ) : courses.length > 0 ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {courses.map((course) => {
                          const passed = course.quizPassed || course.quiz?.passed || course.passed;
                          return (
                            <div key={course._id || course.id || course.courseId} className="bg-white border border-gray-100 rounded-lg p-4 shadow-sm">
                              <div className="flex items-start justify-between gap-3">
                                <div>
                                  <h3 className="font-semibold text-gray-900">{course.name || course.title || course.courseName}</h3>
                                  <p className="text-sm text-gray-500">{course.code || course.courseCode || ''}</p>
                                  <div className="mt-3 flex items-center gap-2">
                                    <span className={`text-xs px-2 py-1 rounded-full ${passed ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'}`}>
                                      {passed ? 'Quiz Passed' : 'Quiz Pending'}
                                    </span>
                                    {typeof course.progress !== 'undefined' && (
                                      <span className="text-xs text-gray-500">Progress: {course.progress}%</span>
                                    )}
                                  </div>
                                </div>
                                <div className="flex flex-col items-end gap-2">
                                  <button
                                    onClick={() => openQuizForCourse(course)}
                                    className={`px-3 py-1 rounded-lg text-sm font-medium ${passed ? 'bg-gray-200 text-gray-700' : 'bg-blue-600 text-white hover:bg-blue-700'}`}
                                  >
                                    {passed ? 'View Result' : 'Take Quiz'}
                                  </button>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="text-gray-500">No courses found</p>
                    )}
                  </div>

                  {/* Section 4: Exam Schedule Table */}
                  <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
                    <h2 className="text-xl font-semibold text-gray-900 mb-4">Exam Schedule</h2>
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead>
                          <tr className="border-b border-gray-200">
                            <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Subject</th>
                            <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Date</th>
                            <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Time</th>
                            <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Exam Type</th>
                            <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200">
                          {exams.length > 0 ? (
                            exams.map((exam, idx) => (
                              <tr key={idx} className="hover:bg-gray-50">
                                <td className="py-3 px-4 text-sm text-gray-900">{exam.subject}</td>
                                <td className="py-3 px-4 text-sm text-gray-600">
                                  {new Date(exam.date).toLocaleDateString()}
                                </td>
                                <td className="py-3 px-4 text-sm text-gray-600">{exam.time}</td>
                                <td className="py-3 px-4 text-sm text-gray-600">{exam.examType}</td>
                                <td className="py-3 px-4">
                                  <span
                                    className={`px-2 py-1 rounded-full text-xs font-semibold ${
                                      exam.status === 'Upcoming'
                                        ? 'bg-blue-100 text-blue-700'
                                        : exam.status === 'Completed'
                                        ? 'bg-green-100 text-green-700'
                                        : 'bg-gray-100 text-gray-700'
                                    }`}
                                  >
                                    {exam.status}
                            </span>
                                </td>
                              </tr>
                      ))
                    ) : (
                            <tr>
                              <td colSpan="5" className="py-8 text-center text-gray-500">
                                No exams scheduled
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                </div>

                  {/* Section 5: Adaptive AI Mind Map Learning */}
                  <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
                    <h2 className="text-xl font-semibold text-gray-900 mb-4">AI Mind Map Learning</h2>
                    {mindMap ? (
                      <div className="space-y-4">
                        <div className="bg-gray-50 rounded-lg p-4">
                          <h3 className="font-semibold text-gray-900 mb-2">Mind Map Structure</h3>
                          <div className="text-sm text-gray-700 whitespace-pre-wrap">
                            {JSON.stringify(mindMap, null, 2)}
                </div>
              </div>
                        <button className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors">
                          Last-Minute Revision Mode
                        </button>
                </div>
                    ) : (
                      <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
                        <FaUpload className="text-4xl text-gray-400 mx-auto mb-4" />
                        <p className="text-gray-600 mb-4">Upload syllabus PDF to generate mind map</p>
                        <input
                          type="file"
                          accept=".pdf"
                          onChange={(e) => setSyllabusFile(e.target.files[0])}
                          className="mb-4"
                        />
                        {syllabusFile && (
                    <button
                            onClick={handleSyllabusUpload}
                            disabled={uploadingMindMap}
                            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
                          >
                            {uploadingMindMap ? 'Generating...' : 'Generate Mind Map'}
                    </button>
                        )}
                </div>
                    )}
                </div>

                  {/* Section 6: Notifications Panel */}
                  <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
                    <div className="flex items-center justify-between mb-4">
                      <h2 className="text-xl font-semibold text-gray-900 flex items-center gap-2">
                        <FaBell className="text-blue-600" />
                        Recent Notifications
                      </h2>
                      {notifications.length > 0 && (
                        <span className="px-2 py-1 bg-red-500 text-white text-xs font-bold rounded-full">
                          {notifications.length}
                        </span>
                      )}
                    </div>
                    <div className="space-y-3">
                      {notifications.length > 0 ? (
                        notifications.slice(0, 8).map((notif, idx) => (
                          <div 
                            key={notif._id || idx} 
                            className={`p-4 rounded-lg border transition-all ${
                              notif.type === 'event' || notif.isNew
                                ? 'bg-blue-50 border-blue-200'
                                : 'bg-gray-50 border-gray-200'
                            }`}
                          >
                            <div className="flex items-start gap-3">
                              {notif.type === 'event' && notif.event?.posterURL && (
                                <div className="w-16 h-16 rounded-lg overflow-hidden bg-gray-100 flex-shrink-0">
                                  <SafeImg 
                                    src={notif.event.posterURL} 
                                    alt={notif.event.title}
                                    className="w-full h-full object-cover"
                                  />
                                </div>
                              )}
                              <div className="flex-1 min-w-0">
                                <div className="flex items-start justify-between gap-2">
                                  <div className="flex-1">
                                    <p className="text-sm font-semibold text-gray-900">{notif.title || 'Notification'}</p>
                                    <p className="text-sm text-gray-700 mt-1">{notif.message}</p>
                                  </div>
                                  {notif.isNew && (
                                    <span className="px-2 py-0.5 bg-green-500 text-white text-xs font-bold rounded-full flex-shrink-0">
                                      NEW
                                    </span>
                                  )}
                                </div>
                                <div className="flex items-center justify-between mt-2">
                                  <p className="text-xs text-gray-500">
                                    {new Date(notif.createdAt || notif.date).toLocaleString('en-US', { 
                                      month: 'short', 
                                      day: 'numeric', 
                                      hour: '2-digit', 
                                      minute: '2-digit' 
                                    })}
                                  </p>
                                  {notif.event && (
                                    <button 
                                      onClick={() => navigate('/student/events')}
                                      className="px-3 py-1 bg-blue-600 text-white text-xs font-semibold rounded-lg hover:bg-blue-700 transition-colors"
                                    >
                                      View Event
                                    </button>
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className="text-center py-8">
                          <FaBell className="text-4xl text-gray-300 mx-auto mb-3" />
                          <p className="text-gray-500">No notifications yet</p>
                          <p className="text-xs text-gray-400 mt-1">You'll be notified about new events and updates</p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Section 7: Events & Academic Calendar */}
                  <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
                    <div className="flex items-center justify-between mb-6">
                      <div className="flex items-center gap-3">
                        <FaCalendar className="text-2xl text-blue-600" />
                        <h2 className="text-xl font-semibold text-gray-900">Upcoming Events</h2>
                      </div>
                      <button
                        onClick={() => navigate('/student/events')}
                        className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 transition-colors"
                      >
                        View All
                      </button>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {events.length > 0 ? (
                        events.slice(0, 6).map((event, idx) => (
                          <div key={event._id || idx} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow bg-white">
                            {event.posterURL && (
                              <div className="w-full h-32 mb-3 rounded-lg overflow-hidden bg-gray-100">
                                <SafeImg
                                  src={event.posterURL}
                                  alt={event.title}
                                  className="w-full h-full object-cover"
                                />
                              </div>
                            )}
                            <h3 className="font-bold text-gray-900 mb-2 text-lg">{event.title}</h3>
                            <p className="text-sm text-gray-600 mb-3 line-clamp-2">{event.description}</p>
                            <div className="space-y-2 mb-3">
                              <div className="flex items-center gap-2 text-xs text-gray-500">
                                <FaCalendar className="text-blue-500" />
                                <span>{new Date(event.date || event.eventDate).toLocaleDateString('en-US', { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' })}</span>
                              </div>
                              {event.time && (
                                <div className="flex items-center gap-2 text-xs text-gray-500">
                                  <FaClock className="text-green-500" />
                                  <span>{event.time}</span>
                                </div>
                              )}
                              {event.venue && (
                                <div className="flex items-center gap-2 text-xs text-gray-500">
                                  <FaMapMarkedAlt className="text-purple-500" />
                                  <span>{event.venue}</span>
                                </div>
                              )}
                              {event.category && (
                                <span className="inline-block px-2 py-1 bg-blue-100 text-blue-700 rounded text-xs font-semibold">
                                  {event.category}
                                </span>
                              )}
                            </div>
                            <div className="flex items-center justify-between pt-3 border-t border-gray-200">
                              <span className="text-xs text-gray-500">
                                {event.registrations?.length || 0} registered
                              </span>
                              <button
                                onClick={() => navigate(`/student/events`)}
                                className="px-3 py-1 bg-green-600 text-white rounded-lg text-xs font-semibold hover:bg-green-700 transition-colors"
                              >
                                View Details
                              </button>
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className="col-span-full text-center py-12">
                          <FaCalendar className="text-6xl text-gray-300 mx-auto mb-4" />
                          <p className="text-gray-500 text-lg">No upcoming events</p>
                          <p className="text-gray-400 text-sm mt-2">Check back later for new events and activities</p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Section 8: QR Exam Entry */}
                  {hallTicket && (
                    <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
                      <h2 className="text-xl font-semibold text-gray-900 mb-4">QR Exam Entry</h2>
                      <div className="flex flex-col md:flex-row items-center gap-6">
                        {hallTicket.qrCode && (
                          <div className="flex-shrink-0">
                            <SafeImg src={hallTicket.qrCode} alt="QR Code" className="w-48 h-48" />
                </div>
                        )}
                        <div className="flex-1">
                          <div className="mb-4">
                            <p className="text-sm text-gray-600 mb-1">Verification Status</p>
                            <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm font-semibold">
                              {hallTicket.verified ? 'Verified' : 'Not Verified'}
                            </span>
              </div>
                          <p className="text-sm text-gray-600">
                            Scan this QR code at the exam hall entrance for quick verification.
                          </p>
            </div>
                  </div>
                </div>
                  )}
                  </div>
              )}

              {/* Exams Section */}
              {activeSection === 'exams' && (
                <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
                  <h2 className="text-xl font-semibold text-gray-900 mb-4">All Exams</h2>
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-gray-200">
                          <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Subject</th>
                          <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Date</th>
                          <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Time</th>
                          <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Exam Type</th>
                          <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200">
                        {exams.length > 0 ? (
                          exams.map((exam, idx) => (
                            <tr key={idx} className="hover:bg-gray-50">
                              <td className="py-3 px-4 text-sm text-gray-900">{exam.subject}</td>
                              <td className="py-3 px-4 text-sm text-gray-600">
                                {new Date(exam.date).toLocaleDateString()}
                              </td>
                              <td className="py-3 px-4 text-sm text-gray-600">{exam.time}</td>
                              <td className="py-3 px-4 text-sm text-gray-600">{exam.examType}</td>
                              <td className="py-3 px-4">
                                <span
                                  className={`px-2 py-1 rounded-full text-xs font-semibold ${
                                    exam.status === 'Upcoming'
                                      ? 'bg-blue-100 text-blue-700'
                                      : exam.status === 'Completed'
                                      ? 'bg-green-100 text-green-700'
                                      : 'bg-gray-100 text-gray-700'
                                  }`}
                                >
                                  {exam.status}
                                </span>
                              </td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td colSpan="5" className="py-8 text-center text-gray-500">
                              No exams scheduled
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                </div>
              </div>
            )}

              {/* Hall Ticket Section - V2 QR-Based System */}
              {activeSection === 'hallticket' && (
                <div className="space-y-6">
                  {/* Header */}
                  <div className="bg-gradient-to-r from-purple-600 to-indigo-700 rounded-2xl p-6 text-white shadow-lg">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className="bg-white/20 p-4 rounded-xl">
                          <FaTicketAlt className="text-3xl" />
                        </div>
                        <div>
                          <h1 className="text-2xl font-bold">QR Hall Tickets</h1>
                          <p className="text-purple-100">Scan QR with Google Lens to verify instantly</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-purple-200 text-sm">Total Tickets</p>
                        <p className="text-3xl font-bold">{hallTicketsV2.length}</p>
                      </div>
                    </div>
                  </div>

                  {/* Generate New Ticket Section */}
                  {exams.length > 0 && (
                    <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
                      <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                        <FaTicketAlt className="text-purple-600" />
                        Generate Hall Ticket for Exam
                      </h3>
                      <div className="flex gap-4 items-end">
                        <div className="flex-1">
                          <label className="block text-sm font-medium text-gray-700 mb-2">Select Exam</label>
                          <select
                            value={selectedExamForTicket || ''}
                            onChange={(e) => setSelectedExamForTicket(e.target.value)}
                            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                          >
                            <option value="">-- Select an exam --</option>
                            {exams.map((exam) => (
                              <option key={exam._id} value={exam._id}>
                                {exam.title || exam.name} - {exam.examDate ? new Date(exam.examDate).toLocaleDateString() : exam.date}
                              </option>
                            ))}
                          </select>
                        </div>
                        <button
                          onClick={async () => {
                            if (!selectedExamForTicket) {
                              alert('Please select an exam first');
                              return;
                            }
                            setGeneratingTicket(true);
                            try {
                              const result = await generateHallTicketV2(selectedExamForTicket);
                              if (result.success) {
                                setHallTicketsV2(prev => [result.hallTicket, ...prev]);
                                alert('Hall ticket generated successfully!');
                                setSelectedExamForTicket(null);
                              } else {
                                alert(result.message || 'Failed to generate hall ticket');
                              }
                            } catch (err) {
                              console.error('Error generating ticket:', err);
                              alert(err.response?.data?.message || 'Failed to generate hall ticket');
                            } finally {
                              setGeneratingTicket(false);
                            }
                          }}
                          disabled={generatingTicket || !selectedExamForTicket}
                          className="px-6 py-3 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-lg font-semibold hover:from-purple-700 hover:to-indigo-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                        >
                          {generatingTicket ? (
                            <>
                              <FaClock className="animate-spin" />
                              Generating...
                            </>
                          ) : (
                            <>
                              <FaTicketAlt />
                              Generate Ticket
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Hall Tickets List */}
                  {hallTicketsV2.length > 0 ? (
                    <div className="space-y-4">
                      {hallTicketsV2.map((ticket) => (
                        <div key={ticket.ticketId} className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
                          {/* Ticket Header */}
                          <div className="bg-gradient-to-r from-purple-600 to-indigo-600 px-6 py-4 text-white">
                            <div className="flex justify-between items-center">
                              <div>
                                <h3 className="text-xl font-bold">ACADEX</h3>
                                <p className="text-purple-100 text-sm">QR-Based Hall Ticket</p>
                              </div>
                              <div className="text-right">
                                <p className="text-purple-200 text-xs">Roll Number</p>
                                <p className="text-2xl font-bold">{ticket.studentDetails?.rollNumber}</p>
                              </div>
                            </div>
                          </div>

                          {/* Ticket Body */}
                          <div className="p-6">
                            <div className="flex gap-6">
                              {/* Student & Exam Info */}
                              <div className="flex-1 space-y-4">
                                <div className="grid grid-cols-2 gap-4">
                                  <div>
                                    <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Student Name</p>
                                    <p className="text-lg font-semibold text-gray-900">{ticket.studentDetails?.name}</p>
                                  </div>
                                  <div>
                                    <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Department</p>
                                    <p className="text-lg font-semibold text-gray-900">{ticket.studentDetails?.department || 'N/A'}</p>
                                  </div>
                                  <div>
                                    <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Semester</p>
                                    <p className="font-semibold text-gray-900">{ticket.studentDetails?.semester || 'N/A'}</p>
                                  </div>
                                  <div>
                                    <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Email</p>
                                    <p className="font-semibold text-gray-900 text-sm">{ticket.studentDetails?.email || 'N/A'}</p>
                                  </div>
                                </div>

                                {/* Exam Details */}
                                <div className="bg-purple-50 rounded-lg p-4 border border-purple-100">
                                  <h4 className="text-sm font-semibold text-purple-700 mb-3 flex items-center gap-2">
                                    <FaClipboardList /> EXAM DETAILS
                                  </h4>
                                  <div className="grid grid-cols-2 gap-3">
                                    <div>
                                      <p className="text-xs text-gray-500 mb-1">Examination</p>
                                      <p className="font-semibold text-gray-800">{ticket.examDetails?.examName}</p>
                                    </div>
                                    <div>
                                      <p className="text-xs text-gray-500 mb-1">Subject</p>
                                      <p className="font-semibold text-gray-800">{ticket.examDetails?.subject || 'N/A'}</p>
                                    </div>
                                    <div>
                                      <p className="text-xs text-gray-500 mb-1">Date</p>
                                      <p className="font-semibold text-purple-700">
                                        {ticket.examDetails?.examDate 
                                          ? new Date(ticket.examDetails.examDate).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
                                          : 'TBA'}
                                      </p>
                                    </div>
                                    <div>
                                      <p className="text-xs text-gray-500 mb-1">Time</p>
                                      <p className="font-semibold text-purple-700">{ticket.examDetails?.examTime || 'TBA'}</p>
                                    </div>
                                  </div>
                                </div>

                                {/* Venue Details */}
                                <div className="bg-amber-50 rounded-lg p-4 border border-amber-100">
                                  <h4 className="text-sm font-semibold text-amber-700 mb-3 flex items-center gap-2">
                                    <FaMapMarkedAlt /> VENUE & SEATING
                                  </h4>
                                  <div className="grid grid-cols-3 gap-3">
                                    <div className="text-center p-3 bg-white rounded-lg border border-amber-200">
                                      <p className="text-xs text-gray-500 mb-1">Hall/Room</p>
                                      <p className="text-xl font-bold text-amber-700">{ticket.venueDetails?.hallNumber || 'TBA'}</p>
                                    </div>
                                    <div className="text-center p-3 bg-white rounded-lg border border-amber-200">
                                      <p className="text-xs text-gray-500 mb-1">Seat No.</p>
                                      <p className="text-xl font-bold text-amber-700">{ticket.venueDetails?.seatNumber || 'TBA'}</p>
                                    </div>
                                    <div className="text-center p-3 bg-white rounded-lg border border-amber-200">
                                      <p className="text-xs text-gray-500 mb-1">Building</p>
                                      <p className="text-xl font-bold text-amber-700">{ticket.venueDetails?.building || 'TBA'}</p>
                                    </div>
                                  </div>
                                </div>
                              </div>

                              {/* QR Code Section */}
                              <div className="w-56 text-center flex flex-col items-center">
                                {ticket.qrCodeURL ? (
                                  <div className="bg-white border-2 border-purple-200 rounded-xl p-4 shadow-sm">
                                    <img 
                                      src={ticket.qrCodeURL} 
                                      alt="QR Code" 
                                      className="w-40 h-40 mx-auto"
                                    />
                                    <p className="text-xs text-gray-500 mt-3 font-medium">📱 Scan with Google Lens</p>
                                    <p className="text-xs text-purple-600 font-semibold">to verify ticket</p>
                                  </div>
                                ) : (
                                  <div className="bg-gray-100 border-2 border-dashed border-gray-300 rounded-xl p-8 w-48 h-48 flex items-center justify-center">
                                    <p className="text-xs text-gray-400">QR Loading...</p>
                                  </div>
                                )}
                                
                                {/* Status Badges */}
                                <div className="mt-4 space-y-2">
                                  <span className={`inline-flex items-center gap-1 px-4 py-2 rounded-full text-sm font-semibold ${
                                    ticket.status === 'active' || ticket.status === 'verified'
                                      ? 'bg-green-100 text-green-700'
                                      : ticket.status === 'downloaded'
                                        ? 'bg-blue-100 text-blue-700'
                                        : 'bg-gray-100 text-gray-700'
                                  }`}>
                                    <FaCheckCircle /> {ticket.status?.toUpperCase() || 'ACTIVE'}
                                  </span>
                                  <span className={`block text-xs font-medium ${
                                    ticket.paymentStatus === 'paid' || ticket.paymentStatus === 'waived'
                                      ? 'text-green-600'
                                      : 'text-yellow-600'
                                  }`}>
                                    Payment: {ticket.paymentStatus?.toUpperCase()}
                                  </span>
                                </div>

                                {/* Ticket ID */}
                                <p className="mt-3 text-xs text-gray-400 font-mono">{ticket.ticketId}</p>
                              </div>
                            </div>

                            {/* Verification URL Info */}
                            <div className="mt-4 p-3 bg-blue-50 rounded-lg border border-blue-100">
                              <p className="text-xs text-blue-700 flex items-center gap-2">
                                <FaInfoCircle />
                                <span><strong>Verification URL:</strong> {ticket.verificationURL}</span>
                              </p>
                              <p className="text-xs text-blue-600 mt-1">
                                When scanned, opens a public verification page showing all ticket details.
                              </p>
                            </div>

                            {/* Instructions */}
                            <div className="mt-4 bg-amber-50 border border-amber-200 rounded-lg p-4">
                              <h4 className="text-sm font-semibold text-amber-800 mb-2 flex items-center gap-2">
                                <FaExclamationTriangle /> Important Instructions
                              </h4>
                              <ul className="text-sm text-amber-700 space-y-1 list-disc list-inside">
                                <li>Carry this hall ticket along with a valid photo ID</li>
                                <li>Report to the exam hall 30 minutes before scheduled time</li>
                                <li>QR code can be scanned by invigilators for verification</li>
                              </ul>
                            </div>
                          </div>

                          {/* Download/Print Actions */}
                          <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 flex gap-3">
                            <button 
                              onClick={() => {
                                // Open verification page in new tab
                                window.open(ticket.verificationURL, '_blank');
                              }}
                              className="flex-1 px-4 py-3 bg-purple-600 text-white rounded-lg font-semibold hover:bg-purple-700 transition-colors flex items-center justify-center gap-2"
                            >
                              <FaCheckCircle />
                              View Verification Page
                            </button>
                            <button 
                              onClick={() => {
                                // Generate printable PDF
                                const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Hall Ticket - ${ticket.ticketId}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: 'Segoe UI', sans-serif; background: #f0f4f8; padding: 20px; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .ticket { width: 750px; margin: 0 auto; background: white; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.1); border: 3px solid #7c3aed; }
    .header { background: linear-gradient(135deg, #7c3aed 0%, #4f46e5 100%); color: white; padding: 24px 32px; display: flex; justify-content: space-between; align-items: center; }
    .header-left h1 { font-size: 28px; font-weight: 700; }
    .header-left p { opacity: 0.9; font-size: 14px; }
    .header-right { text-align: right; }
    .header-right .roll-label { font-size: 12px; opacity: 0.8; }
    .header-right .roll-no { font-size: 24px; font-weight: 700; }
    .body { padding: 32px; }
    .main-content { display: flex; gap: 24px; }
    .info-section { flex: 1; }
    .qr-section { width: 200px; text-align: center; }
    .qr-section img { width: 180px; height: 180px; border: 3px solid #e5e7eb; border-radius: 12px; }
    .qr-section p { font-size: 11px; color: #6b7280; margin-top: 8px; }
    .info-row { display: flex; margin-bottom: 16px; }
    .info-item { flex: 1; }
    .info-label { font-size: 10px; color: #6b7280; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 4px; font-weight: 600; }
    .info-value { font-size: 15px; font-weight: 600; color: #1f2937; }
    .exam-details { background: #f3e8ff; border-radius: 12px; padding: 20px; margin-top: 20px; border: 2px solid #c4b5fd; }
    .exam-details h3 { font-size: 13px; color: #7c3aed; margin-bottom: 16px; font-weight: 700; }
    .venue-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
    .venue-item { text-align: center; padding: 14px; background: white; border-radius: 8px; border: 2px solid #7c3aed; }
    .venue-item .label { font-size: 10px; color: #6b7280; margin-bottom: 4px; }
    .venue-item .value { font-size: 22px; font-weight: 700; color: #7c3aed; }
    .verification-url { margin-top: 16px; padding: 12px; background: #eff6ff; border-radius: 8px; border: 1px solid #bfdbfe; font-size: 11px; color: #1d4ed8; word-break: break-all; }
    .footer { background: #f8fafc; padding: 16px 32px; border-top: 2px solid #e5e7eb; display: flex; justify-content: space-between; align-items: center; }
    .footer-left { font-size: 11px; color: #6b7280; }
    .footer-right { text-align: right; }
    .signature-line { width: 120px; border-top: 2px solid #1f2937; margin-top: 30px; }
    .signature-label { font-size: 10px; color: #6b7280; margin-top: 4px; }
    @media print { body { padding: 0; background: white; } .ticket { box-shadow: none; } }
  </style>
</head>
<body>
  <div class="ticket">
    <div class="header">
      <div class="header-left">
        <h1>ACADEX</h1>
        <p>QR-Based Hall Ticket</p>
      </div>
      <div class="header-right">
        <div class="roll-label">Roll Number</div>
        <div class="roll-no">${ticket.studentDetails?.rollNumber || 'N/A'}</div>
      </div>
    </div>
    <div class="body">
      <div class="main-content">
        <div class="info-section">
          <div class="info-row">
            <div class="info-item"><div class="info-label">Student Name</div><div class="info-value" style="font-size: 18px;">${ticket.studentDetails?.name || 'N/A'}</div></div>
          </div>
          <div class="info-row">
            <div class="info-item"><div class="info-label">Department</div><div class="info-value">${ticket.studentDetails?.department || 'N/A'}</div></div>
            <div class="info-item"><div class="info-label">Semester</div><div class="info-value">${ticket.studentDetails?.semester || 'N/A'}</div></div>
          </div>
          <div class="info-row">
            <div class="info-item"><div class="info-label">Email</div><div class="info-value">${ticket.studentDetails?.email || 'N/A'}</div></div>
          </div>
          <div class="info-row">
            <div class="info-item"><div class="info-label">Examination</div><div class="info-value" style="color: #7c3aed;">${ticket.examDetails?.examName || 'N/A'}</div></div>
          </div>
          <div class="info-row">
            <div class="info-item"><div class="info-label">Date</div><div class="info-value">${ticket.examDetails?.examDate ? new Date(ticket.examDetails.examDate).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : 'TBA'}</div></div>
            <div class="info-item"><div class="info-label">Time</div><div class="info-value">${ticket.examDetails?.examTime || 'TBA'}</div></div>
          </div>
        </div>
        <div class="qr-section">
          <img src="${ticket.qrCodeURL}" alt="QR Code" />
          <p>📱 Scan with Google Lens<br/>to verify ticket</p>
        </div>
      </div>
      <div class="exam-details">
        <h3>📍 VENUE & SEATING</h3>
        <div class="venue-grid">
          <div class="venue-item"><div class="label">HALL/ROOM</div><div class="value">${ticket.venueDetails?.hallNumber || 'TBA'}</div></div>
          <div class="venue-item"><div class="label">SEAT NO.</div><div class="value">${ticket.venueDetails?.seatNumber || 'TBA'}</div></div>
          <div class="venue-item"><div class="label">BUILDING</div><div class="value">${ticket.venueDetails?.building || 'TBA'}</div></div>
        </div>
      </div>
      <div class="verification-url">
        <strong>🔗 Verification URL:</strong> ${ticket.verificationURL}<br/>
        <span style="color: #6b7280;">Scan QR or visit URL to verify this ticket online</span>
      </div>
    </div>
    <div class="footer">
      <div class="footer-left">
        <p><strong>Ticket ID:</strong> ${ticket.ticketId}</p>
        <p><strong>Generated:</strong> ${new Date(ticket.generatedAt).toLocaleString('en-IN')}</p>
      </div>
      <div class="footer-right">
        <div class="signature-line"></div>
        <div class="signature-label">Controller of Examinations</div>
      </div>
    </div>
  </div>
  <script>window.onload = function() { setTimeout(function() { window.print(); }, 500); };</script>
</body>
</html>`;
                                const printWindow = window.open('', '_blank');
                                if (printWindow) {
                                  printWindow.document.write(html);
                                  printWindow.document.close();
                                } else {
                                  alert('Please allow popups to download the hall ticket');
                                }
                              }}
                              className="flex-1 px-4 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-lg font-semibold hover:from-indigo-700 hover:to-purple-700 transition-all flex items-center justify-center gap-2"
                            >
                              <FaFilePdf />
                              Download as PDF
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
                      <div className="p-12 text-center">
                        <FaTicketAlt className="text-6xl text-gray-300 mx-auto mb-4" />
                        <h3 className="text-xl font-semibold text-gray-700 mb-2">No Hall Tickets Yet</h3>
                        <p className="text-gray-500 mb-6">Generate a hall ticket by selecting an exam above, or wait for your seating to be allocated.</p>
                        
                        <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-100 max-w-md mx-auto">
                          <p className="text-sm text-blue-700">
                            <FaInfoCircle className="inline mr-2" />
                            Hall tickets with QR codes will be generated once you register for an exam and complete payment (if required).
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Seating Section */}
              {activeSection === 'seating' && (
                <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
                  <h2 className="text-xl font-semibold text-gray-900 mb-4">Seating Arrangement</h2>
              {seating ? (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="p-6 bg-blue-50 rounded-lg border border-blue-200">
                      <p className="text-sm text-gray-600 mb-2">Exam Name</p>
                          <p className="text-xl font-bold text-blue-700">{seating.examName || 'Final Exam'}</p>
                    </div>
                    <div className="p-6 bg-purple-50 rounded-lg border border-purple-200">
                      <p className="text-sm text-gray-600 mb-2">Room Number</p>
                      <p className="text-2xl font-bold text-purple-700">{seating.room}</p>
                    </div>
                    <div className="p-6 bg-green-50 rounded-lg border border-green-200">
                      <p className="text-sm text-gray-600 mb-2">Seat Number</p>
                      <p className="text-2xl font-bold text-green-700">{seating.seat || seating.seatNumber}</p>
                    </div>
                  </div>

                  <div className="p-6 bg-gray-50 rounded-xl border border-gray-200">
                    <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                      <FaMapMarkedAlt className="text-blue-600" />
                      Seating Map
                    </h3>
                    <div className="bg-white p-8 rounded-lg border-2 border-dashed border-gray-300">
                          <p className="text-center text-gray-500 mb-4">Interactive seating map will be displayed here</p>
                          <div className="grid grid-cols-5 gap-2 max-w-md mx-auto">
                        {[...Array(15)].map((_, i) => (
                          <div
                            key={i}
                            className={`p-3 rounded text-center text-xs font-semibold ${
                              i === 7 ? 'bg-green-600 text-white' : 'bg-gray-200 text-gray-600'
                            }`}
                          >
                            {i === 7 ? 'YOU' : i + 1}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-4">
                        <button className="flex-1 px-6 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors flex items-center justify-center gap-2">
                      <FaDownload />
                      Download Seating Chart
                    </button>
                    <button className="flex-1 px-6 py-3 bg-gray-700 text-white rounded-lg font-semibold hover:bg-gray-800 transition-colors flex items-center justify-center gap-2">
                      <FaMapMarkedAlt />
                      View Full Map
                    </button>
                  </div>
                </div>
              ) : (
                <div className="text-center py-16 text-gray-500">
                  <FaChair className="text-6xl mx-auto mb-4 opacity-30" />
                  <p className="text-lg mb-2">No Seating Assigned Yet</p>
                  <p className="text-sm">Seating will be allocated before exams</p>
                </div>
              )}

              {/* Quiz Modal */}
              {quizModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center">
                  <div className="absolute inset-0 bg-black opacity-40" onClick={() => setQuizModalOpen(false)} />
                  <div className="bg-white rounded-xl shadow-xl max-w-3xl w-full mx-4 p-6 z-50">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-lg font-semibold">{selectedCourse?.name || 'Course Quiz'}</h3>
                      <button onClick={() => setQuizModalOpen(false)} className="text-gray-500 hover:text-gray-800">Close</button>
                    </div>

                    {!selectedCourseQuiz ? (
                      <LoadingSpinner />
                    ) : selectedCourseQuiz.error ? (
                      <div className="p-4 bg-red-50 text-red-700 rounded">{selectedCourseQuiz.error}</div>
                    ) : (
                      <div className="space-y-4">
                        {(selectedCourseQuiz.questions || []).map((q, idx) => (
                          <div key={q.id || idx} className="p-4 bg-gray-50 rounded-lg">
                            <p className="font-semibold text-gray-900 mb-2">{idx + 1}. {q.text}</p>
                            <div className="space-y-2">
                              {(q.options || []).map((opt, oIdx) => (
                                <label key={oIdx} className="flex items-center gap-3 cursor-pointer">
                                  <input
                                    type="radio"
                                    name={`q-${q.id || idx}`}
                                    value={opt}
                                    checked={quizAnswers[q.id] === opt}
                                    onChange={() => handleAnswerChange(q.id, opt)}
                                    className="w-4 h-4 text-blue-600"
                                  />
                                  <span className="text-gray-700">{opt}</span>
                                </label>
                              ))}
                            </div>
                          </div>
                        ))}

                        {quizResult ? (
                          <div className="p-4 rounded bg-white border">
                            {quizResult.error ? (
                              <p className="text-sm text-red-600">{quizResult.error}</p>
                            ) : (
                              <div className="text-center">
                                <div className={`inline-flex items-center justify-center w-20 h-20 rounded-full mb-4 ${quizResult.passed ? 'bg-green-100' : 'bg-red-100'}`}>
                                  <span className="text-3xl">{quizResult.passed ? '✓' : '✗'}</span>
                                </div>
                                <h4 className="text-xl font-semibold">{quizResult.passed ? 'Passed' : 'Not Passed'}</h4>
                                <p className="text-sm text-gray-600">Score: {quizResult.score ?? quizResult.percentage ?? 'N/A'}</p>
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="flex items-center gap-3">
                            <button
                              onClick={handleSubmitQuiz}
                              disabled={quizSubmitting}
                              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
                            >
                              {quizSubmitting ? 'Submitting...' : 'Submit Quiz'}
                            </button>
                            <button onClick={() => setQuizModalOpen(false)} className="px-4 py-2 border rounded-lg">Cancel</button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
              )}

              {/* Mind Maps Section - Enhanced Interactive */}
              {activeSection === 'mindmaps' && (
                <InteractiveMindMap 
                  initialData={mindMap}
                  onNodeSelect={(node) => {
                    setSelectedTopic(node.name);
                  }}
                  onGeneratePath={(topic) => {
                    setActiveSection('ai-learning');
                  }}
                />
              )}

              {/* Events Section */}
              {activeSection === 'events' && (
                <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
                  <h2 className="text-xl font-semibold text-gray-900 mb-4">Events & Academic Calendar</h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {events.length > 0 ? (
                      events.map((event, idx) => (
                        <div key={idx} className="border border-gray-200 rounded-lg p-5 hover:shadow-md transition-shadow">
                          <h3 className="font-semibold text-gray-900 mb-2">{event.title}</h3>
                          <p className="text-sm text-gray-600 mb-3">{event.description}</p>
                          <div className="flex items-center gap-2 text-xs text-gray-500">
                            <FaCalendar />
                            <span>{new Date(event.date || event.eventDate).toLocaleDateString()}</span>
                </div>
                          {event.venue && (
                            <div className="flex items-center gap-2 text-xs text-gray-500 mt-1">
                              <FaMapMarkedAlt />
                              <span>{event.venue}</span>
                </div>
                          )}
              </div>
                      ))
                    ) : (
                      <p className="text-gray-500 col-span-full text-center py-8">No upcoming events</p>
                    )}
                  </div>
                </div>
              )}

              {/* Profile Section - Comprehensive Profile Page */}
              {activeSection === 'profile' && (
                <div className="space-y-6">
                  {/* Hero Section - Profile Header with Photo */}
                  <div className="bg-blue-600 rounded-lg p-8 shadow-md text-white">
                    <div className="flex flex-col md:flex-row items-center md:items-start gap-6">
                      {/* Profile Picture */}
                      <label className="relative w-32 h-32 group cursor-pointer">
                        {profilePicturePreview || profilePicture ? (
                          <img
                            src={profilePicturePreview || profilePicture}
                            alt="Profile"
                            className="w-32 h-32 rounded-full object-cover shadow-2xl border-4 border-white group-hover:opacity-75 transition-opacity"
                          />
                        ) : (
                          <div className="w-32 h-32 rounded-full bg-white flex items-center justify-center text-blue-600 text-5xl font-bold shadow-2xl group-hover:opacity-75 transition-opacity">
                            {(profileForm?.name || profile?.name || user?.name)?.charAt(0)?.toUpperCase() || 'S'}
                          </div>
                        )}
                        <div className="absolute inset-0 rounded-full bg-black bg-opacity-0 group-hover:bg-opacity-30 flex items-center justify-center transition-all">
                          <FaUpload className="text-white opacity-0 group-hover:opacity-100 text-2xl" />
                        </div>
                        <input
                          type="file"
                          accept="image/*"
                          className="absolute inset-0 opacity-0 cursor-pointer"
                          onChange={handleProfileAvatarChange}
                          disabled={savingProfile}
                        />
                      </label>

                      {/* Profile Info */}
                      <div className="flex-1 text-center md:text-left">
                        <h1 className="text-3xl font-bold mb-2">{profileForm?.name || profile?.name || user?.name || 'Student'}</h1>
                        <p className="text-blue-100 mb-4">{profileForm?.email || profile?.email || user?.email || ''}</p>
                        <div className="flex flex-wrap gap-3 justify-center md:justify-start">
                          <span className="px-4 py-2 bg-white bg-opacity-20 rounded-full text-sm font-semibold backdrop-blur">
                            {profileForm?.rollNo || profile?.rollNo || 'N/A'}
                          </span>
                          <span className="px-4 py-2 bg-white bg-opacity-20 rounded-full text-sm font-semibold backdrop-blur">
                            {profileForm?.branch || profile?.branch || 'N/A'}
                          </span>
                          <span className="px-4 py-2 bg-white bg-opacity-20 rounded-full text-sm font-semibold backdrop-blur">
                            Year {profileForm?.year || profile?.year || 'N/A'}
                          </span>
                          <span className="px-4 py-2 bg-white bg-opacity-20 rounded-full text-sm font-semibold backdrop-blur">
                            Sem {profileForm?.semester || profile?.semester || 'N/A'}
                          </span>
                          {(profileForm?.class || profile?.class) && (
                            <span className="px-4 py-2 bg-white bg-opacity-20 rounded-full text-sm font-semibold backdrop-blur">
                              Class: {profileForm?.class || profile?.class}
                            </span>
                          )}
                        </div>
                        {profileSaveError && (
                          <p className="mt-3 text-red-200 text-sm">{profileSaveError}</p>
                        )}
                        {profileSaveSuccess && (
                          <p className="mt-3 text-green-200 text-sm">✓ Profile updated successfully</p>
                        )}
                      </div>

                      {/* Edit Button */}
                      <button
                        onClick={() => {
                          console.log('Opening edit modal...');
                          console.log('Current profile:', profile);
                          console.log('Current user:', user);
                          
                          // Initialize form with all available data
                          const initialData = {
                            name: profile?.name || user?.name || '',
                            email: profile?.email || user?.email || '',
                            rollNo: profile?.rollNo || '',
                            branch: profile?.branch || '',
                            semester: profile?.semester || '',
                            year: profile?.year || '',
                            class: profile?.class || '',
                            ...profile
                          };
                          
                          console.log('Initializing form with:', initialData);
                          setProfileForm(initialData);
                          setIsEditingProfile(true);
                          setProfileSaveError(null);
                          setProfileSaveSuccess(false);
                        }}
                        className="px-6 py-3 bg-white text-blue-600 rounded-lg font-semibold hover:shadow-lg transition-all"
                      >
                        <FaUser className="inline mr-2" />
                        Edit Profile
                      </button>
                    </div>
                  </div>

                  {/* Learning Progress Stats */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
                      <div className="flex items-center gap-3 mb-3">
                        <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center">
                          <FaBook className="text-blue-600 text-xl" />
                        </div>
                        <div>
                          <p className="text-sm text-gray-600">Total Courses</p>
                          <p className="text-2xl font-bold text-gray-900">{courses?.length || 0}</p>
                        </div>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div className="bg-blue-600 h-2 rounded-full" style={{ width: '75%' }}></div>
                      </div>
                    </div>

                    <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
                      <div className="flex items-center gap-3 mb-3">
                        <div className="w-12 h-12 rounded-full bg-purple-100 flex items-center justify-center">
                          <FaGraduationCap className="text-purple-600 text-xl" />
                        </div>
                        <div>
                          <p className="text-sm text-gray-600">Completed</p>
                          <p className="text-2xl font-bold text-gray-900">
                            {courses?.filter(c => c.quizPassed || c.passed)?.length || 0}
                          </p>
                        </div>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div className="bg-purple-600 h-2 rounded-full" style={{ width: `${courses?.length ? (courses.filter(c => c.quizPassed || c.passed).length / courses.length * 100) : 0}%` }}></div>
                      </div>
                    </div>

                    <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
                      <div className="flex items-center gap-3 mb-3">
                        <div className="w-12 h-12 rounded-full bg-green-100 flex items-center justify-center">
                          <FaCertificate className="text-green-600 text-xl" />
                        </div>
                        <div>
                          <p className="text-sm text-gray-600">Certificates</p>
                          <p className="text-2xl font-bold text-gray-900">{certificates?.length || 0}</p>
                        </div>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div className="bg-green-600 h-2 rounded-full" style={{ width: '60%' }}></div>
                      </div>
                    </div>

                    <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
                      <div className="flex items-center gap-3 mb-3">
                        <div className="w-12 h-12 rounded-full bg-orange-100 flex items-center justify-center">
                          <FaClipboardList className="text-orange-600 text-xl" />
                        </div>
                        <div>
                          <p className="text-sm text-gray-600">Upcoming Exams</p>
                          <p className="text-2xl font-bold text-gray-900">
                            {exams?.filter(e => e.status === 'Upcoming')?.length || 0}
                          </p>
                        </div>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div className="bg-orange-600 h-2 rounded-full" style={{ width: '45%' }}></div>
                      </div>
                    </div>
                  </div>

                  {/* Gamified Analytics */}
                  <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
                    <div className="flex items-center gap-3 mb-6">
                      <FaTrophy className="text-2xl text-yellow-500" />
                      <h2 className="text-xl font-semibold text-gray-900">Gamified Analytics</h2>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                      {/* XP */}
                      <div className="text-center p-4 bg-yellow-50 rounded-lg border border-yellow-200">
                        <FaStar className="text-4xl text-yellow-500 mx-auto mb-3" />
                        <p className="text-sm text-gray-600 mb-1">XP</p>
                        <p className="text-3xl font-bold text-gray-900">
                          {gamificationData?.totalXP || gamificationData?.xp || 0}
                        </p>
                        <p className="text-xs text-gray-500 mt-1">Total experience points</p>
                      </div>

                      {/* Level */}
                      <div className="text-center p-4 bg-purple-50 rounded-lg border border-purple-200">
                        <FaMedal className="text-4xl text-purple-500 mx-auto mb-3" />
                        <p className="text-sm text-gray-600 mb-1">Level</p>
                        <p className="text-2xl font-bold text-gray-900">
                          {gamificationData?.level || 'Bronze Scholar'}
                        </p>
                        <p className="text-xs text-gray-500 mt-1">Current tier</p>
                      </div>

                      {/* Daily Streak */}
                      <div className="text-center p-4 bg-orange-50 rounded-lg border border-orange-200">
                        <FaFire className="text-4xl text-orange-500 mx-auto mb-3" />
                        <p className="text-sm text-gray-600 mb-1">Daily Streak</p>
                        <p className="text-3xl font-bold text-gray-900">
                          {gamificationData?.streak || 0} days
                        </p>
                        <p className="text-xs text-gray-500 mt-1">Keep studying daily</p>
                      </div>

                      {/* Badges */}
                      <div className="text-center p-4 bg-blue-50 rounded-lg border border-blue-200">
                        <FaTrophy className="text-4xl text-blue-500 mx-auto mb-3" />
                        <p className="text-sm text-gray-600 mb-1">Badges</p>
                        <p className="text-3xl font-bold text-gray-900">
                          {gamificationData?.badges?.length || gamificationData?.badgesEarned || 0}
                        </p>
                        <p className="text-xs text-gray-500 mt-1">Earned achievements</p>
                      </div>
                    </div>
                  </div>

                  {/* Certificates Section */}
                  <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
                    <div className="flex items-center gap-3 mb-6">
                      <FaCertificate className="text-2xl text-green-600" />
                      <h2 className="text-xl font-semibold text-gray-900">Certificates</h2>
                    </div>
                    {certificates && certificates.length > 0 ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {certificates.map((cert, idx) => (
                          <div key={idx} className="p-5 border border-gray-200 rounded-lg bg-white hover:shadow-md transition-shadow">
                            <div className="flex items-center justify-between mb-3">
                              <FaCertificate className="text-2xl text-green-600" />
                              {cert.grade && (
                                <span className="px-3 py-1 rounded-full bg-green-600 text-white text-xs font-bold">
                                  {cert.grade}
                                </span>
                              )}
                            </div>
                            <h3 className="text-lg font-bold text-gray-900 mb-1">
                              {cert.title || cert.course?.name || cert.courseName || 'Certificate'}
                            </h3>
                            <p className="text-sm text-gray-600 mb-2">
                              {cert.course?.code || cert.courseCode || ''}
                            </p>
                            <p className="text-xs text-gray-500">
                              Issued: {cert.issuedDate ? new Date(cert.issuedDate).toLocaleDateString() : '—'}
                            </p>
                            {cert.downloadUrl && (
                              <button className="mt-3 w-full px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-semibold hover:bg-green-700 transition-colors">
                                <FaDownload className="inline mr-2" />
                                Download
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-12 text-gray-500">
                        <FaCertificate className="text-6xl text-gray-300 mx-auto mb-4" />
                        <p>No certificates earned yet</p>
                        <p className="text-sm mt-2">Complete courses and quizzes to earn certificates</p>
                      </div>
                    )}
                  </div>

                  {loading && !profile ? (
                    <div className="bg-white border border-gray-200 rounded-xl p-12 shadow-sm">
                      <LoadingSpinner />
                      </div>
                  ) : (
                    <>
                      {/* Section 1: Student Identity & Academic Status */}
                      <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
                        <div className="flex items-center gap-3 mb-6">
                          <FaIdCard className="text-2xl text-blue-600" />
                          <h2 className="text-xl font-semibold text-gray-900">Student Identity & Academic Status</h2>
                    </div>
                        {profileForm ? (
                          <div className="space-y-6">
                            <div className="flex items-center gap-6 pb-6 border-b border-gray-200">
                              <label className="relative w-24 h-24 group cursor-pointer">
                                {profilePicturePreview || profilePicture ? (
                                  <img
                                    src={profilePicturePreview || profilePicture}
                                    alt="Profile"
                                    className="w-24 h-24 rounded-full object-cover shadow-lg border-4 border-white group-hover:opacity-75 transition-opacity"
                                  />
                                ) : (
                                  <div className="w-24 h-24 rounded-full bg-blue-600 flex items-center justify-center text-white text-4xl font-bold shadow-md group-hover:opacity-75 transition-opacity">
                                    {profileForm.name?.charAt(0)?.toUpperCase() || 'S'}
                                  </div>
                                )}
                                <div className="absolute inset-0 rounded-full bg-black bg-opacity-0 group-hover:bg-opacity-30 flex items-center justify-center transition-all">
                                  <FaUpload className="text-white opacity-0 group-hover:opacity-100 text-xl" />
                                </div>
                                <input
                                  type="file"
                                  accept="image/*"
                                  className="absolute inset-0 opacity-0 cursor-pointer"
                                  onChange={handleProfileAvatarChange}
                                  disabled={savingProfile}
                                />
                              </label>
                              <div className="flex-1">
                                {isEditingProfile ? (
                                  <div className="space-y-3">
                      <div>
                                      <label className="block text-xs text-gray-600 mb-1">Full Name</label>
                                      <input
                                        type="text"
                                        value={profileForm.name || ''}
                                        onChange={(e) => handleProfileInputChange('name', e.target.value)}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-blue-500"
                                      />
                      </div>
                      <div>
                                      <label className="block text-xs text-gray-600 mb-1">Email</label>
                                      <input
                                        type="email"
                                        value={profileForm.email || user?.email || ''}
                                        onChange={(e) => handleProfileInputChange('email', e.target.value)}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-blue-500"
                                      />
                      </div>
                                  </div>
                                ) : (
                                  <>
                                    <h3 className="text-2xl font-bold text-gray-900 mb-1">{profileForm.name}</h3>
                                    <p className="text-gray-600 mb-3">{profileForm.email || user?.email}</p>
                                  </>
                                )}
                                <div className="flex flex-wrap gap-3">
                                  {getEligibilityBadge(profileForm.eligibilityStatus)}
                                  {profileForm.eligibilityReason && (
                                    <span className="text-xs text-gray-600 bg-gray-100 px-3 py-1 rounded-full">
                                      {profileForm.eligibilityReason}
                                    </span>
                                  )}
                                </div>
                      </div>
                    </div>

                            <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-3 gap-4">
                              <div className="p-4 bg-gray-50 rounded-lg border border-gray-200">
                                <p className="text-sm text-gray-600 mb-1">Student ID</p>
                                <p className="text-lg font-semibold text-gray-900">{profileForm._id || profileForm.id || 'N/A'}</p>
                              </div>

                              <div className="p-4 bg-gray-50 rounded-lg border border-gray-200">
                                <p className="text-sm text-gray-600 mb-1">Roll Number</p>
                                {isEditingProfile ? (
                                  <input
                                    type="text"
                                    value={profileForm.rollNo || ''}
                                    onChange={(e) => handleProfileInputChange('rollNo', e.target.value)}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-blue-500"
                                  />
                                ) : (
                                  <p className="text-lg font-semibold text-gray-900">{profileForm.rollNo || 'N/A'}</p>
                                )}
                              </div>

                              <div className="p-4 bg-gray-50 rounded-lg border border-gray-200">
                                <p className="text-sm text-gray-600 mb-1">Branch</p>
                                {isEditingProfile ? (
                                  <input
                                    type="text"
                                    value={profileForm.branch || ''}
                                    onChange={(e) => handleProfileInputChange('branch', e.target.value)}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-blue-500"
                                  />
                                ) : (
                                  <p className="text-lg font-semibold text-gray-900">{profileForm.branch || 'N/A'}</p>
                                )}
                              </div>

                              <div className="p-4 bg-gray-50 rounded-lg border border-gray-200">
                                <p className="text-sm text-gray-600 mb-1">Semester</p>
                                {isEditingProfile ? (
                                  <input
                                    type="text"
                                    value={profileForm.semester || ''}
                                    onChange={(e) => handleProfileInputChange('semester', e.target.value)}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-blue-500"
                                  />
                                ) : (
                                  <p className="text-lg font-semibold text-gray-900">{profileForm.semester || 'N/A'}</p>
                                )}
                              </div>

                              <div className="p-4 bg-gray-50 rounded-lg border border-gray-200">
                                <p className="text-sm text-gray-600 mb-1">Year</p>
                                {isEditingProfile ? (
                                  <input
                                    type="text"
                                    value={profileForm.year || ''}
                                    onChange={(e) => handleProfileInputChange('year', e.target.value)}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-blue-500"
                                  />
                                ) : (
                                  <p className="text-lg font-semibold text-gray-900">{profileForm.year || 'N/A'}</p>
                                )}
                              </div>

                              <div className="p-4 bg-gray-50 rounded-lg border border-gray-200">
                                <p className="text-sm text-gray-600 mb-1">Class</p>
                                {isEditingProfile ? (
                                  <input
                                    type="text"
                                    value={profileForm.class || ''}
                                    onChange={(e) => handleProfileInputChange('class', e.target.value)}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-blue-500"
                                  />
                                ) : (
                                  <p className="text-lg font-semibold text-gray-900">{profileForm.class || 'N/A'}</p>
                                )}
                              </div>

                              {/* Attendance and CGPA fields */}
                              <div className="p-4 bg-gray-50 rounded-lg border border-gray-200">
                                <p className="text-sm text-gray-600 mb-1">Attendance (%)</p>
                                {isEditingProfile ? (
                                  <input
                                    type="number"
                                    min="0"
                                    max="100"
                                    step="0.1"
                                    value={typeof profileForm.attendance !== 'undefined' ? profileForm.attendance : (profile?.attendance ?? '')}
                                    onChange={(e) => handleProfileInputChange('attendance', e.target.value)}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-blue-500"
                                  />
                                ) : (
                                  <p className="text-lg font-semibold text-gray-900">{profileForm.attendance ?? profile?.attendance ?? 'N/A'}</p>
                                )}
                              </div>

                              <div className="p-4 bg-gray-50 rounded-lg border border-gray-200">
                                <p className="text-sm text-gray-600 mb-1">CGPA</p>
                                {isEditingProfile ? (
                                  <input
                                    type="number"
                                    min="0"
                                    max="10"
                                    step="0.01"
                                    value={typeof profileForm.gpa !== 'undefined' ? profileForm.gpa : (profile?.gpa ?? '')}
                                    onChange={(e) => handleProfileInputChange('gpa', e.target.value)}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-blue-500"
                                  />
                                ) : (
                                  <p className="text-lg font-semibold text-gray-900">{profileForm.gpa ?? profile?.gpa ?? 'N/A'}</p>
                                )}
                              </div>
                            </div>

                            {/* Subjects list (view-only) */}
                            <div className="mt-4">
                              <p className="text-sm text-gray-600 mb-2">Subjects</p>
                              {profile?.subjects && profile.subjects.length > 0 ? (
                                <div className="flex flex-wrap gap-2">
                                  {profile.subjects.map((s, i) => (
                                    <span key={i} className="text-xs bg-blue-50 text-blue-700 px-3 py-1 rounded-full">
                                      {s.name || s.subjectName || s.code || s.subjectCode}
                                    </span>
                                  ))}
                                </div>
                              ) : (
                                <p className="text-gray-500">No subjects available</p>
                              )}
                            </div>
                          </div>
                        ) : (
                          <p className="text-gray-500 text-center py-8">No profile data available</p>
                        )}

                        {/* Profile edit actions and status */}
                        {profileForm && (
                          <div className="pt-6 border-t border-gray-200 space-y-3">
                            {profileSaveError && (
                              <p className="text-sm text-red-600">{profileSaveError}</p>
                            )}
                            {profileSaveSuccess && (
                              <p className="text-sm text-green-600">Profile updated successfully.</p>
                            )}
                            <div className="flex flex-wrap gap-3">
                              <button
                                onClick={() => {
                                  if (isEditingProfile) {
                                    setIsEditingProfile(false);
                                    setProfileForm(profile);
                                    setProfileSaveError(null);
                                    setProfileSaveSuccess(false);
                                  } else {
                                    setIsEditingProfile(true);
                                    setProfileForm(profile);
                                  }
                                }}
                                className="px-6 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors disabled:opacity-50"
                                disabled={savingProfile}
                              >
                                {isEditingProfile ? 'Cancel' : 'Edit Profile'}
                  </button>
                              {isEditingProfile && (
                                <button
                                  onClick={handleSaveProfile}
                                  className="px-6 py-3 bg-gray-900 text-white rounded-lg font-semibold hover:bg-black transition-all disabled:opacity-50"
                                  disabled={savingProfile}
                                >
                                  {savingProfile ? 'Saving...' : 'Save Changes'}
                                </button>
                              )}
                </div>
                </div>
              )}
            </div>

                      {/* Section 2: Current Semester Subjects */}
                      <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
                        <div className="flex items-center gap-3 mb-6">
                          <FaBook className="text-2xl text-purple-600" />
                          <h2 className="text-xl font-semibold text-gray-900">Current Semester Subjects</h2>
          </div>
                        {profile?.subjects && profile.subjects.length > 0 ? (
                          <div className="overflow-x-auto">
                            <table className="w-full">
                              <thead>
                                <tr className="border-b border-gray-200">
                                  <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Subject Code</th>
                                  <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Subject Name</th>
                                  <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Faculty Name</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-gray-200">
                                {profile.subjects.map((subject, idx) => (
                                  <tr key={idx} className="hover:bg-gray-50">
                                    <td className="py-3 px-4 text-sm text-gray-900">{subject.code || subject.subjectCode || 'N/A'}</td>
                                    <td className="py-3 px-4 text-sm text-gray-900">{subject.name || subject.subjectName || 'N/A'}</td>
                                    <td className="py-3 px-4 text-sm text-gray-600">{subject.facultyName || subject.faculty || 'N/A'}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        ) : (
                          <p className="text-gray-500 text-center py-8">No subjects registered for current semester</p>
                        )}
                      </div>

                      {/* Section 3: Academic Summary */}
                      <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
                        <div className="flex items-center gap-3 mb-6">
                          <FaGraduationCap className="text-2xl text-green-600" />
                          <h2 className="text-xl font-semibold text-gray-900">Academic Summary</h2>
                </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                          <div className="p-5 bg-blue-50 rounded-lg border border-blue-200">
                            <p className="text-sm text-gray-600 mb-2">Total Subjects</p>
                            <p className="text-3xl font-bold text-blue-700">
                              {profile?.subjects?.length || exams.length || 0}
                            </p>
                          </div>
                          <div className="p-5 bg-purple-50 rounded-lg border border-purple-200">
                            <p className="text-sm text-gray-600 mb-2">Upcoming Exams</p>
                            <p className="text-3xl font-bold text-purple-700">
                              {exams.filter((e) => {
                                const examDate = new Date(e.date);
                                return examDate > new Date() && e.status === 'Upcoming';
                              }).length || 0}
                            </p>
                          </div>
                          <div className="p-5 bg-green-50 rounded-lg border border-green-200">
                            <p className="text-sm text-gray-600 mb-2">Hall Ticket Status</p>
                            <p className="text-lg font-bold text-green-700">
                              {hallTicket ? (
                                <span className="flex items-center gap-2">
                                  <FaCheckCircle /> Generated
                    </span>
                              ) : (
                                <span className="text-gray-500">Not Released</span>
                              )}
                            </p>
                          </div>
                          <div className="p-5 bg-orange-50 rounded-lg border border-orange-200">
                            <p className="text-sm text-gray-600 mb-2">Seating Status</p>
                            <p className="text-lg font-bold text-orange-700">
                              {seating ? (
                                <span className="flex items-center gap-2">
                                  <FaCheckCircle /> Assigned
                    </span>
                              ) : (
                                <span className="text-gray-500">Pending</span>
                              )}
                            </p>
                  </div>
                </div>
              </div>

                      {/* Section 4: Admin & Eligibility Remarks */}
                      {(profile?.creditShortageDetails || profile?.detainmentNotes || profile?.adminRemarks || profile?.remarks) && (
                        <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
                          <div className="flex items-center gap-3 mb-6">
                            <FaInfoCircle className="text-2xl text-yellow-600" />
                            <h2 className="text-xl font-semibold text-gray-900">Admin & Eligibility Remarks</h2>
                </div>
                          <div className="space-y-4">
                            {profile.creditShortageDetails && (
                              <div className="p-4 bg-yellow-50 rounded-lg border border-yellow-200">
                                <p className="text-sm font-semibold text-yellow-800 mb-2">Credit Shortage Details</p>
                                <p className="text-sm text-gray-700">{profile.creditShortageDetails}</p>
                </div>
                            )}
                            {profile.detainmentNotes && (
                              <div className="p-4 bg-red-50 rounded-lg border border-red-200">
                                <p className="text-sm font-semibold text-red-800 mb-2">Detainment Notes</p>
                                <p className="text-sm text-gray-700">{profile.detainmentNotes}</p>
                </div>
                            )}
                            {(profile.adminRemarks || profile.remarks) && (
                              <div className="p-4 bg-gray-50 rounded-lg border border-gray-200">
                                <p className="text-sm font-semibold text-gray-800 mb-2">System Remarks</p>
                                <p className="text-sm text-gray-700">{profile.adminRemarks || profile.remarks}</p>
                </div>
                            )}
              </div>
                        </div>
                      )}

                      {/* Section 5: Identity & Security Info */}
                      <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
                        <div className="flex items-center gap-3 mb-6">
                          <FaEnvelope className="text-2xl text-indigo-600" />
                          <h2 className="text-xl font-semibold text-gray-900">Identity & Security Info</h2>
                  </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          <div className="space-y-4">
                            <div className="p-4 bg-gray-50 rounded-lg border border-gray-200">
                              <p className="text-sm text-gray-600 mb-1">Registered Email</p>
                              <p className="text-lg font-semibold text-gray-900">{profile?.email || user?.email || 'N/A'}</p>
                  </div>
                            {profile?.lastLogin && (
                              <div className="p-4 bg-gray-50 rounded-lg border border-gray-200">
                                <p className="text-sm text-gray-600 mb-1">Last Login</p>
                                <p className="text-lg font-semibold text-gray-900">
                                  {new Date(profile.lastLogin).toLocaleString()}
                                </p>
                  </div>
                            )}
                </div>
                          {hallTicket?.qrCode && (
                            <div className="p-4 bg-gray-50 rounded-lg border border-gray-200 text-center">
                              <p className="text-sm text-gray-600 mb-3">QR Identity Badge</p>
                              <div className="flex justify-center">
                                <SafeImg src={hallTicket.qrCode} alt="QR Code" className="w-32 h-32" />
              </div>
                              <p className="text-xs text-gray-500 mt-2">Read-only identity verification</p>
          </div>
        )}
              </div>
            </div>

                      {/* Section 6: Academic Timeline */}
                      <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
                        <div className="flex items-center gap-3 mb-6">
                          <FaHistory className="text-2xl text-teal-600" />
                          <h2 className="text-xl font-semibold text-gray-900">Academic Timeline</h2>
                        </div>
            <div className="space-y-4">
                          {profile?.semesterStart && (
                            <div className="flex items-center gap-4 p-4 bg-gray-50 rounded-lg border border-gray-200">
                              <div className="w-3 h-3 rounded-full bg-blue-600"></div>
                              <div className="flex-1">
                                <p className="text-sm font-semibold text-gray-900">Semester Start</p>
                                <p className="text-xs text-gray-600">
                                  {new Date(profile.semesterStart).toLocaleDateString()}
                                </p>
                    </div>
                            </div>
                          )}
                          {profile?.examFormSubmission && (
                            <div className="flex items-center gap-4 p-4 bg-gray-50 rounded-lg border border-gray-200">
                              <div className="w-3 h-3 rounded-full bg-purple-600"></div>
                              <div className="flex-1">
                                <p className="text-sm font-semibold text-gray-900">Exam Form Submission</p>
                      <p className="text-xs text-gray-600">
                                  {new Date(profile.examFormSubmission).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                          )}
                          {hallTicket?.exam?.date && (
                            <div className="flex items-center gap-4 p-4 bg-gray-50 rounded-lg border border-gray-200">
                              <div className="w-3 h-3 rounded-full bg-green-600"></div>
                              <div className="flex-1">
                                <p className="text-sm font-semibold text-gray-900">Hall Ticket Released</p>
                                <p className="text-xs text-gray-600">
                                  {new Date(hallTicket.exam.date).toLocaleDateString()}
                                </p>
                  </div>
                </div>
                          )}
                          {exams.filter((e) => {
                            const examDate = new Date(e.date);
                            return examDate > new Date() && e.status === 'Upcoming';
                          }).length > 0 && (
                            <div className="space-y-2">
                              <p className="text-sm font-semibold text-gray-900 mb-2">Upcoming Exam Dates</p>
                              {exams
                                .filter((e) => {
                                  const examDate = new Date(e.date);
                                  return examDate > new Date() && e.status === 'Upcoming';
                                })
                                .slice(0, 3)
                                .map((exam, idx) => (
                                  <div key={idx} className="flex items-center gap-4 p-4 bg-gray-50 rounded-lg border border-gray-200">
                                    <div className="w-3 h-3 rounded-full bg-orange-600"></div>
                                    <div className="flex-1">
                                      <p className="text-sm font-semibold text-gray-900">{exam.subject}</p>
                                      <p className="text-xs text-gray-600">
                                        {new Date(exam.date).toLocaleDateString()} at {exam.time || 'TBA'}
                                      </p>
            </div>
                                  </div>
                                ))}
          </div>
        )}
                          {!profile?.semesterStart && !profile?.examFormSubmission && !hallTicket && exams.length === 0 && (
                            <p className="text-gray-500 text-center py-8">No timeline data available</p>
                          )}
                        </div>
                      </div>

                      {/* Section 7: Quick Navigation */}
                      <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
                        <div className="flex items-center gap-3 mb-6">
                          <FaArrowRight className="text-2xl text-blue-600" />
                          <h2 className="text-xl font-semibold text-gray-900">Quick Navigation</h2>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <button
                            onClick={() => setActiveSection('hallticket')}
                            className="p-5 bg-blue-50 rounded-lg border border-blue-200 hover:shadow-md transition-shadow text-left group"
                          >
                            <div className="flex items-center justify-between mb-2">
                              <FaTicketAlt className="text-2xl text-blue-600" />
                              <FaArrowRight className="text-blue-600 opacity-0 group-hover:opacity-100 transition-opacity" />
                            </div>
                            <p className="font-semibold text-gray-900">View Hall Ticket</p>
                            <p className="text-sm text-gray-600 mt-1">Access your exam hall ticket</p>
        </button>

                          <button
                            onClick={() => setActiveSection('seating')}
                            className="p-5 bg-purple-50 rounded-lg border border-purple-200 hover:shadow-md transition-shadow text-left group"
                          >
                            <div className="flex items-center justify-between mb-2">
                              <FaChair className="text-2xl text-purple-600" />
                              <FaArrowRight className="text-purple-600 opacity-0 group-hover:opacity-100 transition-opacity" />
              </div>
                            <p className="font-semibold text-gray-900">View Seating Arrangement</p>
                            <p className="text-sm text-gray-600 mt-1">Check your exam seat allocation</p>
                          </button>

            <button
                            onClick={() => setActiveSection('mindmaps')}
                            className="p-5 bg-green-50 rounded-lg border border-green-200 hover:shadow-md transition-shadow text-left group"
                          >
                            <div className="flex items-center justify-between mb-2">
                              <FaBrain className="text-2xl text-green-600" />
                              <FaArrowRight className="text-green-600 opacity-0 group-hover:opacity-100 transition-opacity" />
                            </div>
                            <p className="font-semibold text-gray-900">Go to Mind Map Learning</p>
                            <p className="text-sm text-gray-600 mt-1">AI-powered study assistance</p>
            </button>
                        </div>
          </div>

                      {/* Section 8: Gamified Analytics */}
                      <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
                        <div className="flex items-center gap-3 mb-6">
                          <FaTrophy className="text-2xl text-amber-500" />
                          <h2 className="text-xl font-semibold text-gray-900">Gamified Analytics</h2>
              </div>
                        {gamificationData ? (
                          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                            <div className="p-5 bg-yellow-50 rounded-lg border border-yellow-200">
                              <p className="text-sm text-gray-600 mb-2">XP</p>
                              <p className="text-3xl font-bold text-amber-700">{gamificationData.xp ?? 0}</p>
                              <p className="text-xs text-gray-500 mt-1">Total experience points</p>
                            </div>
                            <div className="p-5 bg-purple-50 rounded-lg border border-purple-200">
                              <p className="text-sm text-gray-600 mb-2">Level</p>
                              <p className="text-2xl font-bold text-purple-700 flex items-center gap-2">
                                <FaStar /> {gamificationData.level || 'Beginner'}
                              </p>
                              <p className="text-xs text-gray-500 mt-1">Current tier</p>
                            </div>
                            <div className="p-5 bg-orange-50 rounded-lg border border-orange-200">
                              <p className="text-sm text-gray-600 mb-2">Daily Streak</p>
                              <p className="text-3xl font-bold text-orange-700 flex items-center gap-2">
                                <FaFire /> {gamificationData.streak ?? 0} days
                              </p>
                              <p className="text-xs text-gray-500 mt-1">Keep studying daily</p>
                            </div>
                            <div className="p-5 bg-green-50 rounded-lg border border-green-200">
                              <p className="text-sm text-gray-600 mb-2">Badges</p>
                              <p className="text-2xl font-bold text-green-700 flex items-center gap-2">
                                <FaMedal /> {gamificationData.badges?.length ?? 0}
                              </p>
                              <p className="text-xs text-gray-500 mt-1">Earned achievements</p>
                            </div>
                          </div>
                        ) : (
                          <p className="text-gray-500 text-center py-6">No gamification data yet</p>
                        )}
                      </div>

                      {/* Section 9: Certificates */}
                      <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
                        <div className="flex items-center gap-3 mb-6">
                          <FaCertificate className="text-2xl text-blue-600" />
                          <h2 className="text-xl font-semibold text-gray-900">Certificates</h2>
                </div>
                        {certificates && certificates.length > 0 ? (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {certificates.map((cert, idx) => (
                              <div key={idx} className="p-4 border border-gray-200 rounded-lg bg-gray-50 hover:shadow-sm transition-shadow">
                                <div className="flex items-center justify-between mb-2">
                                  <div>
                                    <p className="text-sm text-gray-600">{cert.course?.code || cert.courseCode || 'Course'}</p>
                                    <p className="text-lg font-semibold text-gray-900">{cert.title || cert.course?.name || cert.courseName}</p>
              </div>
                                  {cert.grade && (
                                    <span className="px-2 py-1 rounded-full bg-green-100 text-green-700 text-xs font-semibold">
                                      {cert.grade}
                                    </span>
                                  )}
          </div>
                                <p className="text-xs text-gray-500 mb-2">
                                  Issued: {cert.issuedDate ? new Date(cert.issuedDate).toLocaleDateString() : '—'}
                                </p>
                                {cert.qrCode && (
                                  <div className="flex items-center gap-2 text-xs text-gray-600">
                                    <FaCheckCircle className="text-green-600" />
                                    <span>Verified certificate</span>
                                  </div>
                                )}
                                {cert.downloadUrl && (
                                  <a
                                    href={cert.downloadUrl}
                                    className="inline-flex items-center gap-2 mt-3 text-sm text-blue-600 hover:underline"
                                  >
                                    <FaDownload className="text-xs" /> Download
                                  </a>
                                )}
            </div>
                            ))}
          </div>
                        ) : (
                          <p className="text-gray-500 text-center py-6">No certificates yet</p>
                        )}
        </div>
                    </>
                  )}
                </div>
              )}

              {/* Live Classes Section */}
              {activeSection === 'live-classes' && (
                <div className="space-y-6">
                  <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
                    <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-3">
                      <FaVideo className="text-blue-600" />
                      Live Classes
                    </h2>
                    
                    {liveClasses && liveClasses.length > 0 ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {liveClasses.map((liveClass) => {
                          const schedDate = new Date(liveClass.scheduledDate);
                          const isPast = schedDate < new Date();
                          const isToday = schedDate.toDateString() === new Date().toDateString();
                          const statusColor = {
                            scheduled: 'bg-blue-100 text-blue-700',
                            live: 'bg-green-100 text-green-700',
                            completed: 'bg-gray-100 text-gray-700',
                            cancelled: 'bg-red-100 text-red-700'
                          }[liveClass.status] || 'bg-gray-100 text-gray-700';

                          return (
                            <div
                              key={liveClass._id || liveClass.id}
                              className={`border rounded-lg p-5 hover:shadow-lg transition-shadow ${
                                isToday ? 'border-blue-400 bg-blue-50' : 'border-gray-200 bg-white'
                              }`}
                            >
                              <div className="flex justify-between items-start mb-3">
                                <h3 className="text-lg font-semibold text-gray-900 flex-1">
                                  {liveClass.title || liveClass.subject}
                                </h3>
                                <span className={`text-xs px-2 py-1 rounded-full font-semibold ${statusColor}`}>
                                  {liveClass.status || 'scheduled'}
                                </span>
                              </div>

                              <div className="space-y-2 text-sm text-gray-600 mb-4">
                                <div className="flex items-center gap-2">
                                  <FaBook className="text-gray-400" />
                                  <span>{liveClass.subject || liveClass.courseCode}</span>
                                </div>
                                <div className="flex items-center gap-2">
                                  <FaUser className="text-gray-400" />
                                  <span>{liveClass.faculty?.name || liveClass.facultyName || 'Faculty'}</span>
                                </div>
                                <div className="flex items-center gap-2">
                                  <FaCalendar className="text-gray-400" />
                                  <span>
                                    {schedDate.toLocaleDateString('en-US', {
                                      month: 'short',
                                      day: 'numeric',
                                      year: 'numeric'
                                    })}
                                  </span>
                                </div>
                                <div className="flex items-center gap-2">
                                  <FaClock className="text-gray-400" />
                                  <span>{liveClass.startTime || liveClass.time} ({liveClass.duration || 60} min)</span>
                                </div>
                                {liveClass.platform && (
                                  <div className="flex items-center gap-2">
                                    <FaVideo className="text-gray-400" />
                                    <span className="capitalize">{liveClass.platform.replace('-', ' ')}</span>
                                  </div>
                                )}
                              </div>

                              {liveClass.description && (
                                <p className="text-sm text-gray-600 mb-4 line-clamp-2">
                                  {liveClass.description}
                                </p>
                              )}

                              {liveClass.topics && liveClass.topics.length > 0 && (
                                <div className="flex flex-wrap gap-2 mb-4">
                                  {liveClass.topics.slice(0, 3).map((topic, idx) => (
                                    <span
                                      key={idx}
                                      className="text-xs bg-gray-100 text-gray-700 px-2 py-1 rounded"
                                    >
                                      {topic}
                                    </span>
                                  ))}
                                  {liveClass.topics.length > 3 && (
                                    <span className="text-xs text-gray-500">+{liveClass.topics.length - 3} more</span>
                                  )}
                                </div>
                              )}

                              {(liveClass.meetingLink || liveClass.meetLink) && liveClass.status !== 'completed' && liveClass.status !== 'cancelled' && (
                                <a
                                  href={liveClass.meetingLink || liveClass.meetLink}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-lg transition-colors"
                                >
                                  <FaVideo />
                                  Join Class
                                </a>
                              )}

                              {liveClass.status === 'completed' && liveClass.summary && (
                                <p className="text-xs text-gray-500 italic">
                                  Summary: {liveClass.summary.substring(0, 100)}{liveClass.summary.length > 100 ? '...' : ''}
                                </p>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="text-center py-12">
                        <FaVideo className="text-6xl text-gray-300 mx-auto mb-4" />
                        <p className="text-gray-500 text-lg">No live classes scheduled</p>
                        <p className="text-gray-400 text-sm mt-2">Check back later for upcoming classes</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* AI Learning Path Section - Enhanced */}
              {activeSection === 'ai-learning' && (
                <AILearningPathGenerator />
              )}

              {/* Video Learning Section */}
              {activeSection === 'video-learning' && (
                <div className="space-y-6">
                  <VideoPlayer 
                    topic={selectedTopic || 'General'}
                    initialVideo={null}
                  />
                </div>
              )}

              {/* Adaptive Quiz Section */}
              {activeSection === 'adaptive-quiz' && (
                <div className="space-y-6">
                  <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
                    <h2 className="text-xl font-bold text-gray-900 mb-4">Select a Topic</h2>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {['Data Structures', 'Algorithms', 'Database Systems', 'Operating Systems', 'Computer Networks', 'Software Engineering'].map((topic) => (
                        <button
                          key={topic}
                          onClick={() => setAdaptiveQuizTopic(topic)}
                          className={`p-4 rounded-lg border-2 transition-all ${
                            adaptiveQuizTopic === topic
                              ? 'border-blue-500 bg-blue-50'
                              : 'border-gray-200 hover:border-blue-300 bg-white'
                          }`}
                        >
                          <h3 className="font-semibold text-gray-900">{topic}</h3>
                        </button>
                      ))}
                    </div>
                  </div>

                  {adaptiveQuizTopic && (
                    <AdaptiveQuiz
                      topic={adaptiveQuizTopic}
                      initialDifficulty="beginner"
                      onQuizComplete={(result) => {
                        console.log('Quiz completed:', result);
                      }}
                    />
                  )}
                </div>
              )}

              {/* Attendance & Assignments Section */}
              {activeSection === 'attendance' && (
                <div className="space-y-6">
                  {/* Section Header */}
                  <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm">
                    <div className="flex items-center justify-between mb-6">
                      <div className="flex items-center gap-3">
                        <FaChartBar className="text-2xl text-blue-600" />
                        <h2 className="text-xl font-semibold text-gray-900">Attendance & Assignments</h2>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-gray-500">
                        <FaClock className="text-gray-400" />
                        <span>Last updated: {new Date().toLocaleDateString()}</span>
                      </div>
                    </div>

                    {/* Overall Stats */}
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                      <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                        <p className="text-sm text-gray-600 mb-1">Overall Attendance</p>
                        <p className="text-2xl font-bold text-blue-700">
                          {profile?.attendance || attendance?.overall || '85'}%
                        </p>
                        <div className="w-full bg-blue-200 rounded-full h-2 mt-2">
                          <div 
                            className="bg-blue-600 h-2 rounded-full" 
                            style={{ width: `${profile?.attendance || attendance?.overall || 85}%` }}
                          ></div>
                        </div>
                      </div>
                      <div className="p-4 bg-green-50 rounded-lg border border-green-200">
                        <p className="text-sm text-gray-600 mb-1">Assignments Completed</p>
                        <p className="text-2xl font-bold text-green-700">
                          {assignments?.filter(a => a.status === 'submitted')?.length || 0}/{assignments?.length || 0}
                        </p>
                      </div>
                      <div className="p-4 bg-yellow-50 rounded-lg border border-yellow-200">
                        <p className="text-sm text-gray-600 mb-1">Pending</p>
                        <p className="text-2xl font-bold text-yellow-700">
                          {assignments?.filter(a => a.status === 'pending')?.length || 0}
                        </p>
                      </div>
                      <div className="p-4 bg-red-50 rounded-lg border border-red-200">
                        <p className="text-sm text-gray-600 mb-1">Overdue</p>
                        <p className="text-2xl font-bold text-red-700">
                          {assignments?.filter(a => a.status === 'overdue')?.length || 0}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Subject-wise Attendance */}
                  <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Subject-wise Attendance</h3>
                    <div className="space-y-4">
                      {(profile?.subjects || courses || []).length > 0 ? (
                        (profile?.subjects || courses).map((subject, idx) => {
                          const attendancePercent = subject.attendance || subject.attendancePercent || Math.floor(Math.random() * 30) + 70;
                          const isLow = attendancePercent < 75;
                          return (
                            <div key={idx} className="flex items-center gap-4 p-4 bg-gray-50 rounded-lg border border-gray-200">
                              <div className="flex-1">
                                <div className="flex items-center justify-between mb-2">
                                  <p className="font-medium text-gray-900">
                                    {subject.name || subject.subjectName || subject.title || subject.courseName}
                                  </p>
                                  <span className={`text-sm font-semibold ${isLow ? 'text-red-600' : 'text-green-600'}`}>
                                    {attendancePercent}%
                                  </span>
                                </div>
                                <div className="w-full bg-gray-200 rounded-full h-2">
                                  <div 
                                    className={`h-2 rounded-full ${isLow ? 'bg-red-500' : 'bg-green-500'}`}
                                    style={{ width: `${attendancePercent}%` }}
                                  ></div>
                                </div>
                                {isLow && (
                                  <p className="text-xs text-red-600 mt-1 flex items-center gap-1">
                                    <FaExclamationTriangle className="text-xs" />
                                    Attendance below 75% - At risk
                                  </p>
                                )}
                              </div>
                            </div>
                          );
                        })
                      ) : (
                        <p className="text-gray-500 text-center py-8">No subjects found</p>
                      )}
                    </div>
                  </div>

                  {/* Assignments List */}
                  <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Assignments</h3>
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead>
                          <tr className="border-b border-gray-200">
                            <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Subject</th>
                            <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Title</th>
                            <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Due Date</th>
                            <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200">
                          {assignments.length > 0 ? (
                            assignments.map((assignment, idx) => (
                              <tr key={idx} className="hover:bg-gray-50">
                                <td className="py-3 px-4 text-sm text-gray-900">{assignment.subject || assignment.courseName}</td>
                                <td className="py-3 px-4 text-sm text-gray-900">{assignment.title}</td>
                                <td className="py-3 px-4 text-sm text-gray-600">
                                  {assignment.dueDate ? new Date(assignment.dueDate).toLocaleDateString() : 'N/A'}
                                </td>
                                <td className="py-3 px-4">
                                  <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                                    assignment.status === 'submitted' ? 'bg-green-100 text-green-700' :
                                    assignment.status === 'overdue' ? 'bg-red-100 text-red-700' :
                                    'bg-yellow-100 text-yellow-700'
                                  }`}>
                                    {assignment.status === 'submitted' ? 'Submitted' :
                                     assignment.status === 'overdue' ? 'Overdue' : 'Pending'}
                                  </span>
                                </td>
                              </tr>
                            ))
                          ) : (
                            <tr>
                              <td colSpan="4" className="py-8 text-center text-gray-500">
                                No assignments found
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* AI Academic Insights Section - Enhanced Analytics */}
              {activeSection === 'ai-insights' && (
                <StudentAnalytics />
              )}

              {/* Achievements Section */}
              {activeSection === 'achievements' && (
                <div className="space-y-6">
                  <AchievementsDashboard />
                </div>
              )}

              {/* ===== PAYMENTS SECTION ===== */}
              {activeSection === 'payments' && (
                <PaymentSection
                  user={user}
                  profile={profile}
                  exams={paymentExams}
                  setExams={setPaymentExams}
                  selectedExam={selectedPaymentExam}
                  setSelectedExam={setSelectedPaymentExam}
                  processing={paymentProcessing}
                  setProcessing={setPaymentProcessing}
                  paymentHistory={paymentHistory}
                  setPaymentHistory={setPaymentHistory}
                  receipt={paymentReceipt}
                  setReceipt={setPaymentReceipt}
                  showReceiptModal={showReceiptModal}
                  setShowReceiptModal={setShowReceiptModal}
                  eligibilityStatus={eligibilityStatus}
                  setEligibilityStatus={setEligibilityStatus}
                  checkingEligibility={checkingEligibility}
                  setCheckingEligibility={setCheckingEligibility}
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* AI Study Assistant - Floating */}
      <AIStudyAssistant
        context={{ 
          currentTopic: selectedTopic, 
          learningPath,
          courseId: selectedCourse?._id
        }}
        isOpen={showAIAssistant}
        onClose={() => setShowAIAssistant(false)}
      />

      {/* Floating AI Assistant Button */}
      {!showAIAssistant && (
        <button
          onClick={() => setShowAIAssistant(true)}
        >
          
        </button>
      )}

      {/* Edit Profile Modal */}
      {isEditingProfile && (
        <>
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-black bg-opacity-50 z-50"
            onClick={() => {
              setIsEditingProfile(false);
              setProfileSaveError(null);
              setProfileSaveSuccess(false);
            }}
          />

          {/* Modal */}
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
            <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full my-8 relative">
              {/* Header */}
              <div className="bg-blue-600 text-white p-6 rounded-t-2xl">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <FaUser className="text-2xl" />
                    <h2 className="text-2xl font-bold">Edit Profile</h2>
                  </div>
                  <button
                    onClick={() => {
                      setIsEditingProfile(false);
                      setProfileSaveError(null);
                      setProfileSaveSuccess(false);
                    }}
                    className="text-white hover:bg-white hover:bg-opacity-20 rounded-full p-2 transition-all"
                  >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              </div>

              {/* Body */}
              <div className="p-6 max-h-[70vh] overflow-y-auto">
                {profileSaveError && (
                  <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700 flex items-center gap-2">
                    <FaExclamationTriangle />
                    <span>{profileSaveError}</span>
                  </div>
                )}
                {profileSaveSuccess && (
                  <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg text-green-700 flex items-center gap-2">
                    <FaCheckCircle />
                    <span>Profile updated successfully!</span>
                  </div>
                )}

                {/* Profile Picture Upload */}
                <div className="mb-8 text-center">
                  <label className="block text-sm font-semibold text-gray-700 mb-4">
                    Profile Picture
                  </label>
                  <div className="flex flex-col items-center gap-4">
                    <label className="relative w-32 h-32 group cursor-pointer">
                      {profilePicturePreview || profilePicture ? (
                        <img
                          src={profilePicturePreview || profilePicture}
                          alt="Profile"
                          className="w-32 h-32 rounded-full object-cover shadow-lg border-4 border-gray-200 group-hover:opacity-75 transition-opacity"
                        />
                      ) : (
                        <div className="w-32 h-32 rounded-full bg-blue-600 flex items-center justify-center text-white text-5xl font-bold shadow-md group-hover:opacity-75 transition-opacity">
                          {(profileForm?.name || profile?.name || user?.name)?.charAt(0)?.toUpperCase() || 'S'}
                        </div>
                      )}
                      <div className="absolute inset-0 rounded-full bg-black bg-opacity-0 group-hover:bg-opacity-40 flex items-center justify-center transition-all">
                        <div className="text-white opacity-0 group-hover:opacity-100 flex flex-col items-center gap-2">
                          <FaUpload className="text-3xl" />
                          <span className="text-xs font-semibold">Upload Photo</span>
                        </div>
                      </div>
                      <input
                        type="file"
                        accept="image/*"
                        className="absolute inset-0 opacity-0 cursor-pointer"
                        onChange={handleProfileAvatarChange}
                        disabled={savingProfile}
                      />
                    </label>
                    <p className="text-xs text-gray-500">Click to upload (Max 5MB, JPG/PNG)</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Full Name */}
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Full Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={profileForm?.name || ''}
                      onChange={(e) => handleProfileInputChange('name', e.target.value)}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="Enter your full name"
                    />
                  </div>

                  {/* Email */}
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Email <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="email"
                      value={profileForm?.email || user?.email || ''}
                      onChange={(e) => handleProfileInputChange('email', e.target.value)}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="Enter your email"
                    />
                  </div>

                  {/* Roll Number */}
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Roll Number
                    </label>
                    <input
                      type="text"
                      value={profileForm?.rollNo || ''}
                      onChange={(e) => handleProfileInputChange('rollNo', e.target.value)}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="Enter roll number"
                    />
                  </div>

                  {/* Branch */}
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Branch
                    </label>
                    <input
                      type="text"
                      value={profileForm?.branch || ''}
                      onChange={(e) => handleProfileInputChange('branch', e.target.value)}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="e.g. Computer Science"
                    />
                  </div>

                  {/* Semester */}
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Semester
                    </label>
                    <input
                      type="text"
                      value={profileForm?.semester || ''}
                      onChange={(e) => handleProfileInputChange('semester', e.target.value)}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="e.g. 6"
                    />
                  </div>

                  {/* Year */}
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Year
                    </label>
                    <input
                      type="text"
                      value={profileForm?.year || ''}
                      onChange={(e) => handleProfileInputChange('year', e.target.value)}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="e.g. 2024"
                    />
                  </div>

                  {/* Class */}
                  <div className="md:col-span-2">
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Class
                    </label>
                    <input
                      type="text"
                      value={profileForm?.class || ''}
                      onChange={(e) => handleProfileInputChange('class', e.target.value)}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="e.g. CS-A"
                    />
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div className="border-t border-gray-200 p-6 bg-gray-50 rounded-b-2xl">
                <div className="flex flex-col sm:flex-row gap-3 justify-end">
                  <button
                    onClick={() => {
                      setIsEditingProfile(false);
                      setProfileForm(profile);
                      setProfileSaveError(null);
                      setProfileSaveSuccess(false);
                    }}
                    className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg font-semibold hover:bg-gray-100 transition-colors"
                    disabled={savingProfile}
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleSaveProfile}
                    className="px-6 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                    disabled={savingProfile}
                  >
                    {savingProfile ? (
                      <>
                        <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                        <span>Saving...</span>
                      </>
                    ) : (
                      <>
                        <FaCheckCircle />
                        <span>Save Changes</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

// ===== PAYMENT SECTION COMPONENT =====
function PaymentSection({
  user,
  profile,
  exams,
  setExams,
  selectedExam,
  setSelectedExam,
  processing,
  setProcessing,
  paymentHistory,
  setPaymentHistory,
  receipt,
  setReceipt,
  showReceiptModal,
  setShowReceiptModal,
  eligibilityStatus,
  setEligibilityStatus,
  checkingEligibility,
  setCheckingEligibility
}) {
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('pay');
  
  const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';
  const token = localStorage.getItem('token');

  // Fetch exams that require payment
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        // Fetch exams
        const examsRes = await fetch(`${API_BASE}/api/exam-management/exams`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        const examsData = await examsRes.json();
        const examsList = examsData?.exams || examsData || [];
        // Filter exams that require payment
        const paymentExams = examsList.filter(e => e.paymentRequired && e.examFeeAmount > 0);
        setExams(paymentExams);

        // Fetch payment history
        const historyRes = await fetch(`${API_BASE}/api/payment/my-payments`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        const historyData = await historyRes.json();
        setPaymentHistory(historyData?.payments || historyData || []);
      } catch (err) {
        console.error('Failed to fetch payment data:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  // Check eligibility when exam is selected
  const checkEligibility = async (examId) => {
    if (!examId || !user?._id) return;
    setCheckingEligibility(true);
    setEligibilityStatus(null);
    try {
      const res = await fetch(`${API_BASE}/api/payment/check-eligibility`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ examId, studentId: user._id })
      });
      const data = await res.json();
      setEligibilityStatus(data);
    } catch (err) {
      setEligibilityStatus({ eligible: false, reason: 'Failed to check eligibility' });
    } finally {
      setCheckingEligibility(false);
    }
  };

  // Handle exam selection
  const handleExamSelect = (exam) => {
    setSelectedExam(exam);
    checkEligibility(exam._id);
  };

  // Load Razorpay script
  const loadRazorpayScript = () => {
    return new Promise((resolve) => {
      if (window.Razorpay) {
        resolve(true);
        return;
      }
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  // Initiate payment
  const initiatePayment = async () => {
    if (!selectedExam || !user) return;

    setProcessing(true);
    try {
      // Load Razorpay SDK
      const loaded = await loadRazorpayScript();
      if (!loaded) {
        alert('Failed to load payment gateway. Please try again.');
        setProcessing(false);
        return;
      }

      // Create order
      const orderRes = await fetch(`${API_BASE}/api/payment/create-order`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          examId: selectedExam._id,
          studentId: user._id
        })
      });

      const orderData = await orderRes.json();

      if (!orderRes.ok) {
        alert(orderData.message || 'Failed to create payment order');
        setProcessing(false);
        return;
      }

      const { order, razorpayKeyId, student, exam } = orderData;

      // Razorpay options
      const options = {
        key: razorpayKeyId,
        amount: order.amount,
        currency: order.currency,
        name: 'ACADEX',
        description: `Exam Fee - ${exam.title}`,
        image: 'https://res.cloudinary.com/dfeyi8eom/image/upload/acadex_tz3ew5.jpg',
        order_id: order.id,
        prefill: {
          name: student.name,
          email: student.email,
          contact: profile?.phone || ''
        },
        notes: {
          examId: selectedExam._id,
          studentId: user._id
        },
        theme: {
          color: '#0d9488' // Teal color matching ACADEX
        },
        handler: async function(response) {
          // Verify payment
          try {
            const verifyRes = await fetch(`${API_BASE}/api/payment/verify`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`
              },
              body: JSON.stringify({
                razorpayOrderId: response.razorpay_order_id,
                razorpayPaymentId: response.razorpay_payment_id,
                razorpaySignature: response.razorpay_signature
              })
            });

            const verifyData = await verifyRes.json();

            if (verifyData.verified) {
              // Generate receipt
              const receiptData = {
                transactionId: response.razorpay_payment_id,
                orderId: response.razorpay_order_id,
                amount: selectedExam.examFeeAmount,
                currency: 'INR',
                status: 'SUCCESS',
                paidAt: new Date().toISOString(),
                student: {
                  name: student.name,
                  email: student.email,
                  rollNo: student.rollNo
                },
                exam: {
                  title: exam.title,
                  date: exam.date
                },
                paymentMethod: 'Razorpay'
              };
              setReceipt(receiptData);
              setShowReceiptModal(true);

              // Refresh payment history
              const historyRes = await fetch(`${API_BASE}/api/payment/my-payments`, {
                headers: { Authorization: `Bearer ${token}` }
              });
              const historyData = await historyRes.json();
              setPaymentHistory(historyData?.payments || historyData || []);

              // Clear selection
              setSelectedExam(null);
              setEligibilityStatus(null);
            } else {
              alert('Payment verification failed. Please contact support.');
            }
          } catch (err) {
            console.error('Payment verification error:', err);
            alert('Payment verification failed. Please contact support.');
          } finally {
            setProcessing(false);
          }
        },
        modal: {
          ondismiss: function() {
            setProcessing(false);
          }
        }
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', function(response) {
        alert(`Payment failed: ${response.error.description}`);
        setProcessing(false);
      });
      rzp.open();

    } catch (err) {
      console.error('Payment initiation error:', err);
      alert('Failed to initiate payment. Please try again.');
      setProcessing(false);
    }
  };

  // Print receipt
  const printReceipt = () => {
    const printContent = document.getElementById('payment-receipt');
    if (!printContent) return;
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Payment Receipt - ACADEX</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 40px; }
            .receipt { max-width: 500px; margin: 0 auto; border: 2px solid #0d9488; padding: 30px; }
            .header { text-align: center; border-bottom: 2px solid #0d9488; padding-bottom: 20px; margin-bottom: 20px; }
            .logo { font-size: 28px; font-weight: bold; color: #0d9488; }
            .row { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #eee; }
            .label { color: #666; }
            .value { font-weight: 600; }
            .amount { font-size: 24px; color: #0d9488; text-align: center; margin: 20px 0; }
            .success { background: #d1fae5; color: #065f46; padding: 10px; border-radius: 8px; text-align: center; margin: 20px 0; }
            .footer { text-align: center; margin-top: 30px; font-size: 12px; color: #666; }
          </style>
        </head>
        <body>
          ${printContent.innerHTML}
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.print();
  };

  // Check if already paid for an exam
  const isAlreadyPaid = (examId) => {
    return paymentHistory.some(p => p.examId?._id === examId && p.status === 'PAID');
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-teal-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-teal-600 to-teal-700 rounded-2xl p-6 text-white shadow-lg">
        <div className="flex items-center gap-4">
          <div className="bg-white/20 p-4 rounded-xl">
            <FaCreditCard className="text-3xl" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">Exam Fee Payment</h1>
            <p className="text-teal-100">Pay your examination fees securely via Razorpay</p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
        <div className="flex border-b border-gray-200">
          <button
            onClick={() => setActiveTab('pay')}
            className={`flex-1 py-4 px-6 text-center font-semibold transition-colors ${
              activeTab === 'pay'
                ? 'bg-teal-50 text-teal-700 border-b-2 border-teal-600'
                : 'text-gray-600 hover:bg-gray-50'
            }`}
          >
            <FaCreditCard className="inline mr-2" />
            Make Payment
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`flex-1 py-4 px-6 text-center font-semibold transition-colors ${
              activeTab === 'history'
                ? 'bg-teal-50 text-teal-700 border-b-2 border-teal-600'
                : 'text-gray-600 hover:bg-gray-50'
            }`}
          >
            <FaHistory className="inline mr-2" />
            Payment History
          </button>
        </div>

        {/* Make Payment Tab */}
        {activeTab === 'pay' && (
          <div className="p-6">
            {exams.length === 0 ? (
              <div className="text-center py-12">
                <FaCheckCircle className="text-6xl text-green-400 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-gray-700 mb-2">All Fees Paid!</h3>
                <p className="text-gray-500">No pending exam fee payments at this time.</p>
              </div>
            ) : (
              <div className="grid lg:grid-cols-2 gap-6">
                {/* Exam Selection */}
                <div>
                  <h3 className="text-lg font-semibold text-gray-800 mb-4">Select Exam</h3>
                  <div className="space-y-3">
                    {exams.map((exam) => {
                      const paid = isAlreadyPaid(exam._id);
                      const isSelected = selectedExam?._id === exam._id;
                      return (
                        <div
                          key={exam._id}
                          onClick={() => !paid && handleExamSelect(exam)}
                          className={`p-4 rounded-xl border-2 cursor-pointer transition-all ${
                            paid
                              ? 'bg-green-50 border-green-200 cursor-not-allowed'
                              : isSelected
                              ? 'bg-teal-50 border-teal-500 shadow-md'
                              : 'bg-white border-gray-200 hover:border-teal-300 hover:shadow-sm'
                          }`}
                        >
                          <div className="flex justify-between items-start">
                            <div>
                              <h4 className="font-semibold text-gray-800">{exam.title}</h4>
                              <p className="text-sm text-gray-500 mt-1">
                                {new Date(exam.examDate || exam.date).toLocaleDateString('en-IN', {
                                  day: 'numeric',
                                  month: 'short',
                                  year: 'numeric'
                                })}
                              </p>
                              {exam.subject && (
                                <p className="text-sm text-gray-500">{exam.subject}</p>
                              )}
                            </div>
                            <div className="text-right">
                              <div className="text-xl font-bold text-teal-600">
                                ₹{exam.examFeeAmount}
                              </div>
                              {paid ? (
                                <span className="inline-flex items-center gap-1 text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full mt-1">
                                  <FaCheckCircle /> Paid
                                </span>
                              ) : (
                                <span className="text-xs text-amber-600 mt-1 block">Pending</span>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Payment Details */}
                <div>
                  {selectedExam ? (
                    <div className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-xl p-6 border border-gray-200">
                      <h3 className="text-lg font-semibold text-gray-800 mb-4">Payment Details</h3>
                      
                      {/* Student Info */}
                      <div className="bg-white rounded-lg p-4 mb-4 border border-gray-200">
                        <div className="flex items-center gap-3 mb-3">
                          <div className="w-10 h-10 bg-teal-100 rounded-full flex items-center justify-center">
                            <FaUser className="text-teal-600" />
                          </div>
                          <div>
                            <p className="font-semibold text-gray-800">{profile?.name || user?.name}</p>
                            <p className="text-sm text-gray-500">{profile?.rollNo || user?.rollNo}</p>
                          </div>
                        </div>
                        <div className="text-sm text-gray-600">
                          <p><FaEnvelope className="inline mr-2 text-gray-400" />{profile?.email || user?.email}</p>
                        </div>
                      </div>

                      {/* Exam Info */}
                      <div className="bg-white rounded-lg p-4 mb-4 border border-gray-200">
                        <p className="text-sm text-gray-500 mb-1">Exam</p>
                        <p className="font-semibold text-gray-800">{selectedExam.title}</p>
                        <p className="text-sm text-gray-500 mt-2">
                          Date: {new Date(selectedExam.examDate || selectedExam.date).toLocaleDateString('en-IN')}
                        </p>
                      </div>

                      {/* Eligibility Status */}
                      {checkingEligibility ? (
                        <div className="bg-white rounded-lg p-4 mb-4 border border-gray-200 text-center">
                          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-teal-600 mx-auto"></div>
                          <p className="text-sm text-gray-500 mt-2">Checking eligibility...</p>
                        </div>
                      ) : eligibilityStatus && (
                        <div className={`rounded-lg p-4 mb-4 ${
                          eligibilityStatus.eligible 
                            ? 'bg-green-50 border border-green-200' 
                            : 'bg-red-50 border border-red-200'
                        }`}>
                          {eligibilityStatus.eligible ? (
                            <div className="flex items-center gap-2 text-green-700">
                              <FaCheckCircle />
                              <span className="font-medium">Eligible for payment</span>
                            </div>
                          ) : (
                            <div className="text-red-700">
                              <div className="flex items-center gap-2">
                                <FaTimesCircle />
                                <span className="font-medium">Not Eligible</span>
                              </div>
                              <p className="text-sm mt-1">{eligibilityStatus.reason}</p>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Amount */}
                      <div className="bg-teal-600 text-white rounded-xl p-6 text-center mb-4">
                        <p className="text-teal-100 text-sm mb-1">Amount to Pay</p>
                        <p className="text-4xl font-bold">₹{selectedExam.examFeeAmount}</p>
                        <p className="text-teal-200 text-xs mt-2">Including all taxes</p>
                      </div>

                      {/* Pay Button */}
                      <button
                        onClick={initiatePayment}
                        disabled={processing || !eligibilityStatus?.eligible}
                        className={`w-full py-4 rounded-xl font-semibold text-lg transition-all flex items-center justify-center gap-3 ${
                          processing || !eligibilityStatus?.eligible
                            ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                            : 'bg-gradient-to-r from-teal-600 to-teal-700 text-white hover:from-teal-700 hover:to-teal-800 shadow-lg hover:shadow-xl'
                        }`}
                      >
                        {processing ? (
                          <>
                            <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                            Processing...
                          </>
                        ) : (
                          <>
                            <FaCreditCard />
                            Pay ₹{selectedExam.examFeeAmount} via Razorpay
                          </>
                        )}
                      </button>

                      {/* Security Note */}
                      <div className="flex items-center justify-center gap-2 mt-4 text-xs text-gray-500">
                        <FaCheckCircle className="text-green-500" />
                        <span>Secured by Razorpay • 100% Safe Payment</span>
                      </div>
                    </div>
                  ) : (
                    <div className="bg-gray-50 rounded-xl p-8 border-2 border-dashed border-gray-300 text-center">
                      <FaCreditCard className="text-5xl text-gray-300 mx-auto mb-4" />
                      <h3 className="text-lg font-semibold text-gray-600 mb-2">Select an Exam</h3>
                      <p className="text-gray-500">Choose an exam from the left to proceed with payment</p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Payment History Tab */}
        {activeTab === 'history' && (
          <div className="p-6">
            {paymentHistory.length === 0 ? (
              <div className="text-center py-12">
                <FaReceipt className="text-6xl text-gray-300 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-gray-600 mb-2">No Payment History</h3>
                <p className="text-gray-500">Your payment records will appear here</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="bg-gray-50 text-left">
                      <th className="px-4 py-3 text-sm font-semibold text-gray-600">Exam</th>
                      <th className="px-4 py-3 text-sm font-semibold text-gray-600">Amount</th>
                      <th className="px-4 py-3 text-sm font-semibold text-gray-600">Status</th>
                      <th className="px-4 py-3 text-sm font-semibold text-gray-600">Transaction ID</th>
                      <th className="px-4 py-3 text-sm font-semibold text-gray-600">Date</th>
                      <th className="px-4 py-3 text-sm font-semibold text-gray-600">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {paymentHistory.map((payment) => (
                      <tr key={payment._id} className="hover:bg-gray-50">
                        <td className="px-4 py-4 text-sm text-gray-800">
                          {payment.examId?.title || 'N/A'}
                        </td>
                        <td className="px-4 py-4 text-sm font-semibold text-gray-800">
                          ₹{payment.amount}
                        </td>
                        <td className="px-4 py-4">
                          <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                            payment.status === 'PAID'
                              ? 'bg-green-100 text-green-700'
                              : payment.status === 'PENDING'
                              ? 'bg-amber-100 text-amber-700'
                              : 'bg-red-100 text-red-700'
                          }`}>
                            {payment.status}
                          </span>
                        </td>
                        <td className="px-4 py-4 text-xs font-mono text-gray-600">
                          {payment.razorpayPaymentId || '-'}
                        </td>
                        <td className="px-4 py-4 text-sm text-gray-600">
                          {payment.paidAt 
                            ? new Date(payment.paidAt).toLocaleDateString('en-IN')
                            : new Date(payment.createdAt).toLocaleDateString('en-IN')
                          }
                        </td>
                        <td className="px-4 py-4">
                          {payment.status === 'PAID' && (
                            <button
                              onClick={() => {
                                setReceipt({
                                  transactionId: payment.razorpayPaymentId,
                                  orderId: payment.razorpayOrderId,
                                  amount: payment.amount,
                                  currency: 'INR',
                                  status: 'SUCCESS',
                                  paidAt: payment.paidAt,
                                  student: {
                                    name: profile?.name || user?.name,
                                    email: profile?.email || user?.email,
                                    rollNo: profile?.rollNo || user?.rollNo
                                  },
                                  exam: {
                                    title: payment.examId?.title,
                                    date: payment.examId?.examDate
                                  },
                                  paymentMethod: 'Razorpay'
                                });
                                setShowReceiptModal(true);
                              }}
                              className="text-teal-600 hover:text-teal-700 text-sm font-medium flex items-center gap-1"
                            >
                              <FaReceipt /> View Receipt
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Receipt Modal */}
      {showReceiptModal && receipt && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden">
            {/* Receipt Content */}
            <div id="payment-receipt" className="p-6">
              {/* Header */}
              <div className="text-center border-b-2 border-teal-600 pb-4 mb-4">
                <div className="flex items-center justify-center gap-2 mb-2">
                  <img
                    src="https://res.cloudinary.com/dfeyi8eom/image/upload/acadex_tz3ew5.jpg"
                    alt="ACADEX"
                    className="h-10 w-10 object-cover rounded"
                  />
                  <span className="text-2xl font-bold text-teal-700">ACADEX</span>
                </div>
                <p className="text-gray-500 text-sm">Payment Receipt</p>
              </div>

              {/* Success Badge */}
              <div className="bg-green-50 border border-green-200 rounded-lg p-3 mb-4 text-center">
                <FaCheckCircle className="text-green-600 text-2xl mx-auto mb-1" />
                <p className="text-green-700 font-semibold">Payment Successful</p>
              </div>

              {/* Amount */}
              <div className="bg-teal-50 rounded-xl p-4 text-center mb-4">
                <p className="text-teal-600 text-sm">Amount Paid</p>
                <p className="text-3xl font-bold text-teal-700">₹{receipt.amount}</p>
              </div>

              {/* Details */}
              <div className="space-y-3">
                <div className="flex justify-between py-2 border-b border-gray-100">
                  <span className="text-gray-500">Transaction ID</span>
                  <span className="font-mono text-sm font-medium text-gray-800">{receipt.transactionId}</span>
                </div>
                <div className="flex justify-between py-2 border-b border-gray-100">
                  <span className="text-gray-500">Student Name</span>
                  <span className="font-medium text-gray-800">{receipt.student?.name}</span>
                </div>
                <div className="flex justify-between py-2 border-b border-gray-100">
                  <span className="text-gray-500">Roll Number</span>
                  <span className="font-medium text-gray-800">{receipt.student?.rollNo}</span>
                </div>
                <div className="flex justify-between py-2 border-b border-gray-100">
                  <span className="text-gray-500">Exam</span>
                  <span className="font-medium text-gray-800">{receipt.exam?.title}</span>
                </div>
                <div className="flex justify-between py-2 border-b border-gray-100">
                  <span className="text-gray-500">Payment Method</span>
                  <span className="font-medium text-gray-800">{receipt.paymentMethod}</span>
                </div>
                <div className="flex justify-between py-2">
                  <span className="text-gray-500">Date & Time</span>
                  <span className="font-medium text-gray-800">
                    {new Date(receipt.paidAt).toLocaleString('en-IN')}
                  </span>
                </div>
              </div>

              {/* Footer */}
              <div className="mt-6 pt-4 border-t border-gray-200 text-center text-xs text-gray-500">
                <p>This is a computer-generated receipt.</p>
                <p>For queries, contact: support@acadex.edu</p>
              </div>
            </div>

            {/* Actions */}
            <div className="bg-gray-50 px-6 py-4 flex gap-3">
              <button
                onClick={() => setShowReceiptModal(false)}
                className="flex-1 py-3 border border-gray-300 rounded-lg font-semibold text-gray-700 hover:bg-gray-100 transition-colors"
              >
                Close
              </button>
              <button
                onClick={printReceipt}
                className="flex-1 py-3 bg-teal-600 text-white rounded-lg font-semibold hover:bg-teal-700 transition-colors flex items-center justify-center gap-2"
              >
                <FaPrint /> Print Receipt
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
