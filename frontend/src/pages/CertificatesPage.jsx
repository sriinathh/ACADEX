import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import axios from 'axios';
import CertificateView from '../components/student/CertificateView';

const API_URL = process.env.REACT_APP_API_URL || "http://localhost:5000/api";

export default function CertificatesPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [certificates, setCertificates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(location.state?.certificate || null);

  useEffect(() => {
    fetchCertificates();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchCertificates = async () => {
    try {
      const token = localStorage.getItem('token');
      const headers = { Authorization: `Bearer ${token}` };
      const res = await axios.get(`${API_URL}/quiz/certificates/my`, { headers });
      setCertificates(res.data || []);
    } catch (err) {
      console.error('Error fetching certificates:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading certificates...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-5xl mx-auto px-4">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-gray-900">My Certificates</h1>
          <button
            onClick={() => navigate('/student/courses')}
            className="px-4 py-2 bg-gray-100 rounded-lg text-sm hover:bg-gray-200"
          >
            Back to Courses
          </button>
        </div>

        {/* Show selected/generated certificate at top if present */}
        {selected && (
          <div className="mb-6">
            <CertificateView
              certificate={selected}
              onClose={() => setSelected(null)}
            />
          </div>
        )}

        {certificates.length === 0 ? (
          <div className="text-center py-16 text-gray-500">
            <p className="text-lg">No certificates yet</p>
            <p className="text-sm mt-2">Complete quizzes to earn certificates.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {certificates.map((c) => (
              <div key={c._id || c.certificateNumber} className="bg-white rounded-2xl p-6 shadow-md">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">{c.courseName || c.title || 'Certificate'}</h3>
                    <p className="text-xs text-gray-600 mt-1">{c.certificateNumber}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-gray-600">Grade</p>
                    <p className="text-2xl font-bold text-blue-600">{c.grade || c.score || '-'}</p>
                  </div>
                </div>

                <div className="flex gap-3">
                  <button
                    onClick={() => setSelected(c)}
                    className="flex-1 px-4 py-2 bg-gradient-to-r from-yellow-500 to-orange-500 text-white rounded-lg font-semibold hover:shadow-lg"
                  >
                    View
                  </button>
                  <a
                    href={c.downloadUrl || c.certificatePdf || '#'}
                    target="_blank"
                    rel="noreferrer"
                    className="px-4 py-2 bg-gray-100 rounded-lg text-sm hover:bg-gray-200"
                  >
                    Download
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
