import React from 'react';

const Toast = ({ t, onClose }) => {
  const base = 'max-w-sm w-full shadow-lg rounded-lg pointer-events-auto flex ring-1 ring-black ring-opacity-5';
  const typeClasses = t.type === 'success' ? 'bg-emerald-50 text-emerald-800' : t.type === 'error' ? 'bg-red-50 text-red-800' : 'bg-slate-50 text-slate-800';
  return (
    <div className={`${base} ${typeClasses} p-3 mb-2`}>
      <div className="flex-1 text-sm">{t.message}</div>
      <button onClick={() => onClose(t.id)} className="ml-3 text-xs font-semibold">Close</button>
    </div>
  );
};

export default function ToastContainer({ toasts = [], onClose = () => {} }) {
  return (
    <div aria-live="assertive" className="fixed inset-0 flex items-end px-4 py-6 pointer-events-none sm:p-6 z-50">
      <div className="w-full flex flex-col items-end">
        {toasts.map((t) => (
          <Toast key={t.id} t={t} onClose={onClose} />
        ))}
      </div>
    </div>
  );
}
