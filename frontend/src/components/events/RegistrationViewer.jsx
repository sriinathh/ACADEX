import React, { useEffect, useState } from 'react';
import client from '../../api/client';
import { useToast } from '../../context/ToastContext';

export default function RegistrationViewer({ eventId, open, onClose }) {
  const [loading, setLoading] = useState(false);
  const [registrations, setRegistrations] = useState([]);
  const toast = useToast();

  useEffect(() => {
    if (!open || !eventId) return;
    const fetchRegs = async () => {
      setLoading(true);
      try {
        const res = await client.get(`/api/events/${eventId}/registrations`);
        // Normalize response shapes: some endpoints return { registrations: [...] }, others return array directly
        let regs = [];
        const d = res.data;
        if (Array.isArray(d)) regs = d;
        else if (Array.isArray(d?.registrations)) regs = d.registrations;
        else if (Array.isArray(d?.data?.registrations)) regs = d.data.registrations;
        else if (Array.isArray(d?.registrationsList)) regs = d.registrationsList;
        else regs = [];

        setRegistrations(regs);
      } catch (err) { console.error(err); toast.error('Failed to load registrations'); }
      setLoading(false);
    };
    fetchRegs();
  }, [open, eventId]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/30" onClick={onClose} />
      <div className="relative bg-white border border-gray-200 rounded-2xl shadow-lg w-11/12 max-w-3xl p-6">
        <div className="flex items-start justify-between">
          <h3 className="text-lg font-semibold text-gray-800">Registrations</h3>
          <button onClick={onClose} className="text-gray-500">Close</button>
        </div>
        <div className="mt-4 max-h-96 overflow-auto space-y-3">
          {loading ? (
            <div className="space-y-2">
              {[1,2,3].map(i => <div key={i} className="h-12 bg-gray-100 animate-pulse rounded" />)}
            </div>
          ) : (
            <div className="space-y-3">
              {registrations.length === 0 && <p className="text-sm text-gray-500">No registrations yet.</p>}
              {registrations.map(reg => (
                <div key={reg._id || reg.email} className="p-3 border border-gray-100 rounded-lg">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-sm font-medium text-gray-800">{reg.name || reg.email}</div>
                      <div className="text-xs text-gray-500">{reg.email}</div>
                    </div>
                    <div className="text-sm text-gray-500">{reg.registeredAt ? new Date(reg.registeredAt).toLocaleString() : ''}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
