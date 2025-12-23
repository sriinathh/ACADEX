import React, { useState, useEffect } from 'react';
import client from '../../api/client';

/**
 * Razorpay Checkout Component
 * Handles payment integration for exam fees
 */
const RazorpayCheckout = ({ examId, studentId, onSuccess, onFailure, onClose }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [razorpayLoaded, setRazorpayLoaded] = useState(false);

  // Load Razorpay SDK
  useEffect(() => {
    const loadRazorpayScript = () => {
      return new Promise((resolve) => {
        const script = document.createElement('script');
        script.src = 'https://checkout.razorpay.com/v1/checkout.js';
        script.onload = () => {
          setRazorpayLoaded(true);
          resolve(true);
        };
        script.onerror = () => {
          setRazorpayLoaded(false);
          resolve(false);
        };
        document.body.appendChild(script);
      });
    };

    if (!window.Razorpay) {
      loadRazorpayScript();
    } else {
      setRazorpayLoaded(true);
    }
  }, []);

  const handlePayment = async () => {
    if (!razorpayLoaded) {
      setError('Payment gateway is loading. Please wait...');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // Step 1: Create payment order
      const orderResponse = await client.post('/api/payment/create-order', {
        examId,
        studentId
      });

      if (!orderResponse.data.success) {
        throw new Error(orderResponse.data.message || 'Failed to create payment order');
      }

      const { order, razorpayKeyId, student, exam } = orderResponse.data;

      // Step 2: Configure Razorpay options
      const options = {
        key: razorpayKeyId,
        amount: order.amount,
        currency: order.currency,
        name: 'ACADEX',
        description: `Exam Fee - ${exam.title}`,
        order_id: order.id,
        prefill: {
          name: student.name,
          email: student.email,
          contact: student.phone || ''
        },
        notes: {
          exam_id: examId,
          student_id: studentId,
          exam_title: exam.title,
          student_roll_no: student.rollNo
        },
        theme: {
          color: '#667eea'
        },
        modal: {
          ondismiss: () => {
            setLoading(false);
            if (onClose) onClose();
          }
        },
        handler: async function (response) {
          // Payment successful - verify on backend
          try {
            const verifyResponse = await client.post('/api/payment/verify', {
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature
            });

            if (verifyResponse.data.success && verifyResponse.data.verified) {
              setLoading(false);
              if (onSuccess) {
                onSuccess(verifyResponse.data.payment);
              }
            } else {
              throw new Error('Payment verification failed');
            }
          } catch (verifyError) {
            setLoading(false);
            setError(verifyError.response?.data?.message || verifyError.message);
            
            // Report payment failure to backend
            await client.post('/api/payment/failure', {
              razorpayOrderId: response.razorpay_order_id,
              error: {
                description: verifyError.message
              }
            });

            if (onFailure) {
              onFailure(verifyError);
            }
          }
        }
      };

      // Step 3: Open Razorpay checkout
      const razorpayInstance = new window.Razorpay(options);
      
      razorpayInstance.on('payment.failed', async function (response) {
        setLoading(false);
        const errorMsg = response.error?.description || 'Payment failed';
        setError(errorMsg);

        // Report payment failure to backend
        await client.post('/api/payment/failure', {
          razorpayOrderId: response.error?.metadata?.order_id,
          error: response.error
        });

        if (onFailure) {
          onFailure(response.error);
        }
      });

      razorpayInstance.open();

    } catch (err) {
      setLoading(false);
      const errorMessage = err.response?.data?.message || err.message || 'Payment initiation failed';
      setError(errorMessage);
      
      if (onFailure) {
        onFailure(err);
      }
    }
  };

  return (
    <div className="razorpay-checkout">
      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
          <strong>Error:</strong> {error}
        </div>
      )}

      <button
        onClick={handlePayment}
        disabled={loading || !razorpayLoaded}
        className={`w-full py-3 px-6 rounded-lg font-semibold text-white transition ${
          loading || !razorpayLoaded
            ? 'bg-gray-400 cursor-not-allowed'
            : 'bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700'
        }`}
      >
        {loading ? (
          <span className="flex items-center justify-center">
            <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            Processing...
          </span>
        ) : !razorpayLoaded ? (
          'Loading Payment Gateway...'
        ) : (
          'Pay Now'
        )}
      </button>

      <p className="mt-3 text-xs text-gray-500 text-center">
        Secure payment powered by Razorpay
      </p>
    </div>
  );
};

export default RazorpayCheckout;
