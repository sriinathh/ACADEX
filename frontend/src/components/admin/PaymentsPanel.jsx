// src/components/admin/PaymentsPanel.jsx
import React, { useEffect, useMemo, useState } from "react";
import client from "../../api/client";

/**
 * PaymentsPanel
 *
 * Expected backend endpoint:
 * GET /api/admin/payments
 *  query params: q, status, method, type, from, to
 *
 * Sample payment object:
 * {
 *   _id: "PAY-001",
 *   studentId: "STU123",
 *   studentName: "Srinath",
 *   studentEmail: "sri@example.com",
 *   rollNo: "21CSE1234",
 *
 *   amount: 50000,           // in paise or rupees (your choice; here we assume rupees)
 *   currency: "INR",
 *   status: "success" | "pending" | "failed" | "refunded",
 *   method: "upi" | "card" | "netbanking" | "cash",
 *   type: "exam-fee" | "hostel-fee" | "library-fine" | "other",
 *
 *   examId: "EX-001",
 *   examName: "CSE 3-1 Mid 1",
 *
 *   transactionId: "RAZORPAY_TXN_ID",
 *   gateway: "Razorpay",
 *   createdAt: "2025-12-02T10:05:00Z",
 *   updatedAt: "2025-12-02T10:06:00Z",
 *
 *   verified: boolean,
 *   notes: "Some admin note",
 *   meta: { ... }
 * }
 */

const STATUS_FILTERS = [
  { key: "all", label: "All Status" },
  { key: "success", label: "Success" },
  { key: "pending", label: "Pending" },
  { key: "failed", label: "Failed" },
  { key: "refunded", label: "Refunded" },
];

const METHOD_FILTERS = [
  { key: "all", label: "All Methods" },
  { key: "upi", label: "UPI" },
  { key: "card", label: "Card" },
  { key: "netbanking", label: "Net Banking" },
  { key: "cash", label: "Cash" },
];

const TYPE_FILTERS = [
  { key: "all", label: "All Types" },
  { key: "exam-fee", label: "Exam Fee" },
  { key: "hostel-fee", label: "Hostel Fee" },
  { key: "library-fine", label: "Library Fine" },
  { key: "other", label: "Other" },
];

const SORT_OPTIONS = [
  { key: "date_new", label: "Latest First" },
  { key: "date_old", label: "Oldest First" },
  { key: "amount_high", label: "Amount (High → Low)" },
  { key: "amount_low", label: "Amount (Low → High)" },
];

// simple highlight for search matches
function Highlight({ text, query }) {
  if (!query) return text;
  if (!text) return "";
  const lower = text.toLowerCase();
  const q = query.toLowerCase();
  const index = lower.indexOf(q);
  if (index === -1) return text;
  return (
    <>
      {text.slice(0, index)}
      <span className="bg-yellow-200">
        {text.slice(index, index + q.length)}
      </span>
      {text.slice(index + q.length)}
    </>
  );
}

// currency display (INR)
function formatAmount(amount) {
  if (amount == null) return "₹0";
  // assume amount is rupees already; adjust if you're storing paise
  return "₹" + Number(amount).toLocaleString("en-IN");
}

// Stat card
function StatCard({ label, value, sub, accent }) {
  const cls =
    accent === "green"
      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
      : accent === "blue"
      ? "bg-indigo-50 text-indigo-700 border-indigo-200"
      : accent === "amber"
      ? "bg-amber-50 text-amber-700 border-amber-200"
      : accent === "rose"
      ? "bg-rose-50 text-rose-700 border-rose-200"
      : "bg-slate-50 text-slate-600 border-slate-200";

  return (
    <div className={`px-4 py-3 rounded-2xl border text-xs ${cls}`}>
      <div className="text-[11px] font-medium">{label}</div>
      <div className="text-lg font-bold mt-1">{value}</div>
      {sub && <div className="text-[10px] text-slate-500 mt-0.5">{sub}</div>}
    </div>
  );
}

// Slide-over details for a single payment
function PaymentDetailsSlideOver({ payment, onClose, onMarkVerified, onMarkRefund }) {
  if (!payment) return null;

  const createdStr = payment.createdAt
    ? new Date(payment.createdAt).toLocaleString()
    : "—";
  const updatedStr = payment.updatedAt
    ? new Date(payment.updatedAt).toLocaleString()
    : "—";

  const statusBadge =
    payment.status === "success"
      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
      : payment.status === "pending"
      ? "bg-amber-50 text-amber-700 border-amber-200"
      : payment.status === "failed"
      ? "bg-rose-50 text-rose-700 border-rose-200"
      : "bg-slate-100 text-slate-700 border-slate-200";

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex justify-end z-50">
      <div className="w-full max-w-lg h-full bg-white border-l border-slate-200 shadow-2xl animate-slideLeft flex flex-col">
        {/* HEADER */}
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold text-slate-800">
              Payment Details
            </h3>
            <p className="text-xs text-slate-500">
              Transaction: {payment.transactionId || payment._id}
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 text-xl"
          >
            ✕
          </button>
        </div>

        {/* BODY */}
        <div className="p-6 overflow-y-auto space-y-5 text-sm">
          {/* Student Info */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-slate-200 flex items-center justify-center text-xs font-semibold text-slate-700">
              {(payment.studentName || "U").charAt(0)}
            </div>
            <div>
              <div className="text-sm font-semibold text-slate-900">
                {payment.studentName || "Unknown student"}
              </div>
              <div className="text-xs text-slate-500">
                {payment.studentEmail}
              </div>
              {payment.rollNo && (
                <div className="text-[11px] text-slate-500">
                  Roll: {payment.rollNo}
                </div>
              )}
            </div>
          </div>

          {/* Status & Amount */}
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="border border-slate-200 rounded-xl p-3 space-y-2">
              <div className="text-[11px] text-slate-500">Status</div>
              <span
                className={`inline-flex px-2 py-1 rounded-full border text-[11px] capitalize ${statusBadge}`}
              >
                {payment.status}
              </span>
              <div className="text-[11px] text-slate-500 mt-2">
                Verified:{" "}
                <span className="font-semibold text-slate-800">
                  {payment.verified ? "Yes" : "No"}
                </span>
              </div>
            </div>
            <div className="border border-slate-200 rounded-xl p-3 space-y-1">
              <div className="text-[11px] text-slate-500">Amount</div>
              <div className="text-lg font-bold text-slate-900">
                {formatAmount(payment.amount)}
              </div>
              <div className="text-[11px] text-slate-500">
                Method:{" "}
                <span className="font-semibold capitalize">
                  {payment.method}
                </span>
              </div>
              <div className="text-[11px] text-slate-500">
                Type:{" "}
                <span className="font-semibold capitalize">
                  {payment.type}
                </span>
              </div>
            </div>
          </div>

          {/* Exam / Context */}
          <div className="border border-slate-200 rounded-xl p-3 text-xs space-y-1">
            <div className="text-[11px] text-slate-500 mb-1">Context</div>
            {payment.examName ? (
              <>
                <div>
                  <span className="font-semibold">Exam:</span>{" "}
                  {payment.examName}
                </div>
                {payment.examId && (
                  <div className="text-[11px] text-slate-500">
                    ID: {payment.examId}
                  </div>
                )}
              </>
            ) : (
              <div>No exam context (other payment type).</div>
            )}
            {payment.gateway && (
              <div>
                <span className="font-semibold">Gateway:</span>{" "}
                {payment.gateway}
              </div>
            )}
          </div>

          {/* Timeline */}
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="border border-slate-200 rounded-xl p-3">
              <div className="text-[11px] text-slate-500">Created At</div>
              <div className="text-slate-800 font-semibold mt-1">
                {createdStr}
              </div>
            </div>
            <div className="border border-slate-200 rounded-xl p-3">
              <div className="text-[11px] text-slate-500">Last Updated</div>
              <div className="text-slate-800 font-semibold mt-1">
                {updatedStr}
              </div>
            </div>
          </div>

          {/* Notes */}
          <div className="border border-slate-200 rounded-xl p-3 text-xs">
            <div className="text-[11px] text-slate-500 mb-1">Notes</div>
            <div className="text-slate-800 whitespace-pre-line">
              {payment.notes || "No notes added."}
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-wrap items-center justify-between gap-2 mt-4">
            <button
              onClick={() => onMarkVerified(payment._id)}
              className="px-3 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
            >
              Mark as Verified
            </button>
            {payment.status === "success" && (
              <button
                onClick={() => onMarkRefund(payment._id)}
                className="px-3 py-2 rounded-xl bg-rose-50 text-rose-700 text-xs border border-rose-200 hover:bg-rose-100"
              >
                Mark Refund / Issue
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ========================= MAIN PANEL =========================
export default function PaymentsPanel({ poll, pollInterval, query, adminId }) {
  const [payments, setPayments] = useState([]);
  const [filtered, setFiltered] = useState([]);

  const [status, setStatus] = useState("all");
  const [method, setMethod] = useState("all");
  const [type, setType] = useState("all");
  const [sort, setSort] = useState("date_new");

  const [amountMin, setAmountMin] = useState("");
  const [amountMax, setAmountMax] = useState("");

  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const [page, setPage] = useState(1);
  const pageSize = 10;

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [slidePayment, setSlidePayment] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);

  // Fetch payments from API
  const fetchPayments = async () => {
    setLoading(true);
    setError("");

    try {
      const res = await client.get("/api/admin/payments", {
        params: {
          q: query || "",
          status: status === "all" ? undefined : status,
          method: method === "all" ? undefined : method,
          type: type === "all" ? undefined : type,
          from: dateFrom || undefined,
          to: dateTo || undefined,
        },
      });
      setPayments(res.data || []);
      setLastUpdated(new Date().toISOString());
    } catch (err) {
      console.error("Failed to load payments", err);
      setError("Failed to load payments.");
    } finally {
      setLoading(false);
    }
  };

  // Initial + filter change
  useEffect(() => {
    fetchPayments();
  }, [query, status, method, type, dateFrom, dateTo]);

  // Polling
  useEffect(() => {
    if (!poll) return;
    const id = setInterval(fetchPayments, pollInterval);
    return () => clearInterval(id);
  }, [poll, pollInterval, query, status, method, type, dateFrom, dateTo]);

  // Filter by amount & sort
  useEffect(() => {
    let list = [...payments];

    const min = amountMin ? Number(amountMin) : null;
    const max = amountMax ? Number(amountMax) : null;

    if (!isNaN(min) && min !== null) {
      list = list.filter((p) => Number(p.amount || 0) >= min);
    }
    if (!isNaN(max) && max !== null) {
      list = list.filter((p) => Number(p.amount || 0) <= max);
    }

    list.sort((a, b) => {
      if (sort === "date_new") {
        return new Date(b.createdAt) - new Date(a.createdAt);
      }
      if (sort === "date_old") {
        return new Date(a.createdAt) - new Date(b.createdAt);
      }
      if (sort === "amount_high") {
        return Number(b.amount || 0) - Number(a.amount || 0);
      }
      if (sort === "amount_low") {
        return Number(a.amount || 0) - Number(b.amount || 0);
      }
      return 0;
    });

    setFiltered(list);
  }, [payments, amountMin, amountMax, sort]);

  const totalPages = Math.ceil(filtered.length / pageSize);
  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  const formattedLastUpdated = useMemo(() => {
    if (!lastUpdated) return "Never";
    try {
      return new Date(lastUpdated).toLocaleTimeString();
    } catch {
      return "Unknown";
    }
  }, [lastUpdated]);

  // Summary statistics
  const stats = useMemo(() => {
    let totalAmount = 0;
    let todayAmount = 0;
    let pendingCount = 0;
    let failedCount = 0;

    const todayStr = new Date().toISOString().slice(0, 10);

    filtered.forEach((p) => {
      const amt = Number(p.amount || 0);
      if (p.status === "success") {
        totalAmount += amt;
        const createdDateStr = p.createdAt
          ? new Date(p.createdAt).toISOString().slice(0, 10)
          : "";
        if (createdDateStr === todayStr) {
          todayAmount += amt;
        }
      }
      if (p.status === "pending") pendingCount++;
      if (p.status === "failed") failedCount++;
    });

    return { totalAmount, todayAmount, pendingCount, failedCount };
  }, [filtered]);

  // Actions
  const handleMarkVerified = async (id) => {
    try {
      await client.put(`/api/admin/payments/${id}/verify`, { adminId });
      fetchPayments();
    } catch (err) {
      console.error(err);
      alert("Failed to mark payment as verified");
    }
  };

  const handleMarkRefundIssue = async (id) => {
    try {
      await client.put(`/api/admin/payments/${id}/refund-issue`, { adminId });
      fetchPayments();
    } catch (err) {
      console.error(err);
      alert("Failed to update refund status");
    }
  };

  const handleExportCSV = () => {
    if (!filtered.length) return;

    const header =
      "Student Name,Email,Roll No,Amount,Status,Method,Type,Transaction ID,Created At\n";

    const rows = filtered
      .map((p) => {
        const arr = [
          `"${p.studentName || ""}"`,
          `"${p.studentEmail || ""}"`,
          `"${p.rollNo || ""}"`,
          `${p.amount || 0}`,
          `"${p.status || ""}"`,
          `"${p.method || ""}"`,
          `"${p.type || ""}"`,
          `"${p.transactionId || p._id}"`,
          `"${p.createdAt ? new Date(p.createdAt).toLocaleString() : ""}"`,
        ];
        return arr.join(",");
      })
      .join("\n");

    const blob = new Blob([header + rows], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "payments.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  // Row component
  const PaymentRow = ({ p }) => {
    const statusBadge =
      p.status === "success"
        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
        : p.status === "pending"
        ? "bg-amber-50 text-amber-700 border-amber-200"
        : p.status === "failed"
        ? "bg-rose-50 text-rose-700 border-rose-200"
        : "bg-slate-100 text-slate-700 border-slate-200";

    const createdStr = p.createdAt
      ? new Date(p.createdAt).toLocaleString()
      : "—";

    return (
      <div
        className="grid grid-cols-12 px-4 py-2 text-[11px] border-b border-slate-50 hover:bg-slate-50 cursor-pointer"
        onClick={() => setSlidePayment(p)}
      >
        {/* Student */}
        <div className="col-span-4 flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center text-xs font-semibold text-slate-700">
            {(p.studentName || "U").charAt(0)}
          </div>
          <div className="flex flex-col">
            <span className="font-semibold text-slate-800">
              <Highlight text={p.studentName || "Unknown"} query={query} />
            </span>
            <span className="text-slate-500">
              <Highlight text={p.studentEmail || ""} query={query} />
            </span>
          </div>
        </div>

        {/* Amount */}
        <div className="col-span-2 text-slate-800 font-semibold">
          {formatAmount(p.amount)}
          <div className="text-[10px] text-slate-500 capitalize">
            {p.type.replace("-", " ")}
          </div>
        </div>

        {/* Status & Method */}
        <div className="col-span-2">
          <span
            className={`px-2 py-0.5 rounded-full border text-[10px] capitalize ${statusBadge}`}
          >
            {p.status}
          </span>
          <div className="text-[10px] text-slate-500 capitalize mt-1">
            {p.method}
          </div>
        </div>

        {/* Date */}
        <div className="col-span-2 text-slate-700">
          {createdStr}
        </div>

        {/* Actions */}
        <div
          className="col-span-2 text-right space-x-2"
          onClick={(e) => e.stopPropagation()}
        >
          {!p.verified && p.status === "success" && (
            <button
              onClick={() => handleMarkVerified(p._id)}
              className="text-emerald-600 hover:text-emerald-800 font-medium"
            >
              Verify
            </button>
          )}
          {p.status === "success" && (
            <button
              onClick={() => handleMarkRefundIssue(p._id)}
              className="text-rose-600 hover:text-rose-800 font-medium"
            >
              Refund/Issue
            </button>
          )}
        </div>
      </div>
    );
  };

  // RENDER
  return (
    <div className="space-y-5">
      {/* HEADER */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            Payments & Fees
          </h3>
          <p className="text-[11px] text-slate-500">
            Monitor exam fee collections, payment status and issues.
          </p>
        </div>
        <div className="flex items-center gap-2 text-[11px]">
          <span className="text-slate-500">
            Last update:{" "}
            <span className="font-semibold text-slate-800">
              {formattedLastUpdated}
            </span>
          </span>
          <button
            onClick={fetchPayments}
            className="px-2 py-1 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100"
          >
            Refresh
          </button>
        </div>
      </div>

      {/* SUMMARY */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCard
          label="Total Collected"
          value={formatAmount(stats.totalAmount)}
          sub="All time (success only)"
          accent="blue"
        />
        <StatCard
          label="Collected Today"
          value={formatAmount(stats.todayAmount)}
          sub="Today (success only)"
          accent="green"
        />
        <StatCard
          label="Pending Payments"
          value={stats.pendingCount}
          sub="Awaiting completion"
          accent="amber"
        />
        <StatCard
          label="Failed Payments"
          value={stats.failedCount}
          sub="Need attention/check logs"
          accent="rose"
        />
      </div>

      {/* FILTER BAR */}
      <div className="flex flex-wrap items-center gap-3 text-[11px]">
        <select
          value={status}
          onChange={(e) => {
            setPage(1);
            setStatus(e.target.value);
          }}
          className="px-3 py-1 border border-slate-200 rounded-xl bg-white"
        >
          {STATUS_FILTERS.map((s) => (
            <option key={s.key} value={s.key}>
              {s.label}
            </option>
          ))}
        </select>

        <select
          value={method}
          onChange={(e) => {
            setPage(1);
            setMethod(e.target.value);
          }}
          className="px-3 py-1 border border-slate-200 rounded-xl bg-white"
        >
          {METHOD_FILTERS.map((m) => (
            <option key={m.key} value={m.key}>
              {m.label}
            </option>
          ))}
        </select>

        <select
          value={type}
          onChange={(e) => {
            setPage(1);
            setType(e.target.value);
          }}
          className="px-3 py-1 border border-slate-200 rounded-xl bg-white"
        >
          {TYPE_FILTERS.map((t) => (
            <option key={t.key} value={t.key}>
              {t.label}
            </option>
          ))}
        </select>

        {/* Date range */}
        <div className="flex items-center gap-1 text-[10px]">
          <span className="text-slate-500">From:</span>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => {
              setPage(1);
              setDateFrom(e.target.value);
            }}
            className="border border-slate-200 rounded-lg px-2 py-1"
          />
          <span className="text-slate-500">To:</span>
          <input
            type="date"
            value={dateTo}
            onChange={(e) => {
              setPage(1);
              setDateTo(e.target.value);
            }}
            className="border border-slate-200 rounded-lg px-2 py-1"
          />
        </div>

        {/* Amount range */}
        <div className="flex items-center gap-1 text-[10px]">
          <span className="text-slate-500">Amount:</span>
          <input
            type="number"
            placeholder="min"
            value={amountMin}
            onChange={(e) => {
              setPage(1);
              setAmountMin(e.target.value);
            }}
            className="w-20 px-2 py-1 border border-slate-200 rounded-lg"
          />
          <span>-</span>
          <input
            type="number"
            placeholder="max"
            value={amountMax}
            onChange={(e) => {
              setPage(1);
              setAmountMax(e.target.value);
            }}
            className="w-20 px-2 py-1 border border-slate-200 rounded-lg"
          />
        </div>

        {/* Sort */}
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          className="px-3 py-1 border border-slate-200 rounded-xl bg-white"
        >
          {SORT_OPTIONS.map((s) => (
            <option key={s.key} value={s.key}>
              {s.label}
            </option>
          ))}
        </select>

        {/* Export */}
        <button
          onClick={handleExportCSV}
          className="ml-auto px-3 py-1 rounded-xl bg-slate-800 text-white hover:bg-slate-900"
        >
          Export CSV
        </button>
      </div>

      {/* ERROR */}
      {error && (
        <div className="text-xs px-3 py-2 rounded-xl bg-rose-50 text-rose-700 border border-rose-200">
          {error}
        </div>
      )}

      {/* TABLE */}
      <div className="border border-slate-200 rounded-2xl bg-white overflow-hidden">
        <div className="grid grid-cols-12 px-4 py-2 text-[10px] font-semibold text-slate-500 bg-slate-50 border-b border-slate-100">
          <div className="col-span-4">Student</div>
          <div className="col-span-2">Amount / Type</div>
          <div className="col-span-2">Status / Method</div>
          <div className="col-span-2">Created At</div>
          <div className="col-span-2 text-right">Actions</div>
        </div>

        {loading ? (
          <div className="p-4 text-center text-xs text-slate-500">
            Loading payments…
          </div>
        ) : paginated.length === 0 ? (
          <div className="p-4 text-center text-xs text-slate-500">
            No payments found for selected filters.
          </div>
        ) : (
          paginated.map((p) => <PaymentRow key={p._id} p={p} />)
        )}
      </div>

      {/* PAGINATION */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between text-[11px] mt-2">
          <button
            disabled={page === 1}
            onClick={() => setPage((prev) => prev - 1)}
            className="px-3 py-1 bg-slate-100 rounded-xl disabled:opacity-40"
          >
            Prev
          </button>
          <span className="text-slate-600">
            Page {page} of {totalPages}
          </span>
          <button
            disabled={page === totalPages}
            onClick={() => setPage((prev) => prev + 1)}
            className="px-3 py-1 bg-slate-100 rounded-xl disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}

      {/* SLIDE-OVER */}
      {slidePayment && (
        <PaymentDetailsSlideOver
          payment={slidePayment}
          onClose={() => setSlidePayment(null)}
          onMarkVerified={handleMarkVerified}
          onMarkRefund={handleMarkRefundIssue}
        />
      )}
    </div>
  );
}
