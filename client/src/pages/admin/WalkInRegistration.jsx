import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Printer, CheckCircle } from 'lucide-react';
import QueueForm from '../../components/QueueForm';

export default function WalkInRegistration() {
  const [createdTicket, setCreatedTicket] = useState(null);

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-sm">
        <h1 className="text-2xl font-black text-slate-900">Pendaftaran Pasien Walk-In</h1>
        <p className="text-xs text-slate-500 mt-1">
          Pendaftaran langsung di resepsionis klinik. Pasien otomatis berstatus <strong>CHECKED_IN</strong>.
        </p>
      </div>

      {createdTicket && (
        <div className="bg-white rounded-3xl border-2 border-emerald-400 p-6 shadow-xl space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-emerald-100 text-emerald-600 rounded-xl">
                <CheckCircle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-extrabold text-slate-900 text-base">Tiket Berhasil Diterbitkan!</h3>
                <p className="text-xs text-slate-500">Pasien sudah masuk ke dalam daftar antrean aktif.</p>
              </div>
            </div>
            <button
              onClick={() => window.print()}
              className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-sm"
            >
              <Printer className="w-4 h-4" /> Cetak Tiket
            </button>
          </div>

          <div id="printable-ticket" className="p-4 bg-slate-50 rounded-2xl border border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <span className="text-[10px] font-bold uppercase text-slate-400">Nomor Antrean</span>
              <div className="text-5xl font-black font-mono text-primary-600">{createdTicket.ticketNumber}</div>
              <p className="text-sm font-bold text-slate-800 mt-1">{createdTicket.patient?.name}</p>
              <p className="text-xs text-slate-500">
                {createdTicket.polyclinic?.name} &bull; {createdTicket.doctor?.user?.name}
              </p>
            </div>
            <div className="p-2 bg-white rounded-xl border border-slate-200">
              <QRCodeSVG value={createdTicket.bookingCode} size={110} />
            </div>
          </div>
        </div>
      )}

      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden">
        <QueueForm mode="walkin" onSuccess={setCreatedTicket} />
      </div>
    </div>
  );
}
