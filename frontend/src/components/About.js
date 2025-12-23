import React from "react";
import SafeImg from './SafeImg';

export default function About() {
  return (
    <div className="min-h-screen bg-white dark:bg-[#0a0f1a] text-gray-900 dark:text-gray-100 px-8 md:px-20 py-20">

      <h1 className="text-5xl font-extrabold text-center">
        About <span className="text-green-600">ACADEX+</span>
      </h1>

      <p className="text-gray-600 dark:text-gray-300 max-w-3xl mx-auto text-center mt-6 text-lg">
        ACADEX+ is an AI-powered learning ecosystem created to help students learn smarter,
        build real-world skills, and prepare for career success with adaptive technology.
      </p>

      {/* Mission */}
      <section className="mt-20">
        <h2 className="text-3xl font-bold mb-4">🔥 Our Mission</h2>
        <p className="text-lg text-gray-600 dark:text-gray-300 max-w-3xl">
          To bridge the gap between traditional education and real-world skills using Artificial Intelligence.
          We empower learners with personalized learning paths, advanced analytics and job-ready projects.
        </p>
      </section>

      {/* Vision */}
      <section className="mt-12">
        <h2 className="text-3xl font-bold mb-4">🚀 Our Vision</h2>
        <p className="text-lg text-gray-600 dark:text-gray-300 max-w-3xl">
          To create India’s smartest learning platform where every student progresses at their own pace,
          guided by adaptive AI mentors and hands-on project-based learning.
        </p>
      </section>

      {/* Team */}
      <section className="mt-20">
        <h2 className="text-3xl font-bold text-center mb-10">Meet the Team</h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-10 max-w-5xl mx-auto">

          {[
            { name: "Srinath", role: "Founder / Developer", img: "https://randomuser.me/api/portraits/men/70.jpg" },
            { name: "Arpitha", role: "UI Designer", img: "https://randomuser.me/api/portraits/women/75.jpg" },
            { name: "Chandana", role: "Content & Testing", img: "https://randomuser.me/api/portraits/women/85.jpg" },
          ].map((t) => (
            <div
              key={t.name}
              className="p-8 text-center shadow-xl bg-white dark:bg-[#101827] rounded-2xl border dark:border-gray-700 hover:scale-[1.03] transition"
            >
              <SafeImg src={t.img} className="w-28 h-28 rounded-full mx-auto mb-4 shadow" />
              <h3 className="text-xl font-bold">{t.name}</h3>
              <p className="text-gray-500 dark:text-gray-300">{t.role}</p>
            </div>
          ))}

        </div>
      </section>

    </div>
  );
}
