import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import client from '../api/client';

const QRVerification = () => {
  const [searchParams] = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    const qrData = searchParams.get('data') || searchParams.get('qr');
    
    if (!qrData) {
      setError('No QR data provided');
      setLoading(false);
      return;
    }

    // Verify QR code
    client.post('/api/hallticket/verify-qr', { qrData })
      .then(response => {
        if (response.data.success) {
          setData(response.data);
        } else {
          setError(response.data.message || 'Verification failed');
        }
      })
      .catch(err => {
        setError(err.response?.data?.message || 'Failed to verify QR code');
      })
      .finally(() => {
        setLoading(false);
      });
  }, [searchParams]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-xl shadow-lg p-8 max-w-md w-full border border-slate-200">
          <div className="flex flex-col items-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-teal-600 mb-4"></div>
            <p className="text-slate-600 text-base font-medium">Verifying Hall Ticket...</p>
            <p className="text-slate-400 text-sm mt-1">Please wait</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-xl shadow-lg p-8 max-w-md w-full border border-red-200">
          <div className="text-center">
            <div className="mx-auto w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mb-4 border border-red-200">
              <svg className="w-8 h-8 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </div>
            <h2 className="text-xl font-bold text-slate-900 mb-2">Verification Failed</h2>
            <p className="text-red-600 text-sm">{error}</p>
            <div className="mt-6 p-3 bg-red-50 rounded-lg border border-red-100">
              <p className="text-xs text-red-700">This QR code may be invalid, expired, or tampered with. Please contact the examination office.</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const { student, exam, hallTicket } = data;

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-lg overflow-hidden max-w-lg w-full border border-slate-200">
        {/* Header - Verified Badge */}
        <div className="bg-teal-600 p-4 text-white">
          <div className="flex items-center justify-center gap-2">
            <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
            </svg>
            <h1 className="text-xl font-bold">Hall Ticket Verified</h1>
          </div>
          <p className="text-center text-teal-100 text-xs mt-1">Authentic & Valid</p>
        </div>

        {/* Institution Header */}
        <div className="p-4 border-b border-slate-200 bg-slate-50">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900">ACADEX</h2>
              <p className="text-xs text-slate-500">Academic Examination System</p>
            </div>
            <div className="text-right">
              <p className="text-xs text-slate-500">Scanned On</p>
              <p className="text-sm font-medium text-slate-700">{new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</p>
              <p className="text-xs text-slate-500">{new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</p>
            </div>
          </div>
        </div>

        {/* Student Information */}
        <div className="p-4 space-y-4">
          {/* Student Photo & Name */}
          <div className="flex items-center gap-4 p-3 bg-slate-50 rounded-lg border border-slate-100">
            <div className="w-16 h-16 bg-teal-100 rounded-lg flex items-center justify-center flex-shrink-0 border border-teal-200">
              {student.profilePic ? (
                <img src={student.profilePic} alt="" className="w-full h-full object-cover rounded-lg" />
              ) : (
                <span className="text-2xl font-bold text-teal-600">{student.name?.charAt(0)}</span>
              )}
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="text-lg font-bold text-slate-900 truncate">{student.name}</h3>
              <p className="text-sm text-slate-600 font-medium">{student.rollNo}</p>
              <div className="flex items-center gap-2 mt-1">
                <span className="px-2 py-0.5 bg-teal-100 text-teal-700 text-xs font-medium rounded">{student.department || 'N/A'}</span>
                <span className="text-xs text-slate-500">Sem {student.semester || '-'}</span>
              </div>
            </div>
          </div>

          {/* Exam Details */}
          <div className="border border-slate-200 rounded-lg overflow-hidden">
            <div className="bg-slate-100 px-3 py-2 border-b border-slate-200">
              <h4 className="text-xs font-semibold text-slate-600 uppercase tracking-wide">Examination Details</h4>
            </div>
            <div className="p-3 space-y-2">
              <div className="flex justify-between items-start">
                <span className="text-xs text-slate-500">Exam</span>
                <span className="text-sm font-semibold text-slate-900 text-right max-w-[60%]">{exam.title || hallTicket?.examTitle}</span>
              </div>
              {(exam.courseCode || exam.subject) && (
                <div className="flex justify-between items-center">
                  <span className="text-xs text-slate-500">Subject</span>
                  <span className="text-sm text-slate-700">{exam.courseCode} {exam.subject && `- ${exam.subject}`}</span>
                </div>
              )}
              <div className="flex justify-between items-center">
                <span className="text-xs text-slate-500">Date</span>
                <span className="text-sm font-medium text-slate-800">
                  {new Date(exam.examDate || exam.date || hallTicket?.examDate).toLocaleDateString('en-IN', { 
                    weekday: 'short', 
                    day: 'numeric',
                    month: 'short', 
                    year: 'numeric' 
                  })}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-xs text-slate-500">Time</span>
                <span className="text-sm font-medium text-slate-800">{exam.startTime || hallTicket?.startTime} - {exam.endTime || hallTicket?.endTime}</span>
              </div>
              {(exam.duration || hallTicket?.examDetails?.duration) && (
                <div className="flex justify-between items-center">
                  <span className="text-xs text-slate-500">Duration</span>
                  <span className="text-sm text-slate-700">{exam.duration || hallTicket?.examDetails?.duration} mins</span>
                </div>
              )}
            </div>
          </div>

          {/* Seating Allocation - Highlighted */}
          <div className="border-2 border-teal-200 rounded-lg overflow-hidden bg-teal-50">
            <div className="bg-teal-600 px-3 py-2">
              <h4 className="text-xs font-semibold text-white uppercase tracking-wide flex items-center gap-1">
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
                </svg>
                Seating Allocation
              </h4>
            </div>
            <div className="p-4">
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="bg-white rounded-lg p-3 border border-teal-200">
                  <p className="text-xs text-slate-500 mb-1">Hall/Room</p>
                  <p className="text-lg font-bold text-teal-700">{hallTicket.hallId || hallTicket.roomNumber}</p>
                </div>
                <div className="bg-white rounded-lg p-3 border border-teal-200">
                  <p className="text-xs text-slate-500 mb-1">Bench</p>
                  <p className="text-lg font-bold text-teal-700">{hallTicket.benchNumber}</p>
                </div>
                <div className="bg-white rounded-lg p-3 border border-teal-200">
                  <p className="text-xs text-slate-500 mb-1">Seat</p>
                  <p className="text-lg font-bold text-teal-700">{hallTicket.seatNumber}</p>
                </div>
              </div>
              {hallTicket.building && (
                <p className="text-xs text-teal-600 text-center mt-2">Building: {hallTicket.building}</p>
              )}
            </div>
          </div>

          {/* Verification Status */}
          <div className="flex items-center justify-center gap-2 p-3 bg-green-50 rounded-lg border border-green-200">
            <svg className="w-5 h-5 text-green-600" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M2.166 4.999A11.954 11.954 0 0010 1.944 11.954 11.954 0 0017.834 5c.11.65.166 1.32.166 2.001 0 5.225-3.34 9.67-8 11.317C5.34 16.67 2 12.225 2 7c0-.682.057-1.35.166-2.001zm11.541 3.708a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
            </svg>
            <span className="text-sm font-semibold text-green-700">Authenticated & Valid Hall Ticket</span>
          </div>
        </div>

        {/* Footer */}
        <div className="bg-slate-100 px-4 py-3 border-t border-slate-200">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>ACADEX Examination System</span>
            <span>Ticket ID: {hallTicket._id?.slice(-8) || 'N/A'}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default QRVerification;
