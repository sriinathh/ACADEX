import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';

const API_BASE = 'http://localhost:5000/api';

export default function VerifyTicketPage() {
  const { ticketId } = useParams();
  const [loading, setLoading] = useState(true);
  const [ticket, setTicket] = useState(null);
  const [error, setError] = useState('');
  const [valid, setValid] = useState(false);

  useEffect(() => {
    const verifyTicket = async () => {
      if (!ticketId) {
        setError('No ticket ID provided');
        setLoading(false);
        return;
      }

      try {
        // Public endpoint - no auth required
        const res = await axios.get(`${API_BASE}/hallticket/verify/${ticketId}`);
        
        if (res.data.success && res.data.valid) {
          setTicket(res.data.ticket);
          setValid(true);
        } else {
          setError(res.data.message || 'Invalid ticket');
          setValid(false);
        }
      } catch (err) {
        console.error('Verification error:', err);
        setError(err.response?.data?.message || 'Invalid Ticket - Not found in system');
        setValid(false);
      } finally {
        setLoading(false);
      }
    };

    verifyTicket();
  }, [ticketId]);

  const formatDate = (dateStr) => {
    if (!dateStr) return 'N/A';
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { 
      weekday: 'long', 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    });
  };

  // Loading State
  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin w-12 h-12 border-4 border-black border-t-transparent rounded-full mx-auto mb-4"></div>
          <p className="text-gray-600">Verifying ticket...</p>
        </div>
      </div>
    );
  }

  // Invalid Ticket State
  if (!valid || error) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center p-4">
        <div className="max-w-md w-full text-center">
          {/* Invalid Icon */}
          <div className="w-24 h-24 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <svg className="w-12 h-12 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </div>
          
          <h1 className="text-3xl font-bold text-black mb-2">Invalid Ticket</h1>
          <p className="text-gray-600 mb-6">{error || 'This hall ticket could not be verified'}</p>
          
          <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
            <p className="text-sm text-gray-500">
              Ticket ID: <span className="font-mono">{ticketId || 'Not provided'}</span>
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Valid Ticket State
  return (
    <div className="min-h-screen bg-white flex items-center justify-center p-4">
      <div className="max-w-lg w-full">
        {/* Valid Icon */}
        <div className="text-center mb-6">
          <div className="w-24 h-24 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-12 h-12 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          
          <div className="inline-block px-6 py-2 bg-green-500 text-white text-xl font-bold rounded-full">
            ✓ VALID
          </div>
        </div>

        {/* Ticket Details */}
        <div className="bg-white border-2 border-black rounded-lg overflow-hidden">
          {/* Header */}
          <div className="bg-black text-white px-6 py-4 text-center">
            <h1 className="text-xl font-bold">HALL TICKET VERIFIED</h1>
          </div>

          {/* Content */}
          <div className="p-6 space-y-4">
            {/* Student Name */}
            <div className="border-b border-gray-200 pb-4">
              <label className="text-xs text-gray-500 uppercase tracking-wide">Student Name</label>
              <p className="text-2xl font-bold text-black">{ticket.studentName}</p>
            </div>

            {/* Student ID */}
            <div className="border-b border-gray-200 pb-4">
              <label className="text-xs text-gray-500 uppercase tracking-wide">Student ID / Roll No</label>
              <p className="text-xl font-semibold text-black">{ticket.studentId}</p>
            </div>

            {/* Class */}
            <div className="border-b border-gray-200 pb-4">
              <label className="text-xs text-gray-500 uppercase tracking-wide">Class / Department</label>
              <p className="text-lg font-medium text-black">{ticket.class || 'N/A'}</p>
            </div>

            {/* Exam Name */}
            <div className="border-b border-gray-200 pb-4">
              <label className="text-xs text-gray-500 uppercase tracking-wide">Exam Name</label>
              <p className="text-xl font-semibold text-black">{ticket.examName}</p>
            </div>

            {/* Exam Details */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs text-gray-500 uppercase tracking-wide">Exam Date</label>
                <p className="text-sm font-medium text-black">{formatDate(ticket.examDate)}</p>
              </div>
              <div>
                <label className="text-xs text-gray-500 uppercase tracking-wide">Time</label>
                <p className="text-sm font-medium text-black">
                  {ticket.startTime || 'TBA'} - {ticket.endTime || 'TBA'}
                </p>
              </div>
            </div>

            {/* Room & Seat */}
            {(ticket.roomNumber || ticket.seatNumber) && (
              <div className="grid grid-cols-2 gap-4 pt-2">
                <div>
                  <label className="text-xs text-gray-500 uppercase tracking-wide">Room</label>
                  <p className="text-sm font-medium text-black">{ticket.roomNumber || 'TBA'}</p>
                </div>
                <div>
                  <label className="text-xs text-gray-500 uppercase tracking-wide">Seat</label>
                  <p className="text-sm font-medium text-black">{ticket.seatNumber || 'TBA'}</p>
                </div>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="bg-green-50 px-6 py-4 border-t border-green-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-gray-500">Ticket ID</p>
                <p className="font-mono text-sm text-black">{ticket.ticketId}</p>
              </div>
              <div className="text-right">
                <p className="text-xs text-gray-500">Verified At</p>
                <p className="text-sm text-black">
                  {ticket.verifiedAt ? new Date(ticket.verifiedAt).toLocaleString() : new Date().toLocaleString()}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Status Badge */}
        <div className="text-center mt-6">
          <p className="text-sm text-gray-500">This ticket has been verified successfully</p>
        </div>
      </div>
    </div>
  );
}
