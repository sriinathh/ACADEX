import React from 'react';
import { motion } from 'framer-motion';
import useEvent from '../../../hooks/useEvent';

export default function QRScanner({ eventId, initial = 0 }) {
  const { event, loading } = useEvent(eventId);
  const scans = event?.attendanceCount ?? event?.scans ?? initial;

  return (
    <div className="p-3 bg-white/60 backdrop-blur rounded-lg border">
      <div className="text-sm font-semibold">QR Attendance</div>
      <div className="mt-3 flex items-center gap-4">
        <div className="w-24 h-24 bg-gray-100 rounded-lg flex items-center justify-center">QR</div>
        <div>
          <div className="text-xs text-slate-500">Scans</div>
          <motion.div animate={{ scale: 1.05 }} className="text-2xl font-bold">
            {loading ? '…' : scans}
          </motion.div>
        </div>
      </div>
    </div>
  );
}
