import React from 'react';

const STATUS_MAP = {
  PENDING: ['Menunggu Check-in', 'bg-amber-50 text-amber-700 border-amber-200', 'bg-amber-500'],
  CHECKED_IN: ['Menunggu Dipanggil', 'bg-blue-50 text-blue-700 border-blue-200', 'bg-blue-500 animate-pulse'],
  CALLING: ['Sedang Dipanggil', 'bg-indigo-50 text-indigo-700 border-indigo-200 ring-2 ring-indigo-300', 'bg-indigo-600 animate-ping'],
  IN_CONSULTATION: ['Dalam Pemeriksaan', 'bg-emerald-50 text-emerald-700 border-emerald-200', 'bg-emerald-500'],
  COMPLETED: ['Selesai', 'bg-slate-100 text-slate-700 border-slate-200', 'bg-slate-400'],
  SKIPPED: ['Dilewati', 'bg-rose-50 text-rose-700 border-rose-200', 'bg-rose-500'],
  CANCELLED: ['Dibatalkan', 'bg-gray-100 text-gray-500 border-gray-200', 'bg-gray-400'],
};

export default function Badge({ status, className = '' }) {
  const [label, bg, dot] = STATUS_MAP[status] || [status, 'bg-slate-100 text-slate-700 border-slate-200', 'bg-slate-400'];

  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${bg} ${className}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${dot}`} />
      {label}
    </span>
  );
}
