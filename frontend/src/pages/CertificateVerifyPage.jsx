import React, { useState, useEffect } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FaCheckCircle, FaTimesCircle, FaAward, FaQrcode, FaCalendar, FaUser, FaBook, FaSpinner } from 'react-icons/fa';
import { publicAPI } from '../api/facultyApi';

export default function CertificateVerifyPage() {
  const { certificateNumber } = useParams();
  const [searchParams] = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [verificationResult, setVerificationResult] = useState(null);
  const [manualCertNumber, setManualCertNumber] = useState('');

  const certNum = certificateNumber || searchParams.get('cert');

  const verifyCertificate = async (certNumber) => {
    if (!certNumber) {
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const response = await publicAPI.verifyCertificate(certNumber);
      setVerificationResult(response.data);
    } catch (err) {
      console.error('Verification error:', err);
      setVerificationResult({
        valid: false,
        message: err.response?.data?.message || 'Certificate verification failed'
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (certNum) {
      verifyCertificate(certNum);
    } else {
      setLoading(false);
    }
  }, [certNum]);

  const handleManualVerify = (e) => {
    e.preventDefault();
    if (manualCertNumber.trim()) {
      verifyCertificate(manualCertNumber.trim());
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      {/* Header */}
      <div className="bg-white shadow-sm">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <div className="flex items-center gap-3">
            <FaAward className="text-3xl text-blue-600" />
            <div>
              <h1 className="text-xl font-bold text-gray-900">ACADEX Certificate Verification</h1>
              <p className="text-sm text-gray-500">Verify the authenticity of certificates issued by ACADEX</p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Manual Verification Form */}
        {!certNum && !verificationResult && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-2xl shadow-lg p-8 mb-8"
          >
            <div className="text-center mb-6">
              <FaQrcode className="text-6xl text-gray-300 mx-auto mb-4" />
              <h2 className="text-xl font-semibold text-gray-900">Enter Certificate Number</h2>
              <p className="text-gray-500 mt-2">
                Enter the certificate number to verify its authenticity
              </p>
            </div>

            <form onSubmit={handleManualVerify} className="max-w-md mx-auto">
              <div className="flex gap-3">
                <input
                  type="text"
                  value={manualCertNumber}
                  onChange={(e) => setManualCertNumber(e.target.value)}
                  placeholder="e.g., ACADEX-CC-2025-000001"
                  className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
                <button
                  type="submit"
                  className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Verify
                </button>
              </div>
            </form>
          </motion.div>
        )}

        {/* Loading State */}
        {loading && (
          <div className="text-center py-12">
            <FaSpinner className="text-5xl text-blue-600 animate-spin mx-auto mb-4" />
            <p className="text-gray-600">Verifying certificate...</p>
          </div>
        )}

        {/* Verification Result */}
        {!loading && verificationResult && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-2xl shadow-lg overflow-hidden"
          >
            {/* Status Banner */}
            <div className={`p-6 text-center ${
              verificationResult.valid 
                ? 'bg-gradient-to-r from-green-500 to-emerald-600' 
                : 'bg-gradient-to-r from-red-500 to-rose-600'
            }`}>
              {verificationResult.valid ? (
                <>
                  <FaCheckCircle className="text-6xl text-white mx-auto mb-3" />
                  <h2 className="text-2xl font-bold text-white">Certificate Verified!</h2>
                  <p className="text-green-100 mt-2">This is a valid certificate issued by ACADEX</p>
                </>
              ) : (
                <>
                  <FaTimesCircle className="text-6xl text-white mx-auto mb-3" />
                  <h2 className="text-2xl font-bold text-white">Verification Failed</h2>
                  <p className="text-red-100 mt-2">{verificationResult.message}</p>
                </>
              )}
            </div>

            {/* Certificate Details */}
            {verificationResult.valid && verificationResult.certificate && (
              <div className="p-8">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Certificate Info */}
                  <div className="space-y-4">
                    <div className="p-4 bg-gray-50 rounded-xl">
                      <div className="flex items-center gap-3 mb-2">
                        <FaAward className="text-xl text-blue-600" />
                        <span className="text-sm text-gray-500">Certificate Title</span>
                      </div>
                      <p className="text-lg font-semibold text-gray-900">
                        {verificationResult.certificate.title}
                      </p>
                    </div>

                    <div className="p-4 bg-gray-50 rounded-xl">
                      <div className="flex items-center gap-3 mb-2">
                        <FaQrcode className="text-xl text-purple-600" />
                        <span className="text-sm text-gray-500">Certificate Number</span>
                      </div>
                      <p className="text-lg font-semibold text-gray-900 font-mono">
                        {verificationResult.certificate.certificateNumber}
                      </p>
                    </div>

                    <div className="p-4 bg-gray-50 rounded-xl">
                      <div className="flex items-center gap-3 mb-2">
                        <FaCalendar className="text-xl text-green-600" />
                        <span className="text-sm text-gray-500">Issue Date</span>
                      </div>
                      <p className="text-lg font-semibold text-gray-900">
                        {new Date(verificationResult.certificate.issuedDate).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric'
                        })}
                      </p>
                    </div>
                  </div>

                  {/* Recipient Info */}
                  <div className="space-y-4">
                    <div className="p-4 bg-gray-50 rounded-xl">
                      <div className="flex items-center gap-3 mb-2">
                        <FaUser className="text-xl text-orange-600" />
                        <span className="text-sm text-gray-500">Awarded To</span>
                      </div>
                      <p className="text-lg font-semibold text-gray-900">
                        {verificationResult.certificate.studentName}
                      </p>
                    </div>

                    {verificationResult.certificate.courseName && (
                      <div className="p-4 bg-gray-50 rounded-xl">
                        <div className="flex items-center gap-3 mb-2">
                          <FaBook className="text-xl text-indigo-600" />
                          <span className="text-sm text-gray-500">Course</span>
                        </div>
                        <p className="text-lg font-semibold text-gray-900">
                          {verificationResult.certificate.courseName}
                        </p>
                      </div>
                    )}

                    {verificationResult.certificate.issuedBy && (
                      <div className="p-4 bg-gray-50 rounded-xl">
                        <div className="flex items-center gap-3 mb-2">
                          <FaUser className="text-xl text-teal-600" />
                          <span className="text-sm text-gray-500">Issued By</span>
                        </div>
                        <p className="text-lg font-semibold text-gray-900">
                          {verificationResult.certificate.issuedBy}
                        </p>
                      </div>
                    )}

                    {/* Score/Grade if available */}
                    {(verificationResult.certificate.score || verificationResult.certificate.grade) && (
                      <div className="p-4 bg-gradient-to-r from-blue-50 to-purple-50 rounded-xl">
                        <p className="text-sm text-gray-500 mb-2">Achievement</p>
                        <div className="flex items-center gap-4">
                          {verificationResult.certificate.score && (
                            <div>
                              <span className="text-3xl font-bold text-blue-600">
                                {verificationResult.certificate.score}
                              </span>
                              <span className="text-gray-500 ml-1">points</span>
                            </div>
                          )}
                          {verificationResult.certificate.grade && (
                            <div className="px-4 py-2 bg-green-100 text-green-700 rounded-lg font-bold text-xl">
                              Grade: {verificationResult.certificate.grade}
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Certificate Type Badge */}
                <div className="mt-6 text-center">
                  <span className="inline-flex items-center gap-2 px-4 py-2 bg-blue-100 text-blue-700 rounded-full text-sm font-medium">
                    <FaAward />
                    {verificationResult.certificate.type?.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}
                  </span>
                </div>
              </div>
            )}

            {/* Verify Another */}
            <div className="p-6 bg-gray-50 border-t border-gray-200">
              <form onSubmit={handleManualVerify} className="flex gap-3 max-w-md mx-auto">
                <input
                  type="text"
                  value={manualCertNumber}
                  onChange={(e) => setManualCertNumber(e.target.value)}
                  placeholder="Enter another certificate number"
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  Verify
                </button>
              </form>
            </div>
          </motion.div>
        )}

        {/* Info Section */}
        <div className="mt-8 p-6 bg-blue-50 rounded-xl border border-blue-200">
          <h3 className="font-semibold text-blue-800 mb-2">About Certificate Verification</h3>
          <p className="text-blue-700 text-sm">
            All certificates issued by ACADEX contain a unique certificate number and QR code.
            You can verify any certificate by entering the certificate number above or scanning
            the QR code on the certificate. This verification system ensures the authenticity
            of all certificates issued through our platform.
          </p>
        </div>
      </div>

      {/* Footer */}
      <div className="bg-gray-100 mt-12 py-6">
        <div className="max-w-4xl mx-auto px-4 text-center text-gray-500 text-sm">
          © {new Date().getFullYear()} ACADEX Learning Platform. All rights reserved.
        </div>
      </div>
    </div>
  );
}
