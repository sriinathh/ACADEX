import React from 'react';
import { motion } from 'framer-motion';
import SafeImg from '../../SafeImg';
import useEvent from '../../../hooks/useEvent';

export default function PosterWall({ posters = [], eventId }) {
  const { event } = useEvent(eventId);
  const list = event?.posters || event?.posterURLs || posters;
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
      {(list || []).map((p, i) => (
        <motion.div whileHover={{ scale: 1.03 }} key={p?.id || p?._id || i} className="overflow-hidden rounded-lg bg-gray-100 h-40">
          {p ? <SafeImg src={p?.url || p?.src || p} alt={`poster-${i}`} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-sm">No image</div>}
        </motion.div>
      ))}
    </div>
  );
}
