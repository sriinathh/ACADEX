import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  FaCreditCard, 
  FaCheckCircle, 
  FaDownload, 
  FaSpinner, 
  FaExclamationTriangle,
  FaRupeeSign,
  FaTicketAlt,
  FaFilePdf
} from 'react-icons/fa';

const API_BASE = 'http://localhost:5000/api';

export default function ExamFeePayment({ 
  exam, 
  student, 
  amount = 50, // Default ₹50
  onPaymentSuccess,
  onPaymentFailure 
}) {
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);
  const [paid, setPaid] = useState(false);
  const [paymentData, setPaymentData] = useState(null);
  const [eligibility, setEligibility] = useState(null);
  const [error, setError] = useState('');
  const [hallTicket, setHallTicket] = useState(null);

  // Check existing payment status on mount
  useEffect(() => {
    checkPaymentStatus();
  }, [exam?._id, student?._id]);

  const checkPaymentStatus = async () => {
    if (!exam?._id || !student?._id) {
      setChecking(false);
      return;
    }

    try {
      const token = localStorage.getItem('token');
      const res = await axios.get(
        `${API_BASE}/payment/status/${student._id}/${exam._id}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (res.data.success && res.data.status === 'PAID') {
        setPaid(true);
        setPaymentData(res.data.payment);
      }
    } catch (err) {
      console.log('No existing payment');
    } finally {
      setChecking(false);
    }
  };

  const checkEligibility = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await axios.post(
        `${API_BASE}/payment/check-eligibility`,
        { examId: exam._id, studentId: student._id },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setEligibility(res.data);
      return res.data.eligible;
    } catch (err) {
      setError('Failed to check eligibility');
      return false;
    }
  };

  const handlePayment = async () => {
    setLoading(true);
    setError('');

    try {
      const token = localStorage.getItem('token');

      // Check eligibility first
      const isEligible = await checkEligibility();
      if (!isEligible && eligibility?.reasons?.length > 0) {
        if (!eligibility.reasons.includes('Payment already completed')) {
          setError(eligibility.reasons.join(', '));
          setLoading(false);
          return;
        }
      }

      // Create order
      const orderRes = await axios.post(
        `${API_BASE}/payment/create-order`,
        {
          examId: exam._id,
          studentId: student._id,
          amount: amount
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (!orderRes.data.success) {
        throw new Error(orderRes.data.message || 'Failed to create order');
      }

      const { order, razorpayKeyId } = orderRes.data;

      // Open Razorpay checkout
      const options = {
        key: razorpayKeyId || 'rzp_test_XXXXXXXXXXXXXX',
        amount: order.amount,
        currency: order.currency || 'INR',
        name: 'ACADEX',
        description: `Exam Fee - ${exam.title || exam.name || 'Semester Exam'}`,
        image: 'https://res.cloudinary.com/dfeyi8eom/image/upload/acadex_tz3ew5.jpg',
        order_id: order.id,
        handler: async function (response) {
          // Verify payment
          try {
            const verifyRes = await axios.post(
              `${API_BASE}/payment/verify`,
              {
                razorpayOrderId: response.razorpay_order_id,
                razorpayPaymentId: response.razorpay_payment_id,
                razorpaySignature: response.razorpay_signature,
                examId: exam._id,
                studentId: student._id
              },
              { headers: { Authorization: `Bearer ${token}` } }
            );

            if (verifyRes.data.success) {
              setPaid(true);
              setPaymentData(verifyRes.data.payment);
              setHallTicket(verifyRes.data.hallTicket);
              
              if (onPaymentSuccess) {
                onPaymentSuccess(verifyRes.data);
              }
            } else {
              throw new Error('Payment verification failed');
            }
          } catch (verifyErr) {
            setError('Payment verification failed. Please contact support.');
            if (onPaymentFailure) onPaymentFailure(verifyErr);
          }
          setLoading(false);
        },
        prefill: {
          name: student?.name || '',
          email: student?.email || '',
          contact: student?.phone || ''
        },
        notes: {
          examId: exam._id,
          studentId: student._id,
          rollNo: student?.rollNo
        },
        theme: {
          color: '#6366F1'
        },
        modal: {
          ondismiss: function () {
            setLoading(false);
          }
        }
      };

      const razorpay = new window.Razorpay(options);
      
      razorpay.on('payment.failed', function (response) {
        setError(response.error?.description || 'Payment failed');
        setLoading(false);
        if (onPaymentFailure) onPaymentFailure(response.error);
      });

      razorpay.open();
    } catch (err) {
      console.error('Payment error:', err);
      setError(err.response?.data?.message || err.message || 'Payment failed');
      setLoading(false);
      if (onPaymentFailure) onPaymentFailure(err);
    }
  };

  // Generate Hall Ticket PDF
  const generateHallTicketPDF = async () => {
    try {
      const { PDFDocument, rgb, StandardFonts } = await import('pdf-lib');
      
      const pdfDoc = await PDFDocument.create();
      const page = pdfDoc.addPage([595, 842]); // A4 size
      const { width, height } = page.getSize();
      
      const helveticaBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
      const helvetica = await pdfDoc.embedFont(StandardFonts.Helvetica);

      // Header
      page.drawRectangle({
        x: 0,
        y: height - 100,
        width: width,
        height: 100,
        color: rgb(0.2, 0.2, 0.6),
      });

      page.drawText('ACADEX - HALL TICKET', {
        x: 150,
        y: height - 50,
        size: 24,
        font: helveticaBold,
        color: rgb(1, 1, 1),
      });

      page.drawText('Examination Admit Card', {
        x: 200,
        y: height - 75,
        size: 12,
        font: helvetica,
        color: rgb(0.9, 0.9, 0.9),
      });

      // Student Details Section
      let yPos = height - 150;
      const leftMargin = 50;

      const drawField = (label, value, y) => {
        page.drawText(label, {
          x: leftMargin,
          y: y,
          size: 12,
          font: helveticaBold,
          color: rgb(0.3, 0.3, 0.3),
        });
        page.drawText(value || 'N/A', {
          x: leftMargin + 150,
          y: y,
          size: 12,
          font: helvetica,
          color: rgb(0, 0, 0),
        });
      };

      drawField('Student Name:', student?.name, yPos);
      yPos -= 30;
      drawField('Roll Number:', student?.rollNo || student?.studentId, yPos);
      yPos -= 30;
      drawField('Branch:', student?.branch || student?.department, yPos);
      yPos -= 30;
      drawField('Year:', student?.year?.toString() || student?.class, yPos);
      yPos -= 30;
      drawField('Section:', student?.section, yPos);
      yPos -= 30;
      drawField('Email:', student?.email, yPos);

      // Exam Details Section
      yPos -= 50;
      page.drawText('EXAMINATION DETAILS', {
        x: leftMargin,
        y: yPos,
        size: 14,
        font: helveticaBold,
        color: rgb(0.2, 0.2, 0.6),
      });

      yPos -= 30;
      drawField('Exam Title:', exam?.title || exam?.name, yPos);
      yPos -= 30;
      drawField('Exam Date:', exam?.examDate ? new Date(exam.examDate).toLocaleDateString('en-IN', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      }) : 'TBA', yPos);
      yPos -= 30;
      drawField('Exam Time:', exam?.examTime || exam?.time || 'TBA', yPos);
      yPos -= 30;
      drawField('Venue:', exam?.venue || 'To be announced', yPos);

      // Payment Details Section
      yPos -= 50;
      page.drawText('PAYMENT DETAILS', {
        x: leftMargin,
        y: yPos,
        size: 14,
        font: helveticaBold,
        color: rgb(0, 0.5, 0),
      });

      yPos -= 30;
      drawField('Amount Paid:', `₹${amount}`, yPos);
      yPos -= 30;
      drawField('Payment Status:', 'PAID ✓', yPos);
      yPos -= 30;
      drawField('Transaction ID:', paymentData?.razorpayPaymentId || hallTicket?.ticketNumber || `HT-${Date.now()}`, yPos);
      yPos -= 30;
      drawField('Payment Date:', new Date().toLocaleDateString('en-IN'), yPos);

      // Instructions
      yPos -= 60;
      page.drawRectangle({
        x: leftMargin - 10,
        y: yPos - 80,
        width: width - 80,
        height: 100,
        color: rgb(0.95, 0.95, 0.95),
        borderColor: rgb(0.8, 0.8, 0.8),
        borderWidth: 1,
      });

      page.drawText('IMPORTANT INSTRUCTIONS:', {
        x: leftMargin,
        y: yPos,
        size: 12,
        font: helveticaBold,
        color: rgb(0.8, 0, 0),
      });

      const instructions = [
        '• Carry this hall ticket along with a valid ID proof',
        '• Report 30 minutes before the exam time',
        '• Mobile phones are not allowed in the exam hall',
        '• Follow all examination rules and regulations'
      ];

      yPos -= 20;
      instructions.forEach((inst, idx) => {
        page.drawText(inst, {
          x: leftMargin,
          y: yPos - (idx * 18),
          size: 10,
          font: helvetica,
          color: rgb(0.3, 0.3, 0.3),
        });
      });

      // Footer
      page.drawText('This is a computer-generated document. No signature required.', {
        x: 130,
        y: 50,
        size: 10,
        font: helvetica,
        color: rgb(0.5, 0.5, 0.5),
      });

      page.drawText(`Generated on: ${new Date().toLocaleString('en-IN')}`, {
        x: 200,
        y: 30,
        size: 9,
        font: helvetica,
        color: rgb(0.5, 0.5, 0.5),
      });

      // Download PDF
      const pdfBytes = await pdfDoc.save();
      const blob = new Blob([pdfBytes], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      
      const link = document.createElement('a');
      link.href = url;
      link.download = `HallTicket_${student?.rollNo || 'student'}_${exam?.title || 'exam'}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('PDF generation error:', err);
      setError('Failed to generate PDF. Please try again.');
    }
  };

  if (checking) {
    return (
      <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
        <div className="flex items-center justify-center gap-3">
          <FaSpinner className="animate-spin text-indigo-600 text-xl" />
          <span className="text-gray-600">Checking payment status...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
      {/* Header */}
      <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
        <FaCreditCard className="text-indigo-600" />
        Exam Fee Payment
      </h3>

      {/* Exam & Fee Info */}
      <div className="bg-gradient-to-r from-indigo-50 to-purple-50 rounded-lg p-4 mb-4 border border-indigo-100">
        <div className="flex justify-between items-center mb-2">
          <span className="text-gray-600 text-sm">Exam:</span>
          <span className="font-semibold text-gray-900">{exam?.title || exam?.name || 'Semester Examination'}</span>
        </div>
        <div className="flex justify-between items-center mb-2">
          <span className="text-gray-600 text-sm">Student:</span>
          <span className="font-medium text-gray-800">{student?.name} ({student?.rollNo})</span>
        </div>
        <div className="flex justify-between items-center">
          <span className="text-gray-600 text-sm">Fee Amount:</span>
          <span className="text-3xl font-bold text-green-600 flex items-center">
            <FaRupeeSign className="text-xl" />{amount}
          </span>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-3 mb-4 flex items-center gap-2">
          <FaExclamationTriangle className="text-red-500" />
          <span className="text-red-700 text-sm">{error}</span>
        </div>
      )}

      {/* Eligibility Warning */}
      {eligibility && !eligibility.eligible && eligibility.reasons?.length > 0 && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 mb-4">
          <p className="text-yellow-800 font-semibold text-sm mb-1">Eligibility Issues:</p>
          <ul className="text-yellow-700 text-sm list-disc list-inside">
            {eligibility.reasons.map((reason, idx) => (
              <li key={idx}>{reason}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Payment Success State */}
      {paid ? (
        <div className="text-center py-4">
          <div className="bg-green-100 rounded-full w-20 h-20 flex items-center justify-center mx-auto mb-4">
            <FaCheckCircle className="text-5xl text-green-500" />
          </div>
          <h4 className="text-xl font-bold text-green-600 mb-2">Payment Successful!</h4>
          <p className="text-gray-600 mb-4">Your exam fee has been paid successfully.</p>
          
          {paymentData?.razorpayPaymentId && (
            <p className="text-xs text-gray-500 mb-4">
              Transaction ID: {paymentData.razorpayPaymentId}
            </p>
          )}

          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <button
              onClick={generateHallTicketPDF}
              className="px-6 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-lg font-semibold hover:from-indigo-700 hover:to-purple-700 flex items-center justify-center gap-2 transition-all"
            >
              <FaFilePdf /> Download Hall Ticket PDF
            </button>
            <button
              onClick={() => window.location.href = '/student/hallticket'}
              className="px-6 py-3 bg-gray-100 text-gray-700 rounded-lg font-semibold hover:bg-gray-200 flex items-center justify-center gap-2 transition-all"
            >
              <FaTicketAlt /> View All Hall Tickets
            </button>
          </div>
        </div>
      ) : (
        /* Pay Button */
        <button
          onClick={handlePayment}
          disabled={loading}
          className="w-full py-4 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-lg font-semibold text-lg hover:from-indigo-700 hover:to-purple-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-3 transition-all shadow-lg hover:shadow-xl"
        >
          {loading ? (
            <>
              <FaSpinner className="animate-spin" />
              Processing...
            </>
          ) : (
            <>
              <FaCreditCard className="text-xl" />
              Pay ₹{amount} & Get Hall Ticket
            </>
          )}
        </button>
      )}

      {/* Security Badge */}
      <div className="flex items-center justify-center gap-2 mt-4 text-xs text-gray-400">
        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
        </svg>
        Secured by Razorpay • 100% Safe Payment
      </div>
    </div>
  );
}
