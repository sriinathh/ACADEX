import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';

const API_BASE = 'http://localhost:5000/api';

export default function SimpleHallTicket() {
  const { user } = useAuth();
  const [tickets, setTickets] = useState([]);
  const [exams, setExams] = useState([]);
  const [selectedExam, setSelectedExam] = useState('');
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');

  // Fetch existing hall tickets for logged-in student
  const fetchMyTickets = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await axios.get(`${API_BASE}/hallticket/my-tickets`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setTickets(res.data.tickets || []);
    } catch (err) {
      console.error('Error fetching tickets:', err);
    }
  };

  // Fetch available exams
  const fetchExams = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await axios.get(`${API_BASE}/exam`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const examList = res.data.exams || res.data || [];
      setExams(Array.isArray(examList) ? examList : []);
    } catch (err) {
      console.error('Error fetching exams:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMyTickets();
    fetchExams();
  }, []);

  // Generate hall ticket for selected exam
  const handleGenerateTicket = async () => {
    if (!selectedExam) {
      setError('Please select an exam');
      return;
    }

    setGenerating(true);
    setError('');

    try {
      const token = localStorage.getItem('token');
      const res = await axios.post(
        `${API_BASE}/hallticket/generate-my-ticket`,
        { examId: selectedExam },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (res.data.success) {
        await fetchMyTickets();
        setSelectedExam('');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to generate hall ticket');
    } finally {
      setGenerating(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-gray-600">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white p-8">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-black">Hall Ticket</h1>
          <p className="text-gray-600 mt-2">Generate and view your exam hall tickets</p>
        </div>

        {/* Generate New Ticket */}
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-6 mb-8">
          <h2 className="text-xl font-semibold text-black mb-4">Generate Hall Ticket</h2>
          
          <div className="flex flex-col sm:flex-row gap-4">
            <select
              value={selectedExam}
              onChange={(e) => setSelectedExam(e.target.value)}
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Select Exam</option>
              {exams.map((exam) => (
                <option key={exam._id} value={exam._id}>
                  {exam.title} - {exam.examDate || exam.date || 'Date TBA'}
                </option>
              ))}
            </select>
            
            <button
              onClick={handleGenerateTicket}
              disabled={generating || !selectedExam}
              className="px-6 py-2 bg-black text-white rounded-lg hover:bg-gray-800 disabled:bg-gray-400 disabled:cursor-not-allowed"
            >
              {generating ? 'Generating...' : 'Generate Ticket'}
            </button>
          </div>
          
          {error && (
            <p className="text-red-600 mt-2">{error}</p>
          )}
        </div>

        {/* Hall Tickets List */}
        {tickets.length === 0 ? (
          <div className="text-center py-12 bg-gray-50 rounded-lg border border-gray-200">
            <p className="text-gray-500">No hall tickets generated yet</p>
            <p className="text-gray-400 text-sm mt-1">Select an exam above to generate your hall ticket</p>
          </div>
        ) : (
          <div className="space-y-6">
            {tickets.map((ticket) => (
              <HallTicketCard key={ticket._id} ticket={ticket} user={user} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// Hall Ticket Card Component
function HallTicketCard({ ticket, user }) {
  const formatDate = (dateStr) => {
    if (!dateStr) return 'TBA';
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { 
      weekday: 'long', 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    });
  };

  return (
    <div className="bg-white border-2 border-black rounded-lg overflow-hidden">
      {/* Header */}
      <div className="bg-black text-white px-6 py-3 text-center">
        <h3 className="text-lg font-bold">EXAMINATION HALL TICKET</h3>
      </div>

      {/* Content */}
      <div className="p-6">
        <div className="flex flex-col md:flex-row gap-6">
          {/* Left Side - Student Details */}
          <div className="flex-1 space-y-4">
            <div>
              <label className="text-xs text-gray-500 uppercase tracking-wide">Student Name</label>
              <p className="text-lg font-semibold text-black">{user?.name || 'N/A'}</p>
            </div>
            
            <div>
              <label className="text-xs text-gray-500 uppercase tracking-wide">Student ID / Roll No</label>
              <p className="text-lg font-semibold text-black">{user?.rollNo || user?.studentId || ticket.studentId || 'N/A'}</p>
            </div>
            
            <div>
              <label className="text-xs text-gray-500 uppercase tracking-wide">Class / Department</label>
              <p className="text-lg font-semibold text-black">{user?.department || user?.branch || 'N/A'}</p>
            </div>
            
            <div>
              <label className="text-xs text-gray-500 uppercase tracking-wide">Exam Name</label>
              <p className="text-lg font-semibold text-black">{ticket.examName}</p>
            </div>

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

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs text-gray-500 uppercase tracking-wide">Room</label>
                <p className="text-sm font-medium text-black">{ticket.roomNumber || 'TBA'}</p>
              </div>
              <div>
                <label className="text-xs text-gray-500 uppercase tracking-wide">Seat</label>
                <p className="text-sm font-medium text-black">{ticket.seatNumber || 'TBA'}</p>
              </div>
            </div>
          </div>

          {/* Right Side - QR Code */}
          <div className="flex flex-col items-center justify-center">
            {ticket.qrCodeUrl ? (
              <div className="bg-white p-4 border-2 border-gray-200 rounded-lg">
                <img 
                  src={ticket.qrCodeUrl} 
                  alt="QR Code" 
                  className="w-48 h-48"
                />
              </div>
            ) : (
              <div className="w-48 h-48 bg-gray-100 border-2 border-gray-200 rounded-lg flex items-center justify-center">
                <span className="text-gray-400">QR Code</span>
              </div>
            )}
            <p className="text-xs text-gray-500 mt-2 text-center">
              Scan with Google Scanner<br />to verify this ticket
            </p>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="bg-gray-50 px-6 py-3 border-t border-gray-200">
        <div className="flex items-center justify-between text-sm">
          <span className="text-gray-500">
            Ticket ID: <span className="font-mono">{ticket.ticketId}</span>
          </span>
          <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
            ticket.status === 'verified' ? 'bg-green-100 text-green-700' :
            ticket.status === 'downloaded' ? 'bg-blue-100 text-blue-700' :
            'bg-gray-100 text-gray-700'
          }`}>
            {ticket.status?.toUpperCase() || 'GENERATED'}
          </span>
        </div>
      </div>
    </div>
  );
}
