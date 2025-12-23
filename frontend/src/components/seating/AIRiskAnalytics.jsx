import React, { useState, useEffect } from 'react';
import client from '../../api/client';
import { BarChart3, Upload, RefreshCcw, Download } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { motion } from 'framer-motion';

export default function AIRiskAnalytics() {

  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);

  const toast = useToast();

  // 🔥 Run Prediction
  const runPrediction = async () => {
    setLoading(true);
    try {
      const res = await client.post('/api/exam/ai/predict', {});
      setResult(res.data);
    } catch (err) {
      console.error(err);
      toast.error('AI prediction failed');
    }
    setLoading(false);
  };

  // 🔥 Upload CSV for Training UCI Dataset
  const uploadCSV = async () => {
    if (!file) return toast.error('Select a CSV file first');

    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await client.post('/api/exam/ai/import', fd, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      toast.success(res.data.message || 'Dataset imported');
    } catch (e) {
      toast.error('Upload failed');
    }
    setUploading(false);
  };

  // 🎨 Helper: risk color badge
  const riskBadge = (risk) => {
    const color = {
      HIGH: 'bg-red-100 text-red-600',
      MEDIUM: 'bg-amber-100 text-amber-700',
      LOW: 'bg-green-100 text-green-700'
    }[risk] || 'bg-gray-100 text-gray-600';

    return (
      <span className={`px-3 py-1 rounded-full text-xs font-semibold ${color}`}>
        {risk || 'N/A'}
      </span>
    );
  };

  return (
    <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-6 space-y-5">

      {/* HEADER */}
      <div className="flex items-center justify-between">
        <h4 className="text-lg font-semibold text-gray-800 flex gap-2">
          <BarChart3 className="w-5 h-5 text-blue-600" />
          AI Risk Analytics
        </h4>
        <motion.button
          whileHover={{ scale: 1.05 }}
          onClick={runPrediction}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg"
        >
          Run Prediction
        </motion.button>
      </div>

      {/* UPLOAD */}
      <div className="border border-gray-200 rounded-xl p-4 bg-gray-50">
        <div className="text-sm text-gray-700 mb-2 font-semibold">
          Import UCI Student Performance Dataset (CSV)
        </div>

        <div className="flex gap-3 items-center">
          <input
            type="file"
            accept=".csv"
            onChange={(e) => setFile(e.target.files[0])}
            className="text-sm"
          />
          <motion.button
            whileHover={{ scale: 1.05 }}
            onClick={uploadCSV}
            disabled={uploading}
            className="px-3 py-2 bg-emerald-600 text-white rounded-lg flex gap-1 items-center"
          >
            <Upload className="w-4 h-4" /> Upload
          </motion.button>
        </div>

      </div>

      {/* RESULT */}
      <div className="mt-3">

        {loading && (
          <div className="h-32 bg-gray-100 rounded animate-pulse" />
        )}

        {!loading && result && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-3"
          >
            {/* RISK BADGE */}
            <div className="flex items-center gap-3">
              <div className="text-sm text-gray-500">Predicted Risk:</div>
              {riskBadge(result.risk)}
            </div>

            {/* AVERAGE SCORE */}
            <div className="text-sm text-gray-700">
              Predicted Avg Score:
              <span className="font-bold text-gray-900 ml-2">
                {result.avgScore ?? '-'}
              </span>
            </div>

            {/* MINI BAR CHART */}
            {result.scores && Array.isArray(result.scores) && result.scores.length > 0 && (
              <div className="bg-gray-50 rounded-xl p-3 border border-gray-200">
                <div className="text-sm font-semibold text-gray-700 mb-2">
                  Score Distribution (G1/G2/G3)
                </div>
                <div className="flex items-end gap-2 h-24">
                  {result.scores.map((v, i) => (
                    <div
                      key={i}
                      className="bg-blue-500 w-4"
                      style={{ height: `${v * 8}px` }}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* RECOMMENDATIONS */}
            <div className="mt-2">
              <div className="text-sm font-semibold text-gray-700 mb-1">
                Recommendations:
              </div>
              <ul className="list-disc ml-5 text-sm text-gray-700 space-y-1">
                {(result.recommendations || []).map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>
            </div>

            {/* BUTTONS */}
            <div className="flex justify-end gap-3 mt-4">
              <button
                onClick={() => client.get('/api/exam/ai/export')}
                className="px-4 py-2 bg-gray-700 text-white rounded-lg flex gap-2 items-center"
              >
                <Download className="w-4 h-4" /> Export Report
              </button>
            </div>
          </motion.div>
        )}

        {!loading && !result && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-sm text-gray-600"
          >
            Run UCI-based AI prediction to see student risk analytics.
          </motion.div>
        )}
      </div>
    </div>
  );
}
