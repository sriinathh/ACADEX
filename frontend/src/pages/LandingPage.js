import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

export default function Landing() {
  const navigate = useNavigate();
  const [showRoleModal, setShowRoleModal] = useState(false);

  const roles = [
    {
      id: "student",
      name: "Student",
      description: "Learn with AI-powered paths, quizzes, and projects.",
      color:
        "bg-emerald-50 border-emerald-200 hover:border-emerald-400 text-emerald-700",
      route: "/login/student",
    },
    {
      id: "faculty",
      name: "Faculty",
      description: "Create courses, manage classes, and track performance.",
      color:
        "bg-blue-50 border-blue-200 hover:border-blue-400 text-blue-700",
      route: "/login/faculty",
    },
    {
      id: "seating",
      name: "Seating Manager",
      description: "Plan exam halls, seating charts, and allocations.",
      color:
        "bg-orange-50 border-orange-200 hover:border-orange-400 text-orange-700",
      route: "/login/seating",
    },
    {
      id: "events",
      name: "Events Organizer",
      description: "Publish events, manage registrations, and schedules.",
      color:
        "bg-purple-50 border-purple-200 hover:border-purple-400 text-purple-700",
      route: "/login/events",
    },
    {
      id: "admin",
      name: "Admin",
      description: "Control roles, access, and system configuration.",
      color: "bg-red-50 border-red-200 hover:border-red-400 text-red-700",
      route: "/admin-login",
    },
  ];

  const handleRoleSelect = (role) => {
    navigate(role.route);
  };

  return (
    <div className="min-h-screen bg-white">
      {/* ================= HEADER ================= */}
      <header className="w-full border-b bg-white sticky top-0 z-50">
        <div className="max-w-7xl mx-auto flex items-center justify-between px-6 py-4">
          {/* LOGO */}
          <div className="flex items-center gap-2">
            <div className="font-bold text-xl tracking-tight text-gray-900">
              ACAD<span className="text-emerald-600">EX</span>
            </div>
          </div>

          {/* NAVIGATION */}
          <nav className="hidden md:flex items-center gap-8 text-sm text-gray-600">
            <a href="#home" className="hover:text-gray-900 transition">
              Home
            </a>
            <a href="#features" className="hover:text-gray-900 transition">
              Features
            </a>
            <a href="#about" className="hover:text-gray-900 transition">
              About
            </a>
          </nav>

          {/* BUTTONS */}
          <div className="flex items-center gap-3">
            {/* Login → Student login */}
            <button
              onClick={() => navigate("/login/student")}
              className="px-4 py-2 text-sm text-gray-700 hover:text-gray-900 transition"
            >
              Login
            </button>

            {/* Get Started opens role-select modal */}
            <button
              onClick={() => setShowRoleModal(true)}
              className="px-5 py-2 text-sm rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 transition shadow-sm"
            >
              Get Started
            </button>
          </div>
        </div>
      </header>

      {/* ================= HERO SECTION ================= */}
      <section
        id="home"
        className="max-w-7xl mx-auto px-6 py-20 flex flex-col items-center text-center"
      >
        <div className="inline-flex items-center gap-2 rounded-full border border-blue-100 px-4 py-1 text-xs font-medium text-blue-700 mb-5 bg-emerald-50/60">
          AI-Powered • Multi-Role Campus Platform
        </div>

        <div className="max-w-3xl mx-auto">
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-gray-900 leading-tight tracking-tight">
            One Platform for{" "}
            <span className="text-emerald-600">
              Learning, Exams & Events
            </span>
          </h1>

          <p className="mt-6 text-base md:text-lg text-gray-600 leading-relaxed">
            ACADEX connects{" "}
            <span className="font-semibold text-gray-800">
              students, faculty, admins, event organizers, and seating
              managers
            </span>{" "}
            in one intelligent system — from daily learning to exam seating,
            hall tickets, and campus events.
          </p>

          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <button
              onClick={() => setShowRoleModal(true)}
              className="px-6 py-3 rounded-lg bg-emerald-600 text-white font-medium hover:bg-emerald-700 transition shadow-md"
            >
              Start Now
            </button>

            <button
              onClick={() => {
                const el = document.getElementById("features");
                if (el) el.scrollIntoView({ behavior: "smooth" });
              }}
              className="px-6 py-3 rounded-lg border border-gray-300 text-gray-700 font-medium hover:bg-gray-50 transition"
            >
              Explore Features
            </button>
          </div>

          <p className="mt-4 text-xs md:text-sm text-gray-500">
            No complex setup. Choose your role and jump straight into your
            dashboard.
          </p>
        </div>
      </section>

      {/* ================= FEATURES SECTION ================= */}
      <section id="features" className="bg-gray-50 py-20">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-3xl font-bold text-gray-900">
              What You Get With ACADEX
            </h2>
            <p className="mt-3 text-gray-600 text-sm md:text-base">
              From personalized learning to exam logistics — everything is
              managed in one clean, unified platform.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              {
                title: "AI Adaptive Learning",
                desc: "Smart recommendations that adapt to your strengths, weaknesses, and pace.",
              },
              {
                title: "Role-Based Dashboards",
                desc: "Dedicated dashboards for students, faculty, admins, and event managers.",
              },
              {
                title: "Exam & Seating Management",
                desc: "Plan seating layouts, generate hall tickets, and manage exam workflows.",
              },
              {
                title: "Progress & Analytics",
                desc: "Visualize student performance, course completion, and engagement metrics.",
              },
              {
                title: "Events & Community",
                desc: "Host hackathons, workshops, and campus events with streamlined workflows.",
              },
              {
                title: "Placement Readiness",
                desc: "Mock tests, interview prep, and skill tracking to help you get job-ready.",
              },
            ].map((f) => (
              <div
                key={f.title}
                className="p-6 bg-white rounded-lg border border-gray-200 hover:border-emerald-200 hover:shadow-md transition-transform transform hover:-translate-y-1"
              >
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  {f.title}
                </h3>
                <p className="text-sm text-gray-600 leading-relaxed">
                  {f.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ================= ABOUT SECTION ================= */}
      <section id="about" className="py-20">
        <div className="max-w-4xl mx-auto px-6 text-center">
          <h2 className="text-3xl font-bold text-gray-900 mb-4">
            About ACADEX
          </h2>
          <p className="text-lg text-gray-600 leading-relaxed">
            ACADEX is an{" "}
            <span className="font-semibold text-gray-800">AI-native campus
            platform</span> that brings together learning, evaluation, events,
            and administration. Whether you&apos;re a student preparing for
            placements, a faculty managing classes, or an admin handling
            exams, ACADEX keeps everything structured, trackable, and
            simple.
          </p>
        </div>
      </section>

      {/* ================= FOOTER ================= */}
      <footer className="border-t bg-white py-12">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            {/* Logo */}
            <div>
              <h3 className="text-lg font-bold text-gray-900 mb-3">
                ACAD<span className="text-emerald-600">EX</span>
              </h3>
              <p className="text-sm text-gray-600">
                Learn Today, Lead Tomorrow.
              </p>
            </div>

            <div>
              <h4 className="font-semibold text-sm text-gray-900 mb-3">
                Company
              </h4>
              <ul className="space-y-2 text-sm text-gray-600">
                <li>About</li>
                <li>Careers</li>
                <li>Contact</li>
              </ul>
            </div>

            <div>
              <h4 className="font-semibold text-sm text-gray-900 mb-3">
                Products
              </h4>
              <ul className="space-y-2 text-sm text-gray-600">
                <li>Courses</li>
                <li>Projects</li>
                <li>Mentorship</li>
              </ul>
            </div>

            <div>
              <h4 className="font-semibold text-sm text-gray-900 mb-3">
                Contact
              </h4>
              <p className="text-sm text-gray-600">
                Hyderabad, India
                <br />
                support@acadex.com
              </p>
            </div>
          </div>

          <div className="mt-8 pt-8 border-t text-center text-sm text-gray-500">
            © {new Date().getFullYear()} ACADEX. All rights reserved.
          </div>
        </div>
      </footer>

      {/* ================= ROLE SELECTION MODAL ================= */}
      {showRoleModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full overflow-hidden">
            {/* Modal Header */}
            <div className="border-b px-6 py-4 flex justify-between items-center">
              <div>
                <h2 className="text-xl font-semibold text-gray-900">
                  Select Your Role
                </h2>
                <p className="text-sm text-gray-500 mt-1">
                  Choose how you want to enter ACADEX.
                </p>
              </div>
              <button
                onClick={() => setShowRoleModal(false)}
                className="text-gray-400 hover:text-gray-600 text-2xl leading-none"
              >
                ×
              </button>
            </div>

            {/* Role Grid */}
            <div className="p-6">
              <div className="grid grid-cols-2 gap-3">
                {roles.map((role) => (
                  <div
                    key={role.id}
                    onClick={() => handleRoleSelect(role)}
                    className={`p-4 rounded-lg border-2 cursor-pointer transition-all ${role.color} hover:shadow-sm hover:-translate-y-0.5`}
                  >
                    <h3 className="font-semibold text-base mb-1">
                      {role.name}
                    </h3>
                    <p className="text-xs opacity-80 leading-relaxed">
                      {role.description}
                    </p>
                  </div>
                ))}
              </div>
              <p className="mt-4 text-[11px] text-gray-500 text-center">
                You can always switch roles later by logging in with the
                appropriate account.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
