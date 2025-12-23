import React from 'react';
import { motion } from 'framer-motion';
import useEvent from '../../../hooks/useEvent';

export default function LiveRegistrationCounter({ eventId, initial = 0 }) {
  const { event, loading } = useEvent(eventId);
  const count = event?.registrations?.length ?? initial;

  return (
    <div className="p-3 bg-white/60 backdrop-blur rounded-lg border text-center">
      <div className="text-xs text-slate-500">Live Registrations</div>
      <motion.div key={count} initial={{ scale: 0.9 }} animate={{ scale: 1 }} className="text-3xl font-bold mt-1">
        {loading ? '…' : count}
      </motion.div>
    </div>
  );
}
