# 🎓 ACADEX - Academic Excellence Management System

<div align="center">

![ACADEX Banner](https://res.cloudinary.com/dfeyi8eom/image/upload/acadex_tz3ew5.jpg)

**A comprehensive, AI-powered academic management platform for modern educational institutions**

[![Node.js](https://img.shields.io/badge/Node.js-18.x-green.svg)](https://nodejs.org/)
[![React](https://img.shields.io/badge/React-19.x-blue.svg)](https://reactjs.org/)
[![MongoDB](https://img.shields.io/badge/MongoDB-7.x-green.svg)](https://mongodb.com/)
[![Socket.IO](https://img.shields.io/badge/Socket.IO-4.x-black.svg)](https://socket.io/)
[![License](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

[Features](#-features) • [Installation](#-installation) • [Tech Stack](#-tech-stack) • [API Documentation](#-api-documentation) • [Screenshots](#-screenshots)

</div>

---

##  Table of Contents

- [Overview](#-overview)
- [Features](#-features)
- [Tech Stack](#-tech-stack)
- [Project Structure](#-project-structure)
- [Installation](#-installation)
- [Environment Variables](#-environment-variables)
- [API Documentation](#-api-documentation)
- [User Roles](#-user-roles)
- [Screenshots](#-screenshots)
- [Contributing](#-contributing)
- [License](#-license)

---

##  Overview

**ACADEX** (Academic Excellence) is a full-stack web application designed to revolutionize academic administration and student learning experiences. It provides a unified platform for students, faculty, administrators, and event managers to collaborate, learn, and manage academic activities efficiently.

###  Key Objectives

- **Streamline Academic Operations** - Automate exam scheduling, hall ticket generation, and seating arrangements
- **Enhance Learning Experience** - AI-powered learning paths, adaptive quizzes, and personalized study plans
- **Real-time Collaboration** - Live classes, instant notifications, and community features
- **Data-Driven Insights** - ML-based performance predictions and analytics dashboards

---

##  Features

### 👨 Student Portal

| Feature | Description |
|---------|-------------|
| ** Smart Dashboard** | Personalized dashboard with upcoming exams, assignments, attendance, and progress tracking |
| ** QR Hall Tickets** | Auto-generated hall tickets with QR codes for instant verification via Google Lens |
| ** AI Learning Paths** | Personalized learning paths generated from syllabus PDFs using AI |
| ** Adaptive Quizzes** | Difficulty-adjusting quizzes that adapt to student performance |
| ** Video Learning** | Video lectures with embedded quizzes and certificate generation |
| ** Interactive Mind Maps** | AI-generated mind maps for visual learning and revision |
| ** Performance Analytics** | Detailed analytics with ML-powered grade predictions |
| ** Gamification** | XP, badges, streaks, and leaderboards to motivate learning |
| ** Live Classes** | Join faculty-scheduled live classes with meeting links |
| ** Real-time Notifications** | Instant updates on events, assignments, and announcements |
| ** Certificates** | Auto-generated certificates for course/quiz completion |
| ** Fee Payment** | Integrated Razorpay payment gateway for exam fees |

###  Faculty Dashboard

| Feature | Description |
|---------|-------------|
| **📚 Course Management** | Create and manage courses with enrolled students |
| **📝 Assignment Creation** | Create, distribute, and grade assignments |
| **📖 Notes Upload** | Upload study materials and notes for students |
| **📊 Attendance Tracking** | Mark and track student attendance |
| **🎥 Live Class Scheduling** | Schedule and manage live classes with Google Meet/Zoom integration |
| **📈 Student Analytics** | View individual and class-wide performance metrics |
| **🧠 Syllabus Coverage** | Track and update syllabus coverage progress |
| **📢 Announcements** | Post announcements to specific courses or all students |
| **📋 Exam Management** | Create and manage exams with hall ticket generation |
| **🔮 ML Predictions** | AI-powered predictions for student performance |

### 👨‍💼 Admin Panel

| Feature | Description |
|---------|-------------|
| **👥 User Management** | Manage all users with role assignment capabilities |
| **🎭 Role Management** | Grant/revoke multiple roles (student, faculty, admin, seating, events) |
| **📊 System Analytics** | Platform-wide analytics and usage statistics |
| **✅ Event Approval** | Review and approve/reject event submissions |
| **🔐 Access Control** | Comprehensive permission management |
| **📝 Audit Logs** | Track all administrative actions |

### 🎪 Event Management

| Feature | Description |
|---------|-------------|
| **📅 Event Creation** | Create events with posters, descriptions, and registration |
| **✅ Approval Workflow** | Admin approval system for event publishing |
| **👥 Registration Management** | Track and manage event registrations |
| **🔔 Real-time Updates** | Socket.IO powered live event notifications |
| **📊 Event Analytics** | Registration statistics and attendance tracking |

### 🪑 Seating Management

| Feature | Description |
|---------|-------------|
| **🏛️ Room Management** | Configure exam halls with capacity and layout |
| **🎲 Auto Allocation** | Intelligent seating arrangement algorithms |
| **📍 Visual Seating Charts** | Interactive seating visualization |
| **✅ QR Verification** | Verify student seating via QR code scanning |
| **📋 Export Reports** | Generate seating reports and hall allocations |

---

## 🛠️ Tech Stack

### Frontend
```
React 19.x          - UI Framework
React Router 7.x    - Client-side routing
Tailwind CSS        - Utility-first CSS framework
Framer Motion       - Animations
Recharts            - Data visualization
Socket.IO Client    - Real-time communication
Axios               - HTTP client
React Icons         - Icon library
React Hot Toast     - Toast notifications
```

### Backend
```
Node.js 18.x        - Runtime environment
Express.js 4.x      - Web framework
MongoDB 7.x         - NoSQL database
Mongoose 7.x        - MongoDB ODM
Socket.IO 4.x       - Real-time bidirectional communication
JWT                 - Authentication
Bcrypt.js           - Password hashing
Multer              - File uploads
Nodemailer          - Email service
QRCode              - QR code generation
PDF-Lib             - PDF generation
Razorpay            - Payment gateway
```

### AI/ML Integration
```
Google Generative AI    - Learning path generation
Mistral AI              - Chatbot and insights
Custom ML Models        - Performance predictions
```

---

## 📁 Project Structure

```
ACADEX/
├── backend/
│   ├── config/
│   │   └── db.js                    # MongoDB connection
│   ├── controllers/
│   │   ├── adminController.js       # Admin operations
│   │   ├── authController.js        # Authentication
│   │   ├── eventController.js       # Event management
│   │   ├── examController.js        # Exam operations
│   │   ├── facultyController.js     # Faculty operations
│   │   ├── hallTicketController.js  # Hall ticket generation
│   │   ├── learningPathController.js# AI learning paths
│   │   ├── mindMapController.js     # Mind map generation
│   │   ├── paymentController.js     # Razorpay integration
│   │   ├── quizController.js        # Quiz management
│   │   ├── seatingController.js     # Seating allocation
│   │   ├── smartLearningController.js # Live classes & syllabus
│   │   └── studentController.js     # Student operations
│   ├── middleware/
│   │   ├── auth.js                  # JWT authentication
│   │   ├── authMiddleware.js        # Auth middleware
│   │   ├── roleMiddleware.js        # Role-based access
│   │   └── upload.js                # File upload config
│   ├── models/
│   │   ├── User.js                  # User schema
│   │   ├── Course.js                # Course schema
│   │   ├── Exam.js                  # Exam schema
│   │   ├── HallTicket.js            # Hall ticket schema
│   │   ├── Assignment.js            # Assignment schema
│   │   ├── Attendance.js            # Attendance schema
│   │   ├── Event.js                 # Event schema
│   │   ├── LiveClass.js             # Live class schema
│   │   ├── Certificate.js           # Certificate schema
│   │   ├── LearningPath.js          # Learning path schema
│   │   ├── MindMap.js               # Mind map schema
│   │   └── ...                      # Other models
│   ├── routes/
│   │   ├── authRoutes.js            # Auth endpoints
│   │   ├── studentRoutes.js         # Student endpoints
│   │   ├── faculty.js               # Faculty endpoints
│   │   ├── admin.js                 # Admin endpoints
│   │   ├── event.js                 # Event endpoints
│   │   ├── hallTicketV2.js          # QR hall tickets
│   │   ├── smartLearning.js         # AI learning endpoints
│   │   └── ...                      # Other routes
│   ├── uploads/                     # File storage
│   ├── utils/
│   │   ├── emailService.js          # Email utilities
│   │   ├── qrGenerator.js           # QR code generation
│   │   └── seatingAlgorithm.js      # Seating logic
│   ├── server.js                    # Express app entry
│   └── package.json
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── api/
│   │   │   ├── client.js            # Axios instance
│   │   │   └── studentApi.js        # API functions
│   │   ├── components/
│   │   │   ├── student/
│   │   │   │   ├── AILearningPathGenerator.jsx
│   │   │   │   ├── AdaptiveQuiz.jsx
│   │   │   │   ├── AchievementsDashboard.jsx
│   │   │   │   ├── InteractiveMindMap.jsx
│   │   │   │   ├── VideoPlayer.jsx
│   │   │   │   ├── AIStudyAssistant.jsx
│   │   │   │   └── ...
│   │   │   ├── faculty/
│   │   │   ├── admin/
│   │   │   ├── common/
│   │   │   └── ui/
│   │   ├── context/
│   │   │   └── AuthContext.js       # Auth state management
│   │   ├── pages/
│   │   │   ├── StudentDashboard.jsx
│   │   │   ├── FacultyDashboardNew.jsx
│   │   │   ├── AdminDashboard.jsx
│   │   │   ├── EventManagerDashboard.jsx
│   │   │   ├── SeatingManagerDashboard.jsx
│   │   │   └── ...
│   │   ├── App.js                   # Main app component
│   │   └── index.js                 # React entry
│   ├── tailwind.config.js
│   └── package.json
│
└── README.md
```

---

## 🚀 Installation

### Prerequisites

- Node.js 18.x or higher
- MongoDB 7.x (local or Atlas)
- npm or yarn

### 1. Clone the Repository

```bash
git clone https://github.com/yourusername/acadex.git
cd acadex
```

### 2. Backend Setup

```bash
cd backend

# Install dependencies
npm install

# Create environment file
cp .env.example .env

# Configure your .env file (see Environment Variables section)

# Seed admin user
npm run seed:admin

# Start development server
npm run dev
```

### 3. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Start development server
npm start
```

### 4. Access the Application

- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:5000

---

##  Environment Variables

Create a `.env` file in the backend directory:

```env
# Server
PORT=5000
NODE_ENV=development

# MongoDB
MONGODB_URI=mongodb://localhost:27017/acadex

# JWT
JWT_SECRET=your-super-secret-jwt-key
JWT_EXPIRE=7d

# Email (Nodemailer)
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password

# Razorpay Payment
RAZORPAY_KEY_ID=your-razorpay-key
RAZORPAY_KEY_SECRET=your-razorpay-secret

# Google OAuth
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret

# AI Services (Optional)
GEMINI_API_KEY=your-gemini-api-key
MISTRAL_API_KEY=your-mistral-api-key

# Cloudinary (Optional - for file uploads)
CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret
```

---

## 📚 API Documentation

### Authentication Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | Login with email/password |
| POST | `/api/auth/google` | Google OAuth login |
| POST | `/api/auth/send-otp` | Send OTP for verification |
| POST | `/api/auth/verify-otp` | Verify OTP |
| GET | `/api/auth/me` | Get current user |

### Student Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/student/profile` | Get student profile |
| PUT | `/api/student/profile` | Update profile |
| GET | `/api/student/dashboard` | Get dashboard data |
| GET | `/api/student/exams` | Get upcoming exams |
| GET | `/api/student/assignments` | Get assignments |
| GET | `/api/student/notes` | Get faculty notes |
| GET | `/api/student/attendance` | Get attendance |
| GET | `/api/student/hallticket` | Get hall tickets |
| GET | `/api/student/certificates` | Get certificates |
| GET | `/api/student/videos` | Get video lectures |
| POST | `/api/student/learning/generate` | Generate AI learning path |
| GET | `/api/student/mindmaps` | Get mind maps |

### Faculty Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/faculty/courses` | Get faculty courses |
| POST | `/api/faculty/courses` | Create course |
| GET | `/api/faculty/students` | Get all students |
| POST | `/api/faculty/notes` | Upload notes |
| POST | `/api/faculty/assignments` | Create assignment |
| POST | `/api/faculty/attendance/mark` | Mark attendance |
| GET | `/api/faculty/live-classes` | Get live classes |
| POST | `/api/faculty/live-classes` | Schedule live class |
| POST | `/api/faculty/exams` | Create exam |

### Hall Ticket Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/simple-hallticket/my-ticket` | Get QR hall ticket |
| GET | `/api/hallticket-v2/my-tickets` | Get all hall tickets |
| POST | `/api/hallticket-v2/generate` | Generate hall ticket |
| GET | `/api/hallticket-v2/verify/:id` | Verify hall ticket (public) |

### Event Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/events` | Get all events |
| GET | `/api/events/upcoming` | Get upcoming events |
| POST | `/api/events` | Create event |
| POST | `/api/events/:id/register` | Register for event |
| PUT | `/api/events/:id/approve` | Approve event (admin) |

---

## 👥 User Roles

| Role | Description | Access Level |
|------|-------------|--------------|
| **Student** | Regular student user | Student dashboard, courses, exams, events |
| **Faculty** | Teaching staff | Faculty dashboard, course management, grading |
| **Admin** | System administrator | Full access, user management, approvals |
| **Seating** | Seating manager | Room management, seating allocation |
| **Events** | Event manager | Event creation and management |

> **Note**: Users can have multiple roles simultaneously

---

## 📸 Screenshots

### Student Dashboard
- Personalized dashboard with exam countdown
- AI learning path recommendations
- Achievement badges and XP tracking

### Faculty Dashboard
- Course management interface
- Student performance analytics
- Live class scheduling

### Hall Ticket with QR
- Auto-generated hall tickets
- Plain text QR readable by Google Lens
- Downloadable PDF format

### Admin Panel
- User management with role assignment
- Event approval workflow
- System analytics

---

## 🔄 Real-time Features

ACADEX uses **Socket.IO** for real-time features:

- 📢 **Live Event Notifications** - Instant updates when new events are approved
- 🔔 **Push Notifications** - Real-time alerts for assignments, grades, announcements
- 💬 **Live Class Updates** - Notification when live class starts
- 🎫 **Hall Ticket Updates** - Instant notification on hall ticket generation

---

## 🧪 Testing

```bash
# Backend tests
cd backend
npm test

# Frontend tests
cd frontend
npm test
```

---

## 🚢 Deployment

### Backend (Node.js)

```bash
# Build for production
npm install --production

# Start with PM2
pm2 start server.js --name acadex-api
```

### Frontend (React)

```bash
# Build for production
npm run build

# Serve with nginx or any static server
```

### Docker (Optional)

```bash
# Build and run with Docker Compose
docker-compose up -d
```

---

##  Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

---

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

## 👨‍💻 Author

**Srinath** - *Full Stack Developer*

- GitHub: [@srinathh](https://github.com/srinathh)
- LinkedIn: [Srinath](https://linkedin.com/in/srinath)

---

## 🙏 Acknowledgments

- React.js team for the amazing framework
- MongoDB team for the robust database
- All open-source contributors

---

<div align="center">

**⭐ Star this repository if you found it helpful!**

Made with ❤️ for Academic Excellence

</div>
