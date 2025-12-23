import React, { useEffect, useState } from 'react';
import client from '../../api/client';
import SafeImg from '../SafeImg';

function formatDate(dt) {
  try { return new Date(dt).toLocaleString(); } catch (e) { return dt; }
}

export default function HallTicketCard() {
  const [ticket, setTicket] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    client.get('/api/student/halltickets/latest')
      .then((r) => { if (mounted) setTicket(r.data); })
      .catch(() => {
        if (mounted) setTicket({
          examName: 'Mid Sem - Data Structures',
          date: '2025-03-21T09:00:00.000Z',
          venue: 'Block A - Room 203',
          status: 'generated',
          qrData: null,
          pdfUrl: null,
        });
      })
      .finally(() => { if (mounted) setLoading(false); });
    return () => { mounted = false; };
  }, []);

  if (loading) return <div className="bg-slate-900 rounded-xl p-4 h-40" />;

  return (
    <div id="hallticket" className="bg-white dark:bg-slate-900 rounded-xl p-4 shadow-sm text-slate-900 dark:text-slate-100">
      <div className="flex items-start justify-between">
        <div>
          <h3 className="text-lg font-semibold">{ticket.examName}</h3>
          <p className="text-sm text-slate-300">{formatDate(ticket.date)}</p>
          <p className="text-sm mt-2">Venue: <span className="font-medium">{ticket.venue}</span></p>
        </div>
        <div className="text-right">
          <span className={`px-2 py-1 rounded-full text-xs ${ticket.status === 'generated' ? 'bg-green-600 text-white' : 'bg-slate-700 text-slate-200'}`}>
            {ticket.status === 'generated' ? 'Generated' : 'Not Released Yet'}
          </span>
        </div>
      </div>

        <div className="mt-4 flex items-center gap-4">
        <div className="w-24 h-24 bg-slate-100 dark:bg-slate-800 rounded flex items-center justify-center">
          {ticket.qrData ? <SafeImg src={ticket.qrData} alt="qr" className="w-20 h-20" placeholder={<div className="w-20 h-20 bg-gray-100 rounded flex items-center justify-center text-xs">QR</div>} /> : <div className="text-slate-500 dark:text-slate-400 text-sm">QR Preview</div>}
        </div>
        <div className="flex-1">
          <p className="text-sm text-slate-300">Download your official hall ticket as PDF to present at entry.</p>
          <div className="mt-3">
            <a
              href={ticket.pdfUrl || '#'}
              target="_blank"
              rel="noreferrer"
              className="inline-block px-4 py-2 rounded bg-green-600 text-black font-medium hover:brightness-90"
              onClick={(e) => { if (!ticket.pdfUrl) e.preventDefault(); }}
            >
              Download Hall Ticket
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
