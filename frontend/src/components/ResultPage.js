import React from "react";
import { motion } from "framer-motion";
import { FaLaptopCode } from "react-icons/fa";

export default function ResultPage() {
  return (
    <div className="p-8 bg-gradient-to-br from-sky-100 via-sky-200 to-sky-300 min-h-screen">
      <motion.h2 className="text-4xl font-bold text-sky-900 mb-4 flex items-center gap-3">
        <FaLaptopCode /> Results
      </motion.h2>
      <p className="text-sky-800 mb-6">
        View semester results, internal marks, and progress reports.
      </p>
    </div>
  );
}
