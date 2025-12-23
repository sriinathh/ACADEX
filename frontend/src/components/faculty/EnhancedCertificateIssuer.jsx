import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FaAward, FaQrcode, FaDownload, FaUsers, FaCheck, FaSpinner } from 'react-icons/fa';
import { facultyAPI } from '../../api/facultyApi';

export default function EnhancedCertificateIssuer({ courses = [], students = [] }) {
  const [mode, setMode] = useState('single'); // 'single' or 'bulk'
  const [loading, setLoading] = useState(false);
  const [issuedCertificates, setIssuedCertificates] = useState([]);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  
  // Form data
  const [formData, setFormData] = useState({
    studentId: '',
    courseId: '',
    certificateType: 'course_completion',
    title: '',
    description: '',
    score: '',
    percentage: '',
    grade: ''
  });

  // Bulk form data
  const [bulkData, setBulkData] = useState({
    courseId: '',
    certificateType: 'course_completion',
    title: '',
    description: '',
    selectedStudents: []
  });

  // Fetch issued certificates
  const fetchIssuedCertificates = async () => {
    try {
      const response = await facultyAPI.getIssuedCertificates();
      setIssuedCertificates(response.data || []);
    } catch (err) {
      console.error('Error fetching certificates:', err);
    }
  };

  useEffect(() => {
    fetchIssuedCertificates();
  }, []);

  // Get enrolled students for selected course
  const enrolledStudents = bulkData.courseId
    ? (courses.find(c => c._id === bulkData.courseId)?.students || [])
    : students;

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleBulkChange = (field, value) => {
    setBulkData(prev => ({ ...prev, [field]: value }));
  };

  const toggleStudentSelection = (studentId) => {
    setBulkData(prev => ({
      ...prev,
      selectedStudents: prev.selectedStudents.includes(studentId)
        ? prev.selectedStudents.filter(id => id !== studentId)
        : [...prev.selectedStudents, studentId]
    }));
  };

  const selectAllStudents = () => {
    const allIds = enrolledStudents.map(s => s._id);
    setBulkData(prev => ({
      ...prev,
      selectedStudents: prev.selectedStudents.length === allIds.length ? [] : allIds
    }));
  };

  // Issue single certificate
  const handleSingleIssue = async () => {
    if (!formData.studentId) {
      setError('Please select a student');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const student = students.find(s => s._id === formData.studentId);
      const course = courses.find(c => c._id === formData.courseId);
      
      const response = await facultyAPI.issueCertificate({
        ...formData,
        title: formData.title || (course ? `Completion of ${course.title}` : 'Certificate of Achievement')
      });

      setResult({
        type: 'single',
        certificate: response.data.certificate
      });

      // Reset form
      setFormData({
        studentId: '',
        courseId: '',
        certificateType: 'course_completion',
        title: '',
        description: '',
        score: '',
        percentage: '',
        grade: ''
      });

      fetchIssuedCertificates();
    } catch (err) {
      console.error('Issue certificate error:', err);
      setError(err.response?.data?.error || 'Failed to issue certificate');
    } finally {
      setLoading(false);
    }
  };

  // Issue bulk certificates
  const handleBulkIssue = async () => {
    if (!bulkData.courseId || bulkData.selectedStudents.length === 0) {
      setError('Please select a course and at least one student');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const course = courses.find(c => c._id === bulkData.courseId);
      
      const response = await facultyAPI.bulkIssueCertificates({
        courseId: bulkData.courseId,
        studentIds: bulkData.selectedStudents,
        certificateType: bulkData.certificateType,
        title: bulkData.title || `Completion of ${course?.title}`,
        description: bulkData.description
      });

      setResult({
        type: 'bulk',
        issued: response.data.issued,
        errors: response.data.errors,
        certificates: response.data.certificates
      });

      // Reset form
      setBulkData({
        courseId: '',
        certificateType: 'course_completion',
        title: '',
        description: '',
        selectedStudents: []
      });

      fetchIssuedCertificates();
    } catch (err) {
      console.error('Bulk issue error:', err);
      setError(err.response?.data?.error || 'Failed to issue certificates');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Mode Toggle */}
      <div className="flex items-center gap-4 mb-6">
        <button
          onClick={() => { setMode('single'); setResult(null); setError(null); }}
          className={`px-4 py-2 rounded-lg font-medium transition-all ${
            mode === 'single'
              ? 'bg-blue-600 text-white'
              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
          }`}
        >
          <FaAward className="inline mr-2" /> Single Certificate
        </button>
        <button
          onClick={() => { setMode('bulk'); setResult(null); setError(null); }}
          className={`px-4 py-2 rounded-lg font-medium transition-all ${
            mode === 'bulk'
              ? 'bg-blue-600 text-white'
              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
          }`}
        >
          <FaUsers className="inline mr-2" /> Bulk Issue
        </button>
      </div>

      {/* Error Message */}
      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
          {error}
        </div>
      )}

      {/* Success Result */}
      <AnimatePresence>
        {result && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="p-6 bg-green-50 border border-green-200 rounded-xl"
          >
            <div className="flex items-center gap-3 mb-4">
              <FaCheck className="text-2xl text-green-600" />
              <h3 className="text-lg font-semibold text-green-800">
                {result.type === 'single' ? 'Certificate Issued!' : `${result.issued} Certificates Issued!`}
              </h3>
            </div>
            
            {result.type === 'single' && result.certificate && (
              <div className="bg-white p-4 rounded-lg">
                <div className="flex items-center gap-4">
                  {result.certificate.qrCode && (
                    <img src={result.certificate.qrCode} alt="QR Code" className="w-24 h-24" />
                  )}
                  <div>
                    <p className="font-medium text-gray-900">{result.certificate.title}</p>
                    <p className="text-sm text-gray-600">
                      Certificate #: {result.certificate.certificateNumber}
                    </p>
                    <p className="text-sm text-gray-600">
                      Student: {result.certificate.student?.name}
                    </p>
                    <a
                      href={result.certificate.verificationUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-blue-600 hover:underline"
                    >
                      Verification Link
                    </a>
                  </div>
                </div>
              </div>
            )}

            {result.type === 'bulk' && result.errors > 0 && (
              <p className="text-sm text-orange-600 mt-2">
                {result.errors} certificates could not be issued (may already exist)
              </p>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Single Certificate Form */}
      {mode === 'single' && (
        <div className="bg-white rounded-xl p-6 border border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Issue Single Certificate</h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Student *</label>
              <select
                value={formData.studentId}
                onChange={(e) => handleChange('studentId', e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Select Student</option>
                {students.map(s => (
                  <option key={s._id} value={s._id}>{s.name} ({s.rollNo || s.email})</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Course (Optional)</label>
              <select
                value={formData.courseId}
                onChange={(e) => handleChange('courseId', e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Select Course</option>
                {courses.map(c => (
                  <option key={c._id} value={c._id}>{c.title || c.courseName} ({c.code || c.courseCode})</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Certificate Type</label>
              <select
                value={formData.certificateType}
                onChange={(e) => handleChange('certificateType', e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                <option value="course_completion">Course Completion</option>
                <option value="assignment_excellence">Assignment Excellence</option>
                <option value="quiz_pass">Quiz Achievement</option>
                <option value="merit">Merit Certificate</option>
                <option value="participation">Participation</option>
                <option value="achievement">Special Achievement</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Title</label>
              <input
                type="text"
                value={formData.title}
                onChange={(e) => handleChange('title', e.target.value)}
                placeholder="Certificate title (auto-generated if empty)"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
              <textarea
                value={formData.description}
                onChange={(e) => handleChange('description', e.target.value)}
                placeholder="Additional description for the certificate..."
                rows={2}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 resize-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Score (Optional)</label>
              <input
                type="number"
                value={formData.score}
                onChange={(e) => handleChange('score', e.target.value)}
                placeholder="e.g., 85"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Grade (Optional)</label>
              <select
                value={formData.grade}
                onChange={(e) => handleChange('grade', e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Select Grade</option>
                <option value="A+">A+</option>
                <option value="A">A</option>
                <option value="B+">B+</option>
                <option value="B">B</option>
                <option value="C">C</option>
                <option value="Pass">Pass</option>
              </select>
            </div>
          </div>

          <div className="mt-6 flex justify-end">
            <button
              onClick={handleSingleIssue}
              disabled={loading || !formData.studentId}
              className={`px-6 py-2 rounded-lg font-medium flex items-center gap-2 ${
                loading || !formData.studentId
                  ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                  : 'bg-green-600 text-white hover:bg-green-700'
              }`}
            >
              {loading ? <FaSpinner className="animate-spin" /> : <FaAward />}
              Issue Certificate
            </button>
          </div>
        </div>
      )}

      {/* Bulk Certificate Form */}
      {mode === 'bulk' && (
        <div className="bg-white rounded-xl p-6 border border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Bulk Issue Certificates</h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Course *</label>
              <select
                value={bulkData.courseId}
                onChange={(e) => {
                  handleBulkChange('courseId', e.target.value);
                  handleBulkChange('selectedStudents', []);
                }}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Select Course</option>
                {courses.map(c => (
                  <option key={c._id} value={c._id}>{c.title || c.courseName} ({c.code || c.courseCode})</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Certificate Type</label>
              <select
                value={bulkData.certificateType}
                onChange={(e) => handleBulkChange('certificateType', e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                <option value="course_completion">Course Completion</option>
                <option value="participation">Participation</option>
                <option value="merit">Merit Certificate</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Title</label>
              <input
                type="text"
                value={bulkData.title}
                onChange={(e) => handleBulkChange('title', e.target.value)}
                placeholder="Certificate title"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
              <input
                type="text"
                value={bulkData.description}
                onChange={(e) => handleBulkChange('description', e.target.value)}
                placeholder="Optional description"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          {/* Student Selection */}
          {bulkData.courseId && (
            <div className="border border-gray-200 rounded-lg p-4">
              <div className="flex items-center justify-between mb-4">
                <h4 className="font-medium text-gray-900">
                  Select Students ({bulkData.selectedStudents.length} selected)
                </h4>
                <button
                  onClick={selectAllStudents}
                  className="text-sm text-blue-600 hover:underline"
                >
                  {bulkData.selectedStudents.length === enrolledStudents.length ? 'Deselect All' : 'Select All'}
                </button>
              </div>
              
              <div className="max-h-60 overflow-y-auto space-y-2">
                {enrolledStudents.length === 0 ? (
                  <p className="text-gray-500 text-sm">No students enrolled in this course</p>
                ) : (
                  enrolledStudents.map(student => (
                    <label
                      key={student._id}
                      className={`flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-colors ${
                        bulkData.selectedStudents.includes(student._id)
                          ? 'bg-blue-50 border border-blue-200'
                          : 'hover:bg-gray-50 border border-transparent'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={bulkData.selectedStudents.includes(student._id)}
                        onChange={() => toggleStudentSelection(student._id)}
                        className="w-4 h-4 text-blue-600 rounded"
                      />
                      <div>
                        <p className="font-medium text-gray-900">{student.name}</p>
                        <p className="text-xs text-gray-500">{student.rollNo || student.email}</p>
                      </div>
                    </label>
                  ))
                )}
              </div>
            </div>
          )}

          <div className="mt-6 flex justify-end">
            <button
              onClick={handleBulkIssue}
              disabled={loading || !bulkData.courseId || bulkData.selectedStudents.length === 0}
              className={`px-6 py-2 rounded-lg font-medium flex items-center gap-2 ${
                loading || !bulkData.courseId || bulkData.selectedStudents.length === 0
                  ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                  : 'bg-green-600 text-white hover:bg-green-700'
              }`}
            >
              {loading ? <FaSpinner className="animate-spin" /> : <FaUsers />}
              Issue {bulkData.selectedStudents.length} Certificates
            </button>
          </div>
        </div>
      )}

      {/* Issued Certificates List */}
      <div className="bg-white rounded-xl p-6 border border-gray-200">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          Recently Issued Certificates ({issuedCertificates.length})
        </h3>
        
        {issuedCertificates.length === 0 ? (
          <p className="text-gray-500 text-center py-8">No certificates issued yet</p>
        ) : (
          <div className="space-y-3 max-h-96 overflow-y-auto">
            {issuedCertificates.slice(0, 10).map(cert => (
              <div key={cert._id} className="flex items-center gap-4 p-4 bg-gray-50 rounded-lg">
                <FaQrcode className="text-2xl text-blue-600" />
                <div className="flex-1">
                  <p className="font-medium text-gray-900">{cert.title}</p>
                  <p className="text-sm text-gray-600">
                    {cert.student?.name} • {cert.certificateNumber}
                  </p>
                  <p className="text-xs text-gray-400">
                    Issued: {new Date(cert.issuedDate).toLocaleDateString()}
                  </p>
                </div>
                <a
                  href={cert.verificationUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1 text-sm bg-blue-100 text-blue-600 rounded hover:bg-blue-200"
                >
                  Verify
                </a>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
