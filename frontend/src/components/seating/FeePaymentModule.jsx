import React, { useState, useEffect } from 'react';
import client from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { motion } from 'framer-motion';
import { Loader, CheckCircle2, CreditCard, School, FileText } from 'lucide-react';

export default function FeePaymentModule({ onPaymentSaved }) {

  const [roll, setRoll] = useState('');
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(false);
  const [paying, setPaying] = useState(false);
  const [examList, setExamList] = useState([]);
  const [selectedExam, setSelectedExam] = useState('');
  const [paymentHistory, setPaymentHistory] = useState([]);

  const toast = useToast();

  // 🛠️ Load Exams on Mount
  useEffect(() => {
    client.get('/api/exam/list')
      .then(res => setExamList(res.data || []))
      .catch(() => setExamList([]));
  }, []);

  // 🛠️ Fetch Student
  const fetchStudent = async () => {
    if (!roll) return toast.error('Enter roll number');
    setLoading(true);

    try {
      const res = await client.get(`/api/student/profile?roll=${encodeURIComponent(roll)}`);
      setStudent(res.data);
      loadPaymentHistory(res.data._id);
    } catch (err) {
      toast.error('Student not found');
    }
    setLoading(false);
  };

  // 🛠️ Fetch Payment History
  const loadPaymentHistory = async (studentId) => {
    try {
      const res = await client.get(`/api/exam/payments/${studentId}`);
      setPaymentHistory(res.data || []);
    } catch (_) {
      setPaymentHistory([]);
    }
  };

  // 🧾 Load Razorpay JS
  const loadRazorpay = () =>
    new Promise((resolve, reject) => {
      if (window.Razorpay) return resolve(true);
      const s = document.createElement('script');
      s.src = 'https://checkout.razorpay.com/v1/checkout.js';
      s.onload = () => resolve(true);
      s.onerror = () => reject();
      document.body.appendChild(s);
    });

  // 💳 PAYMENT HANDLER
  const handlePay = async () => {
    if (!student) return toast.error('Fetch student first');
    if (!selectedExam) return toast.error('Choose exam');

    setPaying(true);

    try {
      // 1️⃣ Create Order
      const orderRes = await client.post('/api/exam/create-order', {
        examId: selectedExam,
        studentId: student._id
      });

      const { orderId, amount, currency } = orderRes.data;

      // 2️⃣ Load Razorpay
      await loadRazorpay();

      // 3️⃣ Open Razorpay Checkout
      const options = {
        key: process.env.REACT_APP_RAZORPAY_KEY || 'rzp_test_placeholder',
        amount,
        currency,
        order_id: orderId,
        name: 'Exam Fee',
        description: 'Exam fee payment',
        prefill: {
          email: student.email,
          name: student.name
        },
        theme: { color: '#064e3b' },
        handler: async function (response) {
          try {
            // 4️⃣ Verify Payment
            const verifyRes = await client.post('/api/exam/verify-payment', {
              razorpayResponse: response,
              studentId: student._id,
              examId: selectedExam
            });

            // 5️⃣ Save payment
            await client.post('/api/exam/save-payment', {
              studentId: student._id,
              examId: selectedExam,
              payment: verifyRes.data
            });

            toast.success('Payment successful!');
            loadPaymentHistory(student._id);
            onPaymentSaved?.(student);
          } catch (err) {
            toast.error('Payment verification failed');
          }
        }
      };

      const rzp = new window.Razorpay(options);
      rzp.open();

    } catch (err) {
      toast.error('Payment failed to start');
    }

    setPaying(false);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white border border-gray-200 rounded-2xl shadow-sm p-6 space-y-5"
    >
      {/* HEADER */}
      <div className="flex items-center gap-2">
        <CreditCard className="w-6 h-6 text-emerald-600" />
        <h3 className="text-xl font-bold text-gray-800">Exam Fee Payment</h3>
      </div>

      {/* ROLL INPUT */}
      <div className="flex gap-3">
        <input
          value={roll}
          onChange={(e) => setRoll(e.target.value)}
          className="border rounded-lg p-2 flex-1"
          placeholder="Enter roll number"
        />
        <button
          onClick={fetchStudent}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg"
        >
          Fetch
        </button>
      </div>

      {/* STUDENT DETAILS */}
      {loading ? (
        <div className="h-20 bg-gray-100 animate-pulse rounded-lg" />
      ) : (
        student && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-4 border rounded-xl bg-gray-50"
          >
            <div className="font-semibold text-gray-900 text-sm">
              {student.name} – {student.roll}
            </div>
            <div className="text-gray-600 text-sm">{student.email}</div>

            <div className="mt-3 grid grid-cols-2 gap-3">
              <select
                className="border rounded-lg p-2"
                value={selectedExam}
                onChange={(e) => setSelectedExam(e.target.value)}
              >
                <option value="">Select Exam</option>
                {examList.map((ex) => (
                  <option key={ex._id} value={ex._id}>
                    {ex.title}
                  </option>
                ))}
              </select>

              <button
                disabled={paying}
                onClick={handlePay}
                className="px-4 py-2 bg-emerald-600 text-white rounded-lg"
              >
                {paying ? 'Processing...' : 'Pay Fee ₹100'}
              </button>
            </div>
          </motion.div>
        )
      )}

      {/* PAYMENT HISTORY */}
      {paymentHistory.length > 0 && (
        <div className="border-t pt-4">
          <div className="flex items-center gap-2 mb-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <h4 className="text-sm font-semibold text-gray-700">Payment History</h4>
          </div>

          <div className="space-y-2">
            {paymentHistory.map((p) => (
              <motion.div
                key={p._id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                className="border border-gray-100 rounded-lg p-3 flex items-center justify-between"
              >
                <div>
                  <div className="text-sm font-medium">{p.examTitle}</div>
                  <div className="text-xs text-gray-600">
                    Paid on {new Date(p.createdAt).toLocaleString()}
                  </div>
                </div>
                <span className="px-2 py-1 rounded-full bg-green-100 text-green-700 text-xs font-semibold">
                  PAID ✔
                </span>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {/* AUTO-GENERATE HALL TICKET */}
      {student && (
        <div className="border-t pt-4">
          <div className="flex items-center justify-between">
            <div className="flex gap-2 items-center">
              <FileText className="w-5 h-5 text-blue-600" />
              <div className="text-sm font-semibold text-gray-700">Hall Ticket</div>
            </div>

            <button
              className="px-4 py-2 bg-blue-700 text-white rounded-lg"
              onClick={() =>
                window.open(`/api/halltickets/download/${student._id}`, '_blank')
              }
            >
              Download PDF
            </button>
          </div>
        </div>
      )}
    </motion.div>
  );
}
