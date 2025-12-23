import React, { useEffect, useState } from 'react';
import useEvent from '../../../hooks/useEvent';

export default function CountdownTimer({ date, eventId, event: eventProp }) {
  const { event } = useEvent(eventId, { initialEvent: eventProp });
  const d = event?.eventDate || event?.date || date;
  const [remaining, setRemaining] = useState('');
  useEffect(() => {
    if (!d) return;
    const update = () => {
      const now = new Date();
      const target = new Date(d);
      const diff = target - now;
      if (diff <= 0) return setRemaining('Started');
      const days = Math.floor(diff / (1000*60*60*24));
      const hours = Math.floor((diff / (1000*60*60)) % 24);
      const mins = Math.floor((diff / (1000*60)) % 60);
      setRemaining(`${days}d ${hours}h ${mins}m`);
    };
    update();
    const id = setInterval(update, 60*1000);
    return () => clearInterval(id);
  }, [date]);
  return (
    <div className="p-3 bg-white/50 backdrop-blur rounded-lg border text-center">
      <div className="text-xs text-slate-500">Countdown</div>
      <div className="text-lg font-semibold mt-1">{remaining || 'TBA'}</div>
    </div>
  );
}
