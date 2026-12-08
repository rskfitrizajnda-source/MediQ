import React, { useState } from 'react';
import { api } from '../../services/api';
import MedicalHistoryList from '../../components/MedicalHistoryList';
import { Search, Printer, AlertCircle } from 'lucide-react';

const DEMO_PATIENTS = [
  { label: 'Rian Hidayat (3171...0001)', nik: '3171012304950001' },
  { label: 'Dewi Lestari (3171...0002)', nik: '3171016508980002' },
  { label: 'Ahmad Fauzi (3171...0003)', nik: '3171011111900003' },
];

export default function PatientHistory() {
  const [nik, setNik] = useState('');
  const [patientData, setPatientData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSearch = async (targetNik = nik) => {
    if (!targetNik || targetNik.trim().length < 16) {
      setError('Masukkan 16 digit NIK KTP pasien.');
      return;
    }

    setLoading(true);
    setError(null);
    setPatientData(null);

    try {
      const res = await api.patients.getHistory(targetNik.trim());
      if (res.success && res.data) setPatientData(res.data);
      else setError('Data pasien tidak ditemukan.');
    } catch (err) {
      setError(err.message || 'Riwayat pasien tidak ditemukan.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <span className="px-3 py-1 rounded-full bg-primary-50 text-primary-700 text-xs font-bold uppercase tracking-wider inline-block mb-2">
              Rekam Medis & Riwayat Kunjungan
            </span>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900">Riwayat Berobat Pasien</h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Pantau riwayat kunjungan klinik, catatan diagnosis dokter, dan resep obat yang pernah diberikan.
            </p>
          </div>

          {patientData && (
            <button
              onClick={() => window.print()}
              className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-sm transition-colors"
            >
              <Printer className="w-4 h-4" /> Cetak Resume Riwayat
            </button>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSearch(nik);
          }}
          className="pt-2 flex flex-col sm:flex-row gap-2.5"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              maxLength={16}
              placeholder="Masukkan 16 digit NIK pasien (cth: 3171012304950001)..."
              value={nik}
              onChange={(e) => setNik(e.target.value.replace(/\D/g, ''))}
              className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 font-mono"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="px-6 py-3 bg-primary-600 hover:bg-primary-700 text-white font-bold rounded-xl text-sm transition-all shadow-md shadow-primary-500/20 disabled:opacity-50"
          >
            {loading ? 'Mencari...' : 'Cari Riwayat'}
          </button>
        </form>

        <div className="pt-2 border-t border-slate-100">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
            Pencarian Cepat Contoh:
          </p>
          <div className="flex flex-wrap gap-2 text-xs">
            {DEMO_PATIENTS.map((p) => (
              <button
                key={p.nik}
                type="button"
                onClick={() => {
                  setNik(p.nik);
                  handleSearch(p.nik);
                }}
                className="px-3 py-1.5 bg-slate-100 hover:bg-primary-50 hover:text-primary-700 rounded-lg font-medium text-slate-600 transition-colors"
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-sm flex items-center gap-3">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <MedicalHistoryList patient={patientData} />
    </div>
  );
}
