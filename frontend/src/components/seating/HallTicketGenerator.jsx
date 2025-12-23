import React, { useEffect, useState } from 'react';
import client from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { motion } from 'framer-motion';
import { Download, Printer, Ticket, User, Building2, Calendar, QrCode } from 'lucide-react';

export default function HallTicketGenerator({ onGenerated }) {

  const [students, setStudents] = useState([]);
  const [exams, setExams] = useState([]);
  const [selectedStudent, setSelectedStudent] = useState('');
  const [selectedExam, setSelectedExam] = useState('');
  
  const [seatInfo, setSeatInfo] = useState(null);
  const [ticketPreview, setTicketPreview] = useState(null);

  const [loading, setLoading] = useState(false);

  const toast = useToast();

  // FETCH STUDENTS + EXAMS
  useEffect(() => {
    async function load() {
      try {
        const [stRes, exRes] = await Promise.all([
          client.get('/api/student/all/simple'),
          client.get('/api/exam/list')
        ]);
        setStudents(stRes.data || []);
        setExams(exRes.data || []);
      } catch (err) {
        toast.error('Failed to load data');
      }
    }
    load();
  }, []);

  // FETCH SEATINFO WHEN STUDENT/EXAM SELECTED
  useEffect(() => {
    if (!selectedStudent || !selectedExam) return;
    (async () => {
      try {
        const res = await client.get(`/api/seating/seat?studentId=${selectedStudent}&examId=${selectedExam}`);
        setSeatInfo(res.data || null);
      } catch (_) {
        setSeatInfo(null);
      }
    })();
  }, [selectedStudent, selectedExam]);

  // GENERATE TICKET
  const handleGenerate = async () => {
    if (!selectedStudent) return toast.error('Select student');
    if (!selectedExam) return toast.error('Select exam');

    setLoading(true);

    try {
      const res = await client.post('/api/exam/halltickets/generate', {
        studentId: selectedStudent,
        examId: selectedExam
      });

      setTicketPreview(res.data.ticket || null);
      onGenerated?.(res.data);

      toast.success('Hall ticket generated');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to generate');
    }

    setLoading(false);
  };

  // DOWNLOAD PDF
  const downloadPDF = () => {
    window.open(`/api/exam/halltickets/download/${selectedStudent}/${selectedExam}`, '_blank');
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white border border-gray-200 rounded-2xl shadow-sm p-6 space-y-6"
    >

      {/* HEADER */}
      <div className="flex items-center gap-3">
        <Ticket className="w-6 h-6 text-blue-600" />
        <h3 className="text-xl font-bold text-gray-800">Hall Ticket Generator</h3>
      </div>

      {/* SELECT STUDENT */}
      <div className="space-y-2">
        <label className="text-sm font-medium text-gray-700">Student</label>
        <select
          className="border rounded-lg p-2 w-full"
          value={selectedStudent}
          onChange={(e) => setSelectedStudent(e.target.value)}
        >
          <option value="">Select Student</option>
          {students.map((s) => (
            <option key={s._id} value={s._id}>
              {s.roll} – {s.name}
            </option>
          ))}
        </select>
      </div>

      {/* SELECT EXAM */}
      <div className="space-y-2">
        <label className="text-sm font-medium text-gray-700">Exam</label>
        <select
          className="border rounded-lg p-2 w-full"
          value={selectedExam}
          onChange={(e) => setSelectedExam(e.target.value)}
        >
          <option value="">Select Exam</option>
          {exams.map((ex) => (
            <option key={ex._id} value={ex._id}>
              {ex.title} – {ex.date}
            </option>
          ))}
        </select>
      </div>

      {/* SEATING INFORMATION */}
      {seatInfo && (
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-4 bg-gray-50 rounded-xl border"
        >
          <div className="text-sm font-semibold mb-1">Seating Assignment</div>
          <div className="text-sm text-gray-700 flex gap-3">
            <span className="flex gap-1 items-center">
              <Building2 className="w-4 h-4 text-blue-600" />
              Room: {seatInfo.room}
            </span>
            <span className="flex gap-1 items-center">
              <Calendar className="w-4 h-4 text-blue-600" />
              Row: {seatInfo.row}
            </span>
            <span className="flex gap-1 items-center">
              <User className="w-4 h-4 text-blue-600" />
              Seat: {seatInfo.col}
            </span>
          </div>
        </motion.div>
      )}

      {/* GENERATE BUTTON */}
      <div className="flex justify-end">
        <button
          onClick={handleGenerate}
          disabled={loading}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg"
        >
          {loading ? 'Generating...' : 'Generate Hall Ticket'}
        </button>
      </div>

      {/* PREVIEW */}
      {ticketPreview && (
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className="border rounded-xl p-4 bg-gray-50 space-y-3"
        >
          <div className="font-semibold text-gray-800">Preview</div>

          {/* STUDENT */}
          <div className="text-sm flex gap-3">
            <span className="flex gap-1 items-center">
              <User className="w-4 h-4 text-blue-600" /> {ticketPreview.studentName}
            </span>
            <span className="flex gap-1 items-center">
              <Building2 className="w-4 h-4 text-blue-600" /> {ticketPreview.room}
            </span>
          </div>

          {/* DATE/TIME */}
          <div className="text-xs text-gray-600">
            Date: {ticketPreview.date} &middot; Time: {ticketPreview.time}
          </div>

          {/* QR CODE */}
          {ticketPreview.qr && (
            <div className="flex justify-start">
              <img src={ticketPreview.qr} alt="QR" className="w-32 h-32" />
            </div>
          )}

          {/* DOWNLOAD */}
          <div className="flex gap-3 mt-2">
            <button
              onClick={downloadPDF}
              className="px-3 py-2 bg-green-600 text-white rounded-lg flex items-center gap-1"
            >
              <Download className="w-4 h-4" /> Download PDF
            </button>

            <button
              onClick={() => window.print()}
              className="px-3 py-2 bg-gray-700 text-white rounded-lg flex items-center gap-1"
            >
              <Printer className="w-4 h-4" /> Print
            </button>
          </div>
        </motion.div>
      )}
    </motion.div>
  );
}
