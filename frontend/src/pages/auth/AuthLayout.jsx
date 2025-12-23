import React from "react";
import AuthForm from "./AuthForm";

export default function AuthLayout() {
  return (
    <div className="min-h-screen w-full flex font-sans">

      {/* LEFT SIDE — MODERN IMAGE PANEL */}
      <div className="hidden md:flex md:w-1/2 relative overflow-hidden">

        {/* Image */}
        <img
          src="https://images.unsplash.com/photo-1523240795612-9a054b0db644?q=80&w=1600"
          alt="Campus"
          className="absolute inset-0 w-full h-full object-cover scale-105"
        />

        {/* Gradient Overlay */}
        <div className="absolute inset-0 bg-gradient-to-br from-black/70 via-black/40 to-transparent" />

        {/* Content */}
        <div className="relative z-10 flex flex-col justify-center px-14 text-white">
          <h1 className="text-5xl font-bold leading-tight mb-6">
            Welcome to <br />
            <span className="text-teal-300">ACADEX</span>
          </h1>

        <p className="text-lg md:text-xl text-white/90 max-w-lg leading-relaxed tracking-wide">
  A modern academic & examination management platform
  designed for students, faculty, and administrators.
</p>


          <div className="mt-10 flex gap-3">
            <span className="px-4 py-1 text-xs rounded-full bg-white/10 border border-white/20">
              AI Powered
            </span>
            <span className="px-4 py-1 text-xs rounded-full bg-white/10 border border-white/20">
              Secure Exams
            </span>
            <span className="px-4 py-1 text-xs rounded-full bg-white/10 border border-white/20">
              Smart Seating
            </span>
          </div>
        </div>
      </div>

      {/* RIGHT SIDE — FORM */}
      <div className="w-full md:w-1/2 flex items-center justify-center bg-gray-50 px-6">
        <AuthForm
          roleKey="student"
          roleLabel="Student"
          redirectTo="/student/dashboard"
        />
      </div>

    </div>
  );
}
