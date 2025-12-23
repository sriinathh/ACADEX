require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const http = require('http');
const { Server } = require('socket.io');

const connectDB = require('./config/db');
const authController = require('./controllers/authController_clean');
const authRoutes = require('./routes/authRoutes');
const adminRoutes = require('./routes/adminRoutes');

const PORT = process.env.PORT || 5000;

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: ['http://localhost:3000', 'http://localhost:3001'],
    credentials: true
  }
});

// expose io instance to express app so controllers can emit events
app.set('io', io);
// also store io in a small module so models/hooks can access it without req
try {
  require('./utils/io').setIo(io);
} catch (e) {
  console.warn('Could not set io in utils/io', e?.message || e);
}

// CORS - allow all origins for public verification endpoints
app.use(cors({ 
  origin: true, // Allow all origins
  credentials: true 
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Static uploads
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Root endpoints used by the frontend (compatibility)
app.post('/send-register-otp', authController.sendRegisterOtp);
app.post('/send-forgot-otp', authController.sendForgotOtp);
app.post('/reset-password', authController.resetPassword);

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/student', require('./routes/studentRoutes'));
// Faculty extras: approvals, staff directory, badges, leaderboard, analytics, profile
app.use('/api/faculty/extras', require('./routes/facultyExtras'));
app.use('/api/community', require('./routes/community'));
app.use('/api/quiz', require('./routes/quiz'));
app.use('/api/chatbot', require('./routes/chatbot'));
// Events routes (organizer APIs)
app.use('/api/events', require('./routes/event'));
// Faculty APIs
app.use('/api/faculty', require('./routes/faculty'));
// Redirect some common endpoints to faculty routes
app.use('/api/announcements', require('./routes/faculty'));
app.use('/api/analytics', require('./routes/faculty'));
app.use('/api/syllabus', require('./routes/faculty'));
// Notifications
app.use('/api/notifications', require('./routes/notifications'));
// Exam / seating routes
app.use('/api/exam', require('./routes/exam'));
// Mount seating manager routes (separate controller with file persistence)
app.use('/api/seating', require('./routes/seating'));
// Hall ticket and seating allocation routes
app.use('/api/hallticket', require('./routes/hallTicket'));
app.use('/api/hallticket-v2', require('./routes/hallTicketV2')); // New QR-based hall ticket system
app.use('/api/halltickets', require('./routes/hallTicketNew')); // NEW clean hall ticket system
app.use('/api/simple-hallticket', require('./routes/simpleHallTicket')); // Simple plain text QR hall ticket
app.use('/api/ticket', require('./routes/hallticketRoutes')); // Dynamic hall ticket with verification
app.use('/api/seating-allocation', require('./routes/seatingAllocation'));
// Exam management routes
app.use('/api/exam-management', require('./routes/examManagement'));
// Room management routes
app.use('/api/rooms', require('./routes/room'));
// Smart Learning & Live Class routes
app.use('/api/smart-learning', require('./routes/smartLearning'));
// Payment routes (Razorpay exam fee payment)
app.use('/api/payment', require('./routes/payment'));
// ML routes (AI + Machine Learning predictions)
app.use('/api/ml', require('./routes/ml'));
// Enhanced Faculty routes (CSV attendance, certificates, analytics)
app.use('/api/faculty-enhanced', require('./routes/facultyEnhanced'));
// Public routes (certificate verification - no auth required)
app.use('/api/certificate', require('./routes/publicRoutes'));
app.use('/api/public', require('./routes/publicRoutes'));

// ===== OPEN COURSE CREATION (any authenticated user) =====
const authMiddleware = require('./middleware/authMiddleware');
const Course = require('./models/Course');

app.post('/api/courses/create', authMiddleware, async (req, res) => {
  try {
    const { title, code, branch, year, semester, section, credits, description, autoEnroll } = req.body;
    
    if (!title) {
      return res.status(400).json({ success: false, error: 'Course title is required' });
    }
    
    // Generate unique code if not provided
    let courseCode = code;
    if (!courseCode) {
      const prefix = title.replace(/[^A-Z]/gi, '').substring(0, 3).toUpperCase() || 'CRS';
      courseCode = `${prefix}${Date.now().toString(36).toUpperCase()}`;
    }
    
    const course = new Course({
      title,
      code: courseCode,
      branch,
      department: branch,
      year,
      semester,
      section,
      credits: credits || 3,
      description,
      faculty: req.user.id,
      facultyId: req.user.id,
      autoEnroll: autoEnroll ? {
        enabled: true,
        criteria: { branch, year, semester, section }
      } : { enabled: false }
    });
    
    await course.save();
    
    // Auto-enroll students if enabled
    let enrolledCount = 0;
    if (autoEnroll) {
      try {
        enrolledCount = await course.autoEnrollStudents();
      } catch (e) {
        console.log('Auto-enroll warning:', e.message);
      }
    }
    
    console.log('Course created:', course._id, course.title, 'by user:', req.user.id);
    res.status(201).json({ 
      success: true, 
      course,
      enrolledCount,
      message: `Course created successfully${enrolledCount > 0 ? ` with ${enrolledCount} students enrolled` : ''}`
    });
  } catch (err) {
    console.error('Course creation error:', err);
    if (err.code === 11000) {
      return res.status(400).json({ success: false, error: 'Course code already exists' });
    }
    res.status(500).json({ success: false, error: err.message });
  }
});

app.get('/api/courses/my', authMiddleware, async (req, res) => {
  try {
    const courses = await Course.find({ 
      $or: [{ faculty: req.user.id }, { facultyId: req.user.id }] 
    }).populate('students', 'name email rollNo');
    res.json({ success: true, courses });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Dev-only: POST /api/dev/seed-admin -> create or return admin credentials
if (process.env.NODE_ENV !== 'production') {
  app.post('/api/dev/seed-admin', async (req, res) => {
    try {
      const bcrypt = require('bcryptjs');
      const User = require('./models/User');
      const email = (req.body && req.body.email) || 'admin@example.com';
      const password = (req.body && req.body.password) || 'Admin123';

      let user = await User.findOne({ email: email.toLowerCase() });
      if (!user) {
        const passwordHash = await bcrypt.hash(password, 10);
        user = await User.create({ name: 'Admin', email: email.toLowerCase(), passwordHash, roles: ['admin'] });
        return res.json({ success: true, message: 'Created admin', email: user.email, password });
      }

      // if exists, ensure admin role present
      if (!user.roles || !user.roles.includes('admin')) {
        user.roles = Array.from(new Set([...(user.roles || []), 'admin']));
        await user.save();
      }

      return res.json({ success: true, message: 'Admin exists', email: user.email });
    } catch (err) {
      console.error('dev seed-admin error', err);
      return res.status(500).json({ success: false, message: 'Seed failed', error: err.message || String(err) });
    }
  });
}

// Socket.IO real-time chat
io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  socket.on('join-room', (room) => {
    socket.join(room);
    console.log(`User ${socket.id} joined room: ${room}`);
  });

  socket.on('send-message', ({ room, message, sender }) => {
    io.to(room).emit('receive-message', {
      message,
      sender,
      timestamp: new Date()
    });
  });

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
  });
});

async function start() {
  await connectDB();

  // Dev-only: ensure a test admin exists for local development
  if (process.env.NODE_ENV !== 'production') {
    try {
      const bcrypt = require('bcryptjs');
      const User = require('./models/User');
      const adminEmail = 'admin@example.com';
      const existing = await User.findOne({ email: adminEmail });
      if (!existing) {
        const passwordHash = await bcrypt.hash('Admin123', 10);
        await User.create({ name: 'Admin', email: adminEmail, passwordHash, roles: ['admin'] });
        console.log('Dev seed: created admin user', adminEmail);
      } else {
        console.log('Dev seed: admin user already exists');
      }
    } catch (err) {
      console.error('Dev seed admin error:', err.message || err);
    }
  }

  server.listen(PORT, () => console.log(`✅ Server running on ${PORT}`));
}

start();

// Dev-only: expose DB connection info to help debugging local setups
if (process.env.NODE_ENV !== 'production') {
  const mongoose = require('mongoose');
  app.get('/api/dev/db-info', (req, res) => {
    try {
      return res.json({
        host: mongoose.connection.host || null,
        readyState: mongoose.connection.readyState || null,
        mongoUriEnv: process.env.MONGODB_URI || process.env.MONGO_URI || null
      });
    } catch (err) {
      return res.status(500).json({ error: err.message || String(err) });
    }
  });

  // Dev-only: public listing of LiveClass documents for quick frontend debugging
  try {
    const LiveClass = require('./models/LiveClass');
    app.get('/api/dev/live-classes', async (req, res) => {
      try {
        const items = await LiveClass.find().sort({ scheduledDate: -1 }).limit(50).lean();
        return res.json({ success: true, count: items.length, classes: items });
      } catch (err) {
        return res.status(500).json({ success: false, error: err.message || String(err) });
      }
    });
  } catch (e) {
    console.warn('Dev live-classes endpoint not available:', e?.message || e);
  }

  // Dev-only: echo request headers to help debug Authorization/CORS issues
  app.get('/api/dev/headers', (req, res) => {
    try {
      return res.json({ success: true, headers: req.headers });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message || String(err) });
    }
  });
}
