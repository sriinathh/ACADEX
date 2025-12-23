import React, { useState, useEffect } from 'react';
import { useToast } from '../context/ToastContext';
import { hallTicketAPI } from '../api/client';
import { useAuth } from '../context/AuthContext';

const HallTicketCard = () => {
  const { user } = useAuth();
  const [ticket, setTicket] = useState(null);
  const [loading, setLoading] = useState(false);
  const toast = useToast();

  useEffect(() => {
    fetchHallTicket();
  }, []);

  const fetchHallTicket = async () => {
    try {
      setLoading(true);
      const { data } = await hallTicketAPI.get(user?._id || user?.id);
      setTicket(data);
    } catch (error) {
      console.error('Failed to fetch hall ticket:', error);
      // Mock data fallback
      setTicket({
        examName: 'Final Semester Examination',
        date: '2025-12-15',
        time: '10:00 AM',
        venue: 'Block A, Room 101',
        qrData: 'STUDENT-HALL-TICKET-QR',
        pdfUrl: '#',
        status: 'Generated',
      });
    } finally {
      setLoading(false);
    }
  };

  const downloadPDF = () => {
    if (ticket?.pdfUrl) {
      window.open(ticket.pdfUrl, '_blank');
    } else {
      toast.info('PDF download will be available once hall ticket is released');
    }
  };

  if (loading) {
    return (
      <div className="bg-white p-6 rounded-xl shadow-sm border animate-pulse">
        <div className="h-6 bg-gray-200 rounded w-1/3 mb-4"></div>
        <div className="h-20 bg-gray-200 rounded"></div>
      </div>
    );
  }

  if (!ticket) return null;

  return (
    <div className="bg-gradient-to-br from-emerald-50 to-white p-6 rounded-xl shadow-sm border border-emerald-100">
      <div className="flex justify-between items-start mb-4">
        <h3 className="text-lg font-bold text-gray-900">Hall Ticket Center</h3>
        <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
          ticket.status === 'Generated' 
            ? 'bg-emerald-100 text-emerald-700' 
            : 'bg-gray-100 text-gray-600'
        }`}>
          {ticket.status}
        </span>
      </div>

      <div className="bg-white p-4 rounded-lg border border-emerald-200 mb-4">
        <div className="grid grid-cols-2 gap-4 mb-4">
          <div>
            <p className="text-xs text-gray-500 mb-1">Exam Name</p>
            <p className="font-semibold text-gray-900">{ticket.examName}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500 mb-1">Date & Time</p>
            <p className="font-semibold text-gray-900">{ticket.date} | {ticket.time}</p>
          </div>
        </div>
        <div>
          <p className="text-xs text-gray-500 mb-1">Venue</p>
          <p className="font-semibold text-gray-900">{ticket.venue}</p>
        </div>
      </div>

      <div className="flex items-center gap-4">
        <div className="flex-shrink-0 w-20 h-20 bg-gray-100 rounded-lg flex items-center justify-center">
          <svg className="w-16 h-16" viewBox="0 0 100 100">
            <rect width="100" height="100" fill="white"/>
            <text x="50" y="50" textAnchor="middle" dy=".3em" fontSize="8" fill="black">QR</text>
          </svg>
        </div>
        <button
          onClick={downloadPDF}
          className="flex-1 bg-emerald-600 text-white px-4 py-2.5 rounded-lg font-medium hover:bg-emerald-700 transition"
        >
          Download Hall Ticket PDF
        </button>
      </div>
    </div>
  );
};

export default HallTicketCard;
