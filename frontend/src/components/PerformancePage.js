import React from "react";
import { motion } from "framer-motion";
import { FaChartLine } from "react-icons/fa";

export default function PerformancePage() {
  return (
    <div className="p-8 bg-gradient-to-br from-sky-100 via-sky-200 to-sky-300 min-h-screen">
      <motion.h2 className="text-4xl font-bold text-sky-900 mb-4 flex items-center gap-3">
        <FaChartLine /> Performance Analytics
      </motion.h2>
      <p className="text-sky-800 mb-6">
        Track grades, subject-wise progress, and performance over time.
      </p>

      <div className="bg-white p-6 rounded-2xl shadow-md">
        <p className="text-sky-800">📈 Performance charts will appear here.</p>
      </div>
    </div>
  );
}
