/**
 * Hall Ticket Verification Page
 * Public page that displays hall ticket details when QR is scanned
 * No authentication required - opens directly from Google Lens
 */
import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  FaCheckCircle,
  FaTimesCircle,
  FaUser,
  FaIdCard,
  FaEnvelope,
  FaGraduationCap,
  FaCalendarAlt,
  FaClock,
  FaMapMarkerAlt,
  FaBuilding,
  FaChair,
  FaShieldAlt,
  FaExclamationTriangle,
  FaSpinner,
  FaQrcode,
  FaHome,
  FaCreditCard,
  FaDownload,
  FaPrint
} from 'react-icons/fa';
import axios from 'axios';

const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:5000';

export default function HallTicketVerifyPage() {
  const { ticketId } = useParams();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [verificationData, setVerificationData] = useState(null);

  useEffect(() => {
    const verifyTicket = async () => {
      if (!ticketId) {
        setError('No ticket ID provided');
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        const response = await axios.get(`${API_BASE}/api/hallticket-v2/verify/${ticketId}`);
        setVerificationData(response.data);
        setError(null);
      } catch (err) {
        console.error('Verification error:', err);
        if (err.response?.data) {
          setVerificationData(err.response.data);
        } else {
          setError('Failed to verify hall ticket. Please try again.');
        }
      } finally {
        setLoading(false);
      }
    };

    verifyTicket();
  }, [ticketId]);

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-center">
          <FaSpinner className="w-16 h-16 text-purple-400 animate-spin mx-auto mb-4" />
          <p className="text-white text-xl">Verifying Hall Ticket...</p>
          <p className="text-purple-300 text-sm mt-2">Ticket ID: {ticketId}</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error && !verificationData) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-red-900 to-slate-900 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-8 text-center">
          <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <FaTimesCircle className="w-10 h-10 text-red-500" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Verification Failed</h1>
          <p className="text-gray-600 mb-6">{error}</p>
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
          >
            <FaHome /> Go to Homepage
          </Link>
        </div>
      </div>
    );
  }

  const isValid = verificationData?.verification?.isValid;
  const ticket = verificationData?.hallTicket;
  const verification = verificationData?.verification;

  // Invalid ticket state
  if (!isValid) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-red-900 to-slate-900 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden">
          {/* Header */}
          <div className="bg-gradient-to-r from-red-600 to-red-700 px-6 py-8 text-center">
            <div className="w-20 h-20 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <FaTimesCircle className="w-10 h-10 text-white" />
            </div>
            <h1 className="text-2xl font-bold text-white">Invalid Hall Ticket</h1>
            <p className="text-red-100 mt-2">{verification?.reason || 'This ticket could not be verified'}</p>
          </div>

          {/* Details */}
          <div className="p-6 space-y-4">
            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <div className="flex items-center gap-2 text-red-700 font-semibold mb-2">
                <FaExclamationTriangle />
                <span>Verification Status</span>
              </div>
              <p className="text-red-600 text-sm">{verification?.reason}</p>
            </div>

            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-gray-500">Ticket ID</p>
                <p className="font-mono text-gray-800">{ticketId}</p>
              </div>
              <div>
                <p className="text-gray-500">Status</p>
                <p className="text-red-600 font-semibold">{verification?.status || 'Invalid'}</p>
              </div>
              {verification?.paymentStatus && (
                <div>
                  <p className="text-gray-500">Payment</p>
                  <p className={`font-semibold ${verification.paymentStatus === 'paid' ? 'text-green-600' : 'text-yellow-600'}`}>
                    {verification.paymentStatus.toUpperCase()}
                  </p>
                </div>
              )}
            </div>

            <Link
              to="/"
              className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-gray-800 text-white rounded-lg hover:bg-gray-900 transition-colors"
            >
              <FaHome /> Go to Homepage
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Valid ticket - Show full details
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 py-8 px-4">
      <div className="max-w-2xl mx-auto">
        {/* Success Header */}
        <div className="bg-white rounded-2xl shadow-2xl overflow-hidden">
          {/* Verified Badge */}
          <div className="bg-gradient-to-r from-emerald-500 to-teal-600 px-6 py-6 text-center">
            <div className="flex items-center justify-center gap-3 mb-3">
              <div className="w-14 h-14 bg-white/20 rounded-full flex items-center justify-center">
                <FaCheckCircle className="w-8 h-8 text-white" />
              </div>
            </div>
            <h1 className="text-2xl font-bold text-white">✓ Hall Ticket Verified</h1>
            <p className="text-emerald-100 mt-1">This is an authentic examination hall ticket</p>
          </div>

          {/* Main Content */}
          <div className="p-6 space-y-6">
            {/* College/Institution Header */}
            <div className="text-center border-b border-gray-200 pb-4">
              <h2 className="text-xl font-bold text-purple-900">🎓 ACADEX</h2>
              <p className="text-gray-600 text-sm">Academic & Examination Administration System</p>
              <p className="text-xs text-gray-400 mt-1 font-mono">Ticket: {ticket?.ticketId}</p>
            </div>

            {/* Student Details */}
            <div className="bg-gradient-to-r from-purple-50 to-indigo-50 rounded-xl p-5 border border-purple-100">
              <h3 className="text-sm font-bold text-purple-700 uppercase tracking-wider mb-4 flex items-center gap-2">
                <FaUser className="text-purple-500" />
                Student Information
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <InfoItem 
                  icon={<FaUser className="text-purple-500" />}
                  label="Full Name"
                  value={ticket?.studentDetails?.name}
                  highlight
                />
                <InfoItem 
                  icon={<FaIdCard className="text-purple-500" />}
                  label="Roll Number"
                  value={ticket?.studentDetails?.rollNumber}
                  highlight
                />
                <InfoItem 
                  icon={<FaEnvelope className="text-purple-500" />}
                  label="Email"
                  value={ticket?.studentDetails?.email}
                />
                <InfoItem 
                  icon={<FaGraduationCap className="text-purple-500" />}
                  label="Department"
                  value={ticket?.studentDetails?.department}
                />
                <InfoItem 
                  label="Year"
                  value={ticket?.studentDetails?.year}
                />
                <InfoItem 
                  label="Semester"
                  value={ticket?.studentDetails?.semester}
                />
              </div>
            </div>

            {/* Exam Details */}
            <div className="bg-gradient-to-r from-blue-50 to-cyan-50 rounded-xl p-5 border border-blue-100">
              <h3 className="text-sm font-bold text-blue-700 uppercase tracking-wider mb-4 flex items-center gap-2">
                <FaCalendarAlt className="text-blue-500" />
                Examination Details
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <InfoItem 
                  icon={<FaGraduationCap className="text-blue-500" />}
                  label="Exam Name"
                  value={ticket?.examDetails?.examName}
                  highlight
                  fullWidth
                />
                <InfoItem 
                  label="Subject"
                  value={ticket?.examDetails?.subject}
                />
                <InfoItem 
                  label="Course Code"
                  value={ticket?.examDetails?.courseCode}
                />
                <InfoItem 
                  icon={<FaCalendarAlt className="text-blue-500" />}
                  label="Date"
                  value={ticket?.examDetails?.formattedDate}
                  highlight
                />
                <InfoItem 
                  icon={<FaClock className="text-blue-500" />}
                  label="Time"
                  value={ticket?.examDetails?.examTime}
                  highlight
                />
                {ticket?.examDetails?.duration && (
                  <InfoItem 
                    label="Duration"
                    value={`${ticket.examDetails.duration} minutes`}
                  />
                )}
                {ticket?.examDetails?.totalMarks && (
                  <InfoItem 
                    label="Total Marks"
                    value={ticket.examDetails.totalMarks}
                  />
                )}
              </div>
            </div>

            {/* Venue Details */}
            <div className="bg-gradient-to-r from-amber-50 to-orange-50 rounded-xl p-5 border border-amber-100">
              <h3 className="text-sm font-bold text-amber-700 uppercase tracking-wider mb-4 flex items-center gap-2">
                <FaMapMarkerAlt className="text-amber-500" />
                Venue & Seating
              </h3>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                <InfoItem 
                  icon={<FaBuilding className="text-amber-500" />}
                  label="Exam Center"
                  value={ticket?.venueDetails?.examCenter}
                  fullWidth
                />
                <InfoItem 
                  label="Building"
                  value={ticket?.venueDetails?.building}
                />
                <InfoItem 
                  label="Hall Number"
                  value={ticket?.venueDetails?.hallNumber}
                  highlight
                />
                <InfoItem 
                  label="Room"
                  value={ticket?.venueDetails?.roomNumber}
                />
                <InfoItem 
                  icon={<FaChair className="text-amber-500" />}
                  label="Seat Number"
                  value={ticket?.venueDetails?.seatNumber}
                  highlight
                />
                <InfoItem 
                  label="Floor"
                  value={ticket?.venueDetails?.floor}
                />
              </div>
            </div>

            {/* Verification Info */}
            <div className="bg-gradient-to-r from-emerald-50 to-green-50 rounded-xl p-5 border border-emerald-100">
              <h3 className="text-sm font-bold text-emerald-700 uppercase tracking-wider mb-4 flex items-center gap-2">
                <FaShieldAlt className="text-emerald-500" />
                Verification Details
              </h3>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                <InfoItem 
                  icon={<FaCheckCircle className="text-emerald-500" />}
                  label="Status"
                  value={
                    <span className="inline-flex items-center gap-1 text-emerald-600 font-bold">
                      <FaCheckCircle className="text-emerald-500" /> VALID
                    </span>
                  }
                />
                <InfoItem 
                  icon={<FaCreditCard className="text-emerald-500" />}
                  label="Payment"
                  value={
                    <span className={`font-semibold ${
                      verification?.paymentStatus === 'paid' || verification?.paymentStatus === 'waived'
                        ? 'text-emerald-600' 
                        : 'text-yellow-600'
                    }`}>
                      {verification?.paymentStatus?.toUpperCase() || 'N/A'}
                    </span>
                  }
                />
                <InfoItem 
                  label="Exam Status"
                  value={
                    <span className={`font-semibold capitalize ${
                      ticket?.examStatus === 'today' 
                        ? 'text-red-600' 
                        : ticket?.examStatus === 'upcoming' 
                          ? 'text-blue-600' 
                          : 'text-gray-600'
                    }`}>
                      {ticket?.examStatus || 'Scheduled'}
                    </span>
                  }
                />
                <InfoItem 
                  label="Verified At"
                  value={new Date(verification?.verifiedAt).toLocaleString('en-IN')}
                />
                <InfoItem 
                  label="Verification Count"
                  value={verification?.verificationCount}
                />
                <InfoItem 
                  label="Generated On"
                  value={new Date(ticket?.generatedAt).toLocaleDateString('en-IN')}
                />
              </div>
            </div>

            {/* QR Code Reference */}
            <div className="text-center py-4 border-t border-gray-200">
              <div className="inline-flex items-center gap-2 text-gray-500 text-sm">
                <FaQrcode />
                <span>QR Verification System - ACADEX</span>
              </div>
              <p className="text-xs text-gray-400 mt-2">
                This verification was performed via secure QR code scan
              </p>
            </div>

            {/* Actions */}
            <div className="flex gap-3 justify-center pt-2">
              <button
                onClick={() => window.print()}
                className="flex items-center gap-2 px-5 py-2.5 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
              >
                <FaPrint /> Print
              </button>
              <Link
                to="/"
                className="flex items-center gap-2 px-5 py-2.5 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors"
              >
                <FaHome /> Home
              </Link>
            </div>
          </div>

          {/* Footer */}
          <div className="bg-gray-50 px-6 py-4 text-center text-xs text-gray-500 border-t">
            <p>This is an electronically generated hall ticket verification.</p>
            <p className="mt-1">© {new Date().getFullYear()} ACADEX - Academic Examination System</p>
          </div>
        </div>
      </div>
    </div>
  );
}

// Info Item Component
function InfoItem({ icon, label, value, highlight, fullWidth }) {
  return (
    <div className={`${fullWidth ? 'col-span-full' : ''}`}>
      <div className="flex items-center gap-1 text-gray-500 text-xs mb-1">
        {icon}
        <span>{label}</span>
      </div>
      <p className={`${highlight ? 'text-lg font-bold text-gray-900' : 'text-gray-800 font-medium'}`}>
        {value || '-'}
      </p>
    </div>
  );
}
