import React from 'react';
import { useNavigate } from 'react-router-dom';
import QueueForm from '../../components/QueueForm';

export default function Booking() {
  const navigate = useNavigate();

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <div className="bg-white rounded-3xl shadow-sm border border-slate-200/80 overflow-hidden">
        <div className="bg-gradient-to-r from-primary-600 to-clinic-blue p-6 sm:p-8 text-white">
          <span className="px-3 py-1 rounded-full bg-white/20 text-xs font-semibold uppercase tracking-wider backdrop-blur-sm inline-block mb-3">
            Pendaftaran Mandiri Pasien
          </span>
          <h1 className="text-2xl sm:text-3xl font-black">Booking Antrean Online</h1>
          <p className="text-primary-100 text-sm mt-1">
            Isi formulir untuk mendapatkan nomor antrean digital dan perkiraan waktu konsultasi (Dynamic ETA).
          </p>
        </div>

        <QueueForm
          mode="online"
          onSuccess={(queue) => navigate(`/patient/ticket/${queue.bookingCode}`)}
        />
      </div>
    </div>
  );
}
