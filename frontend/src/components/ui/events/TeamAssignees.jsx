import React from 'react';
import SafeImg from '../../SafeImg';
import useEvent from '../../../hooks/useEvent';

export default function TeamAssignees({ event = {}, assignees = [], eventId }) {
  const { event: ev } = useEvent(eventId, { initialEvent: event });
  const list = assignees.length ? assignees : (ev?.team || event.team || []);
  return (
    <div className="flex items-center gap-2">
      {list.map((a, i) => (
        <button key={a.id || a._id || i} title={a.name || a.email || 'Member'} onClick={() => { if (a.profile) window.open(a.profile, '_blank'); }} className="w-8 h-8 rounded-full overflow-hidden border bg-white/80">
          {a.avatar ? <SafeImg src={a.avatar} alt={a.name} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-xs">{(a.name||'').slice(0,1).toUpperCase()}</div>}
        </button>
      ))}
    </div>
  );
}
