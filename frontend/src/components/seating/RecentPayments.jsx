import React, { useEffect, useState } from 'react';
import client from '../../api/client';
import { motion, AnimatePresence } from 'framer-motion';
import { Download, Search, RefreshCcw, Receipt } from 'lucide-react';

export default function RecentPayments() {

  const [loading, setLoading] = useState(true);
  const [payments, setPayments] = useState([]);
  const [filtered, setFiltered] = useState([]);

  const [search, setSearch] = useState('');
  const [range, setRange] = useState('week');

  // PAGINATION
  const [page, setPage] = useState(1);
  const limit = 8;

  // LOAD RECENT PAYMENTS
  useEffect(() => {
    let mounted = true;
    client.get('/api/exam/payments/recent')
      .then(r => {
        if (mounted) {
          setPayments(r.data || []);
          setFiltered(r.data || []);
        }
      })
      .catch(() => setPayments([]))
      .finally(() => mounted && setLoading(false));

    return () => (mounted = false);
  }, []);

  // FILTERING
  useEffect(() => {
    let data = [...payments];

    // by search
    if (search) {
      const q = search.toLowerCase();
      data = data.filter(p =>
        (p.studentName || '').toLowerCase().includes(q) ||
        (p.roll || '').toLowerCase().includes(q) ||
        (p.examTitle || '').toLowerCase().includes(q)
      );
    }

    // by time range
    const now = Date.now();
    const ranges = {
      today: 1,
      week: 7,
      month: 30
    };
    const days = ranges[range] || 7;

    data = data.filter(p => {
      const d = new Date(p.createdAt).getTime();
      return (now - d) <= days * 24 * 60 * 60 * 1000;
    });

    setFiltered(data);
    setPage(1);

  }, [search, range, payments]);

  // PAGE ITEMS
  const start = (page - 1) * limit;
  const display = filtered.slice(start, start + limit);
  const totalPages = Math.ceil(filtered.length / limit);

  // EXPORT CSV
  const exportCSV = () => {
    const headers = ['Student', 'Roll', 'Exam', 'Amount', 'Date'];
    const rows = filtered.map(p => [
      p.studentName,
      p.roll,
      p.examTitle,
      p.amount / 100,
      new Date(p.createdAt).toLocaleString()
    ]);

    const csv = [headers, ...rows].map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });

    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'payments.csv';
    a.click();
  };

  return (
    <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-6 space-y-4">

      {/* HEADER */}
      <div className="flex items-center justify-between">
        <div className="flex gap-2 items-center">
          <Receipt className="w-6 h-6 text-emerald-700" />
          <h4 className="text-lg font-semibold text-gray-800">Recent Payments</h4>
        </div>

        <button
          onClick={exportCSV}
          className="px-3 py-2 bg-gray-700 text-white rounded-lg flex gap-1 items-center"
        >
          <Download className="w-4 h-4" /> CSV
        </button>
      </div>

      {/* SEARCH + FILTER */}
      <div className="flex flex-wrap gap-3 items-center">
        {/* SEARCH */}
        <div className="flex items-center border rounded-lg px-2 flex-1 max-w-xs">
          <Search className="w-4 h-4 text-gray-500" />
          <input
            placeholder="Search name, roll, exam"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="p-2 flex-1 outline-none"
          />
        </div>

        {/* RANGE FILTER */}
        <select
          className="border rounded-lg p-2"
          value={range}
          onChange={(e) => setRange(e.target.value)}
        >
          <option value="today">Today</option>
          <option value="week">Last 7 Days</option>
          <option value="month">Last 30 Days</option>
        </select>

        {/* REFRESH */}
        <button
          onClick={() => window.location.reload()}
          className="px-3 py-2 bg-gray-100 rounded-lg hover:bg-gray-200"
        >
          <RefreshCcw className="w-4 h-4 text-gray-600" />
        </button>
      </div>

      {/* LIST */}
      <div className="mt-2 space-y-2">

        {loading && (
          <div className="h-20 bg-gray-100 animate-pulse rounded" />
        )}

        {!loading && display.length === 0 && (
          <div className="text-sm text-gray-500">No payments in selected range</div>
        )}

        <AnimatePresence>
          {display.map((p) => (
            <motion.div
              key={p._id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="p-3 border border-gray-100 rounded-xl flex justify-between items-center hover:bg-gray-50"
            >
              <div>
                <div className="text-sm font-semibold text-gray-800">
                  {p.studentName}
                </div>
                <div className="text-xs text-gray-500">
                  {p.roll} – {p.examTitle}
                </div>
                <div className="text-xs text-gray-400">
                  {new Date(p.createdAt).toLocaleString()}
                </div>
              </div>

              <div className="text-sm font-semibold text-emerald-700">
                ₹{(p.amount / 100).toFixed(0)}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* PAGINATION */}
      {totalPages > 1 && (
        <div className="flex justify-center gap-2 mt-2">
          <button
            disabled={page <= 1}
            onClick={() => setPage(page - 1)}
            className="px-2 py-1 border rounded disabled:opacity-50"
          >
            Prev
          </button>

          <div className="px-2 py-1 text-sm">
            Page {page} of {totalPages}
          </div>

          <button
            disabled={page >= totalPages}
            onClick={() => setPage(page + 1)}
            className="px-2 py-1 border rounded disabled:opacity-50"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
