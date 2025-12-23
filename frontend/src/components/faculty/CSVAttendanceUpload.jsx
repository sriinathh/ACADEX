import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FaUpload, FaFileAlt, FaTimes, FaCheck, FaExclamationTriangle, FaDownload } from 'react-icons/fa';
import { facultyAPI } from '../../api/facultyApi';

export default function CSVAttendanceUpload({ courses, onSuccess }) {
  const [selectedCourse, setSelectedCourse] = useState('');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const fileInputRef = useRef(null);

  // Handle file selection
  const handleFileSelect = (e) => {
    const selectedFile = e.target.files[0];
    if (!selectedFile) return;

    if (!selectedFile.name.endsWith('.csv')) {
      setError('Please select a CSV file');
      return;
    }

    setFile(selectedFile);
    setError(null);
    setResult(null);

    // Parse CSV for preview
    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target.result;
      const lines = text.split('\n').filter(line => line.trim());
      const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
      
      const data = [];
      for (let i = 1; i < Math.min(lines.length, 6); i++) {
        const values = lines[i].split(',').map(v => v.trim());
        const row = {};
        headers.forEach((header, idx) => {
          row[header] = values[idx] || '';
        });
        data.push(row);
      }
      
      setPreview(data);
    };
    reader.readAsText(selectedFile);
  };

  // Handle upload
  const handleUpload = async () => {
    if (!selectedCourse || !file) {
      setError('Please select a course and upload a CSV file');
      return;
    }

    setUploading(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('courseId', selectedCourse);
      formData.append('date', selectedDate);

      const response = await facultyAPI.uploadAttendanceCSV(formData);
      setResult(response.data);
      setFile(null);
      setPreview([]);
      if (onSuccess) onSuccess(response.data);
    } catch (err) {
      console.error('Upload error:', err);
      setError(err.response?.data?.error || 'Failed to upload attendance');
    } finally {
      setUploading(false);
    }
  };

  // Download sample CSV
  const downloadSampleCSV = () => {
    const sampleData = `rollNumber,date,status
21CS001,${selectedDate},Present
21CS002,${selectedDate},Absent
21CS003,${selectedDate},Late
21CS004,${selectedDate},Present
21CS005,${selectedDate},Excused`;
    
    const blob = new Blob([sampleData], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'attendance_sample.csv';
    a.click();
    window.URL.revokeObjectURL(url);
  };

  return (
    <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">Upload Attendance via CSV</h3>
          <p className="text-sm text-gray-500 mt-1">Upload a CSV file to mark attendance for multiple students</p>
        </div>
        <button
          onClick={downloadSampleCSV}
          className="flex items-center gap-2 px-3 py-2 text-sm bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
        >
          <FaDownload /> Sample CSV
        </button>
      </div>

      {/* Course & Date Selection */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Select Course *</label>
          <select
            value={selectedCourse}
            onChange={(e) => setSelectedCourse(e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="">Choose a course...</option>
            {courses.map(course => (
              <option key={course._id} value={course._id}>
                {course.title || course.name} - {course.branch}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Date *</label>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
      </div>

      {/* File Upload Area */}
      <div
        onClick={() => fileInputRef.current?.click()}
        className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all ${
          file ? 'border-green-400 bg-green-50' : 'border-gray-300 hover:border-blue-400 hover:bg-blue-50'
        }`}
      >
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileSelect}
          accept=".csv"
          className="hidden"
        />
        
        {file ? (
          <div className="flex items-center justify-center gap-3">
            <FaFileAlt className="text-3xl text-green-600" />
            <div className="text-left">
              <p className="font-medium text-gray-900">{file.name}</p>
              <p className="text-sm text-gray-500">{(file.size / 1024).toFixed(2)} KB</p>
            </div>
            <button
              onClick={(e) => { e.stopPropagation(); setFile(null); setPreview([]); }}
              className="ml-4 p-2 text-red-500 hover:bg-red-100 rounded-full"
            >
              <FaTimes />
            </button>
          </div>
        ) : (
          <>
            <FaUpload className="text-4xl text-gray-400 mx-auto mb-3" />
            <p className="text-gray-600">Click to upload or drag and drop</p>
            <p className="text-sm text-gray-400 mt-1">CSV files only (max 5MB)</p>
          </>
        )}
      </div>

      {/* CSV Format Info */}
      <div className="mt-4 p-4 bg-blue-50 rounded-lg">
        <h4 className="text-sm font-semibold text-blue-800 mb-2">CSV Format Required:</h4>
        <code className="text-xs text-blue-700 block">
          rollNumber,date,status<br/>
          21CS001,2025-01-10,Present<br/>
          21CS002,2025-01-10,Absent
        </code>
        <p className="text-xs text-blue-600 mt-2">
          Status values: Present, Absent, Late, Excused
        </p>
      </div>

      {/* Preview */}
      <AnimatePresence>
        {preview.length > 0 && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="mt-4 overflow-hidden"
          >
            <h4 className="text-sm font-semibold text-gray-700 mb-2">Preview (first 5 rows):</h4>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-100">
                  <tr>
                    {Object.keys(preview[0] || {}).map(header => (
                      <th key={header} className="px-3 py-2 text-left text-gray-700 capitalize">{header}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {preview.map((row, idx) => (
                    <tr key={idx} className="border-b border-gray-100">
                      {Object.values(row).map((val, i) => (
                        <td key={i} className="px-3 py-2 text-gray-600">{val}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Error Message */}
      {error && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg flex items-center gap-3"
        >
          <FaExclamationTriangle className="text-red-500" />
          <p className="text-red-700">{error}</p>
        </motion.div>
      )}

      {/* Success Result */}
      {result && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="mt-4 p-4 bg-green-50 border border-green-200 rounded-lg"
        >
          <div className="flex items-center gap-3 mb-3">
            <FaCheck className="text-green-500 text-xl" />
            <h4 className="font-semibold text-green-800">Upload Successful!</h4>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div className="bg-white p-3 rounded-lg text-center">
              <p className="text-gray-500">Processed</p>
              <p className="text-2xl font-bold text-green-600">{result.processed}</p>
            </div>
            <div className="bg-white p-3 rounded-lg text-center">
              <p className="text-gray-500">Present</p>
              <p className="text-2xl font-bold text-blue-600">{result.attendance?.presentCount || 0}</p>
            </div>
            <div className="bg-white p-3 rounded-lg text-center">
              <p className="text-gray-500">Absent</p>
              <p className="text-2xl font-bold text-red-600">{result.attendance?.absentCount || 0}</p>
            </div>
            <div className="bg-white p-3 rounded-lg text-center">
              <p className="text-gray-500">Errors</p>
              <p className="text-2xl font-bold text-orange-600">{result.errors}</p>
            </div>
          </div>
          {result.errors > 0 && result.details?.errors?.length > 0 && (
            <div className="mt-3 p-3 bg-orange-50 rounded-lg">
              <p className="text-sm font-medium text-orange-800 mb-2">Errors:</p>
              <ul className="text-xs text-orange-700 space-y-1">
                {result.details.errors.slice(0, 5).map((err, idx) => (
                  <li key={idx}>• {err.rollNo || 'Unknown'}: {err.error}</li>
                ))}
              </ul>
            </div>
          )}
        </motion.div>
      )}

      {/* Upload Button */}
      <div className="mt-6 flex justify-end">
        <button
          onClick={handleUpload}
          disabled={!selectedCourse || !file || uploading}
          className={`px-6 py-3 rounded-lg font-medium flex items-center gap-2 transition-all ${
            !selectedCourse || !file || uploading
              ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
              : 'bg-blue-600 text-white hover:bg-blue-700'
          }`}
        >
          {uploading ? (
            <>
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              Uploading...
            </>
          ) : (
            <>
              <FaUpload /> Upload Attendance
            </>
          )}
        </button>
      </div>
    </div>
  );
}
