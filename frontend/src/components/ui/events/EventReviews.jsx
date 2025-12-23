import React, { useState, useEffect } from 'react';
import useEvent from '../../../hooks/useEvent';

export default function EventReviews({ eventId, reviews: reviewsProp = [] }) {
  const { event } = useEvent(eventId);
  const [reviews, setReviews] = useState(reviewsProp || []);

  useEffect(() => {
    if (event?.reviews && Array.isArray(event.reviews)) setReviews(event.reviews);
    else setReviews(reviewsProp || []);
  }, [event, reviewsProp]);

  const avg = reviews.length ? (reviews.reduce((s, r) => s + (r.rating || 0), 0) / reviews.length).toFixed(1) : '—';

  return (
    <div className="p-3 bg-white/60 backdrop-blur rounded-lg border">
      <div className="text-sm font-semibold">Reviews • {avg} ★</div>
      <div className="mt-2 text-xs text-slate-500">
        {reviews.length === 0 ? 'No reviews yet' : (
          <div className="space-y-2">
            {reviews.map((r, i) => (
              <div key={r._id || i} className="text-sm">
                <div className="font-medium">{r.authorName || r.author || 'Anonymous'}</div>
                <div className="text-xs text-slate-500">{r.rating || '—'} ★ • {r.comment || ''}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
