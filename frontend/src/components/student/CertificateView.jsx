import React from 'react';
import { FaTrophy, FaDownload, FaTimes, FaMedal, FaAward } from 'react-icons/fa';

export default function CertificateView({ certificate, onClose }) {
  if (!certificate) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl p-8 shadow-xl text-center">
          <p className="text-gray-600">No certificate found.</p>
          <button
            onClick={onClose}
            className="mt-4 px-6 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
          >
            Close
          </button>
        </div>
      </div>
    );
  }

  const handleDownload = () => {
    // Create a printable version
    const certificateElement = document.getElementById('certificate-content');
    if (certificateElement) {
      window.print();
    }
  };

  const getGradeColor = (grade) => {
    if (grade === 'A+') return 'text-yellow-500';
    if (grade === 'A') return 'text-green-500';
    if (grade === 'B') return 'text-blue-500';
    return 'text-gray-500';
  };

  const getGradeIcon = (grade) => {
    if (grade === 'A+') return <FaTrophy className="text-yellow-500 text-4xl" />;
    if (grade === 'A') return <FaMedal className="text-green-500 text-4xl" />;
    return <FaAward className="text-blue-500 text-4xl" />;
  };

  return (
    <div className="min-h-screen bg-gray-900 bg-opacity-90 flex items-center justify-center p-4">
      <div className="max-w-4xl w-full relative">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute -top-4 -right-4 w-12 h-12 bg-white rounded-full shadow-lg flex items-center justify-center hover:bg-gray-100 transition-all z-20"
        >
          <FaTimes className="text-gray-700 text-xl" />
        </button>

        {/* Certificate Card */}
        <div id="certificate-content" className="bg-white rounded-3xl p-12 shadow-2xl print:shadow-none">
          {/* Certificate Border */}
          <div className="border-8 border-double border-blue-600 p-8 relative">
            {/* Corner Decorations */}
            <div className="absolute top-0 left-0 w-16 h-16 border-t-4 border-l-4 border-yellow-500"></div>
            <div className="absolute top-0 right-0 w-16 h-16 border-t-4 border-r-4 border-yellow-500"></div>
            <div className="absolute bottom-0 left-0 w-16 h-16 border-b-4 border-l-4 border-yellow-500"></div>
            <div className="absolute bottom-0 right-0 w-16 h-16 border-b-4 border-r-4 border-yellow-500"></div>

            {/* Certificate Header */}
            <div className="text-center mb-8">
              <div className="flex justify-center mb-4">
                {getGradeIcon(certificate.grade)}
              </div>
              <h1 className="text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-purple-600 mb-2">
                LEARN BRIDGE
              </h1>
              <p className="text-xl text-gray-600 tracking-widest">CERTIFICATE OF ACHIEVEMENT</p>
              <div className="w-32 h-1 bg-gradient-to-r from-blue-600 to-purple-600 mx-auto mt-4"></div>
            </div>

            {/* Certificate Body */}
            <div className="text-center mb-8">
              <p className="text-lg text-gray-700 mb-6">This is to certify that</p>
              
              <h2 className="text-4xl font-bold text-gray-900 mb-6">
                {certificate.student?.name || 'Student Name'}
              </h2>

              <p className="text-lg text-gray-700 mb-4">has successfully completed</p>
              
              <h3 className="text-3xl font-semibold text-blue-600 mb-6">
                {certificate.quiz?.title || certificate.course?.name || 'Quiz Title'}
              </h3>

              {certificate.course && (
                <p className="text-lg text-gray-700 mb-4">
                  in the course <span className="font-semibold">{certificate.course.name}</span>
                </p>
              )}

              <div className="flex justify-center items-center gap-8 my-8">
                <div className="text-center">
                  <p className="text-sm text-gray-600 mb-1">Score</p>
                  <p className="text-3xl font-bold text-blue-600">{certificate.score}</p>
                </div>
                
                <div className="w-px h-16 bg-gray-300"></div>
                
                <div className="text-center">
                  <p className="text-sm text-gray-600 mb-1">Grade</p>
                  <p className={`text-3xl font-bold ${getGradeColor(certificate.grade)}`}>
                    {certificate.grade}
                  </p>
                </div>
              </div>

              <p className="text-sm text-gray-600 mb-2">
                Certificate Number: <span className="font-mono font-semibold">{certificate.certificateNumber}</span>
              </p>
              
              <p className="text-sm text-gray-600">
                Issued on: {new Date(certificate.createdAt).toLocaleDateString('en-US', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric'
                })}
              </p>
            </div>

            {/* QR Code & Signature Section */}
            <div className="flex justify-between items-end mt-12">
              <div className="text-center">
                {certificate.qrCode && (
                  <div className="mb-2">
                    <img 
                      src={certificate.qrCode} 
                      alt="QR Code" 
                      className="w-24 h-24 border-2 border-gray-300 rounded-lg"
                    />
                  </div>
                )}
                <p className="text-xs text-gray-600">Scan to Verify</p>
              </div>

              <div className="text-center">
                <div className="w-48 border-t-2 border-gray-400 mb-2"></div>
                <p className="text-sm font-semibold text-gray-900">Director's Signature</p>
                <p className="text-xs text-gray-600">LEARN BRIDGE Institution</p>
              </div>
            </div>
          </div>

          {/* Additional Info */}
          <div className="mt-6 text-center">
            <p className="text-xs text-gray-500">
              This certificate is awarded in recognition of outstanding performance and dedication.
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-4 mt-6 print:hidden">
          <button
            onClick={handleDownload}
            className="flex-1 px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg font-semibold hover:shadow-lg transition-all flex items-center justify-center gap-2"
          >
            <FaDownload />
            Print Certificate
          </button>
          
          <button
            onClick={onClose}
            className="px-6 py-3 bg-gray-200 text-gray-700 rounded-lg font-semibold hover:bg-gray-300 transition-all"
          >
            Close
          </button>
        </div>

        {/* Print Styles */}
        <style>{`
          @media print {
            body * {
              visibility: hidden;
            }
            #certificate-content, #certificate-content * {
              visibility: visible;
            }
            #certificate-content {
              position: absolute;
              left: 0;
              top: 0;
              width: 100%;
            }
          }
        `}</style>
      </div>
    </div>
  );
}
