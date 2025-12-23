import React from 'react';
import { FaCertificate, FaDownload, FaQrcode, FaCheckCircle, FaCalendar } from 'react-icons/fa';

export default function CertificateCard({ certificate }) {
  const handleDownload = () => {
    // Trigger certificate download
    if (certificate.pdfUrl) {
      window.open(certificate.pdfUrl, '_blank');
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  return (
    <div className="bg-gradient-to-br from-yellow-50 via-white to-orange-50 border-2 border-yellow-300 rounded-xl p-6 shadow-lg hover:shadow-xl transition-all">
      {/* Header with Icon */}
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center space-x-3">
          <div className="w-12 h-12 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-lg flex items-center justify-center">
            <FaCertificate className="text-white text-xl" />
          </div>
          <div>
            <h3 className="font-bold text-gray-800 text-lg">{certificate.courseName || 'Course Certificate'}</h3>
            <p className="text-sm text-gray-600">{certificate.studentName}</p>
          </div>
        </div>
        {certificate.verified && (
          <div className="bg-green-100 text-green-700 px-3 py-1 rounded-full flex items-center text-xs font-medium">
            <FaCheckCircle className="mr-1" />
            Verified
          </div>
        )}
      </div>

      {/* Certificate Details */}
      <div className="space-y-3 mb-4">
        {certificate.score !== undefined && (
          <div className="flex justify-between items-center">
            <span className="text-sm text-gray-600">Score</span>
            <span className="text-lg font-bold text-gray-800">{certificate.score}%</span>
          </div>
        )}
        
        {certificate.issueDate && (
          <div className="flex justify-between items-center text-sm">
            <span className="text-gray-600 flex items-center">
              <FaCalendar className="mr-2" />
              Issue Date
            </span>
            <span className="font-medium text-gray-800">{formatDate(certificate.issueDate)}</span>
          </div>
        )}

        {certificate.certificateId && (
          <div className="flex justify-between items-center text-sm">
            <span className="text-gray-600">Certificate ID</span>
            <span className="font-mono text-gray-800">{certificate.certificateId}</span>
          </div>
        )}
      </div>

      {/* QR Code Section */}
      {certificate.qrCode && (
        <div className="bg-white rounded-lg p-4 mb-4 flex items-center justify-center border-2 border-dashed border-gray-300">
          <div className="text-center">
            {certificate.qrCodeImage ? (
              <img src={certificate.qrCodeImage} alt="QR Code" className="w-24 h-24 mx-auto" />
            ) : (
              <div className="w-24 h-24 bg-gray-100 rounded flex items-center justify-center">
                <FaQrcode className="text-4xl text-gray-400" />
              </div>
            )}
            <p className="text-xs text-gray-500 mt-2">Scan to verify</p>
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="flex space-x-2">
        <button
          onClick={handleDownload}
          disabled={!certificate.pdfUrl}
          className="flex-1 bg-gradient-to-r from-blue-500 to-purple-600 text-white py-2 px-4 rounded-lg font-medium hover:shadow-md transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
        >
          <FaDownload className="mr-2" />
          Download
        </button>
        {certificate.shareUrl && (
          <button
            onClick={() => window.open(certificate.shareUrl, '_blank')}
            className="px-4 py-2 border-2 border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-50 transition-all"
          >
            Share
          </button>
        )}
      </div>

      {/* Footer Note */}
      {certificate.description && (
        <p className="text-xs text-gray-500 mt-3 text-center italic">
          {certificate.description}
        </p>
      )}
    </div>
  );
}
