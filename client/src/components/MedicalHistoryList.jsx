import React from 'react';
import Badge from './Badge';
import { Clock, FileText, Pill } from 'lucide-react';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';

export default function MedicalHistoryList({ patient, compact = false }) {
  if (!patient) return null;
  const queues = patient.queues || [];

  return (
    <div id={compact ? undefined : 'printable-ticket'} className="space-y-4">
      {/* Profil Pasien */}
      <div className={`bg-white rounded-3xl border border-slate-200/80 shadow-sm ${compact ? 'p-4' : 'p-6'}`}>
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-3">
            {!compact && (
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-primary-600 to-clinic-blue text-white flex items-center justify-center font-black text-lg shadow-md">
                {patient.name.charAt(0)}
              </div>
            )}
            <div>
              <h2 className="text-lg font-black text-slate-900">{patient.name}</h2>
              <p className="text-xs text-slate-500 font-mono mt-0.5">
                NIK: {patient.nik} &bull; {patient.gender === 'L' ? 'Laki-laki' : 'Perempuan'}
              </p>
            </div>
          </div>

          <span className="px-3 py-1 rounded-full bg-primary-100 text-primary-700 text-xs font-bold font-mono">
            {queues.length} Kunjungan
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 text-xs text-slate-600">
          <div>
            <span className="text-slate-400 block font-semibold">Telepon / WA:</span>
            <span className="font-bold text-slate-800">{patient.phone || '-'}</span>
          </div>
          <div>
            <span className="text-slate-400 block font-semibold">Email:</span>
            <span className="font-bold text-slate-800">{patient.email || '-'}</span>
          </div>
          <div>
            <span className="text-slate-400 block font-semibold">Alamat:</span>
            <span className="font-bold text-slate-800">{patient.address || '-'}</span>
          </div>
        </div>
      </div>

      {/* Linimasa Riwayat */}
      <div className="space-y-3">
        {!compact && (
          <h3 className="text-sm font-black text-slate-800 flex items-center gap-2">
            <Clock className="w-4 h-4 text-primary-600" />
            Riwayat Kunjungan & Catatan Medis Dokter
          </h3>
        )}

        {queues.length === 0 ? (
          <div className="bg-white rounded-3xl p-8 text-center text-slate-400 border border-slate-200/80 text-xs">
            Belum ada catatan riwayat pemeriksaan untuk pasien ini.
          </div>
        ) : (
          <div className={`space-y-3 ${compact ? 'max-h-[55vh] overflow-y-auto pr-1' : ''}`}>
            {queues.map((q, idx) => (
              <div key={q.id} className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-sm space-y-3">
                <div className="flex flex-wrap justify-between items-start gap-2 border-b border-slate-100 pb-2.5">
                  <div className="flex items-center gap-2.5">
                    {!compact && (
                      <span className="w-7 h-7 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center font-bold text-xs">
                        #{queues.length - idx}
                      </span>
                    )}
                    <div>
                      <div className="font-bold text-slate-800 text-sm">
                        {q.polyclinic?.name}{' '}
                        <span className="text-xs text-primary-600 font-mono">({q.ticketNumber})</span>
                      </div>
                      <p className="text-xs text-slate-400">
                        {q.doctor?.user?.name} ({q.doctor?.roomNumber})
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <span className="text-xs font-semibold text-slate-500">
                      {format(new Date(q.queueDate), 'dd MMMM yyyy', { locale: id })}
                    </span>
                    <Badge status={q.status} />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                      <FileText className="w-3.5 h-3.5 text-primary-500" />
                      Keluhan Pasien
                    </span>
                    <p className="text-slate-700 leading-relaxed">{q.complaint || '-'}</p>
                  </div>

                  <div className="p-3 bg-emerald-50/70 rounded-xl border border-emerald-100 space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 flex items-center gap-1">
                      <Pill className="w-3.5 h-3.5 text-emerald-600" />
                      Diagnosis & Resep Dokter
                    </span>
                    <p className="text-emerald-950 font-medium leading-relaxed">
                      {q.diagnosisNotes || (
                        <span className="text-slate-400 italic">
                          {q.status === 'COMPLETED' ? 'Selesai tanpa catatan tambahan.' : 'Belum ada catatan diagnosis.'}
                        </span>
                      )}
                    </p>
                  </div>
                </div>

                <div className="pt-1 flex flex-wrap justify-between text-[11px] text-slate-400">
                  <span>Kode Booking: <strong className="font-mono text-slate-600">{q.bookingCode}</strong></span>
                  {q.startTime && q.endTime && (
                    <span>
                      Pelayanan:{' '}
                      <strong className="text-slate-600">
                        {format(new Date(q.startTime), 'HH:mm')} - {format(new Date(q.endTime), 'HH:mm')} WIB
                      </strong>
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
