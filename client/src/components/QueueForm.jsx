import React, { useState, useEffect, useRef } from 'react';
import { api } from '../services/api';
import AiTriagePanel from './AiTriagePanel';
import { Building, User, AlertCircle, ArrowRight, Sparkles } from 'lucide-react';

const INITIAL_FORM = {
  nik: '',
  name: '',
  phone: '',
  email: '',
  address: '',
  gender: 'L',
  complaint: '',
};

export default function QueueForm({ mode = 'online', onSuccess }) {
  const isWalkIn = mode === 'walkin';

  const [polyclinics, setPolyclinics] = useState([]);
  const [polyclinicId, setPolyclinicId] = useState('');
  const [doctors, setDoctors] = useState([]);
  const [doctorId, setDoctorId] = useState('');
  const [queueDate, setQueueDate] = useState(new Date().toISOString().slice(0, 10));
  const [form, setForm] = useState(INITIAL_FORM);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [triageLoading, setTriageLoading] = useState(false);
  const [triageResult, setTriageResult] = useState(null);
  const pendingDoctorRef = useRef(null);

  useEffect(() => {
    api.clinic
      .getPolyclinics()
      .then((res) => {
        if (res.success && res.data.length > 0) {
          setPolyclinics(res.data);
          setPolyclinicId(res.data[0].id);
        }
      })
      .catch(() => setError('Gagal memuat daftar poliklinik.'));
  }, []);

  useEffect(() => {
    const poly = polyclinics.find((p) => p.id === polyclinicId);
    const list = poly?.doctors || [];
    setDoctors(list);
    const preferred = pendingDoctorRef.current;
    pendingDoctorRef.current = null;
    if (preferred && list.some((d) => d.id === preferred)) {
      setDoctorId(preferred);
    } else {
      setDoctorId(list[0]?.id || '');
    }
  }, [polyclinicId, polyclinics]);

  const handleAnalyzeComplaint = async () => {
    setError(null);
    if (form.complaint.trim().length < 3) {
      setError('Tuliskan keluhan singkat (minimal 3 karakter) agar dapat dianalisis ML + AI.');
      return;
    }
    setTriageLoading(true);
    try {
      const res = await api.ai.triage({ complaint: form.complaint.trim(), mode: 'patient' });
      if (res.success) setTriageResult(res.data);
    } catch (err) {
      setError(err.message || 'Gagal menjalankan analisis triase AI.');
    } finally {
      setTriageLoading(false);
    }
  };

  const applyTriageRecommendation = (ml) => {
    if (ml.recommendedPolyclinicId) {
      pendingDoctorRef.current = ml.recommendedDoctorId || null;
      setPolyclinicId(ml.recommendedPolyclinicId);
      if (ml.recommendedPolyclinicId === polyclinicId && ml.recommendedDoctorId) {
        setDoctorId(ml.recommendedDoctorId);
      }
    }
  };

  const setField = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (form.nik.length < 16) {
      setError('Nomor NIK harus berjumlah 16 digit sesuai KTP.');
      return;
    }
    if (!doctorId) {
      setError('Silakan pilih dokter yang bertugas.');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        ...form,
        doctorId,
        polyclinicId,
        ...(isWalkIn ? { complaint: form.complaint || 'Pemeriksaan Walk-in' } : { queueDate }),
      };
      const res = isWalkIn ? await api.queues.walkIn(payload) : await api.patients.book(payload);
      if (res.success && res.data) {
        if (isWalkIn) setForm(INITIAL_FORM);
        onSuccess(res.data);
      }
    } catch (err) {
      setError(err.message || 'Pendaftaran gagal.');
    } finally {
      setLoading(false);
    }
  };

  const inputCls = 'w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500';
  const labelCls = 'block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5';

  return (
    <form onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-6">
      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-sm flex items-center gap-3">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="space-y-4">
        <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 pb-2">
          <Building className="w-4 h-4 text-primary-600" />
          1. Pilih Poliklinik & Dokter
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>Poliklinik Tujuan</label>
            <select value={polyclinicId} onChange={(e) => setPolyclinicId(e.target.value)} className={`${inputCls} bg-white`}>
              {polyclinics.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} (Kode {p.code})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className={labelCls}>Dokter Pemeriksa</label>
            <select
              value={doctorId}
              onChange={(e) => setDoctorId(e.target.value)}
              disabled={doctors.length === 0}
              className={`${inputCls} bg-white disabled:bg-slate-50`}
            >
              {doctors.length === 0 ? (
                <option value="">Tidak ada dokter aktif</option>
              ) : (
                doctors.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.user?.name || 'Dokter'} - {d.roomNumber} {!isWalkIn ? `(Maks ${d.quotaPerDay} Pasien)` : ''}
                  </option>
                ))
              )}
            </select>
          </div>
        </div>

        {!isWalkIn && (
          <div>
            <label className={labelCls}>Tanggal Kunjungan</label>
            <input
              type="date"
              min={new Date().toISOString().slice(0, 10)}
              value={queueDate}
              onChange={(e) => setQueueDate(e.target.value)}
              className={`${inputCls} sm:w-1/2`}
            />
          </div>
        )}
      </div>

      <div className="space-y-4 pt-2">
        <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 pb-2">
          <User className="w-4 h-4 text-primary-600" />
          2. Data Identitas Pasien
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>NIK (KTP 16 Digit)</label>
            <input
              type="text"
              maxLength={16}
              required
              placeholder="3171xxxxxxxxxxxx"
              value={form.nik}
              onChange={(e) => setField('nik', e.target.value.replace(/\D/g, ''))}
              className={`${inputCls} font-mono`}
            />
          </div>

          <div>
            <label className={labelCls}>Nama Lengkap Pasien</label>
            <input
              type="text"
              required
              placeholder="Sesuai KTP"
              value={form.name}
              onChange={(e) => setField('name', e.target.value)}
              className={inputCls}
            />
          </div>

          <div>
            <label className={labelCls}>Nomor Telepon / WhatsApp</label>
            <input
              type="tel"
              required
              placeholder="0812xxxxxxxx"
              value={form.phone}
              onChange={(e) => setField('phone', e.target.value)}
              className={inputCls}
            />
          </div>

          <div>
            <label className={labelCls}>Jenis Kelamin</label>
            <select value={form.gender} onChange={(e) => setField('gender', e.target.value)} className={`${inputCls} bg-white`}>
              <option value="L">Laki-laki</option>
              <option value="P">Perempuan</option>
            </select>
          </div>

          {!isWalkIn && (
            <>
              <div>
                <label className={labelCls}>Email (Opsional)</label>
                <input
                  type="email"
                  placeholder="pasien@gmail.com"
                  value={form.email}
                  onChange={(e) => setField('email', e.target.value)}
                  className={inputCls}
                />
              </div>

              <div>
                <label className={labelCls}>Alamat Tempat Tinggal</label>
                <input
                  type="text"
                  placeholder="Jl. Mawar No. 10"
                  value={form.address}
                  onChange={(e) => setField('address', e.target.value)}
                  className={inputCls}
                />
              </div>
            </>
          )}
        </div>

        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
              Keluhan / Gejala Utama {isWalkIn ? '(Opsional)' : ''}
            </label>
            <button
              type="button"
              onClick={handleAnalyzeComplaint}
              disabled={triageLoading}
              className="px-3 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-xl text-[11px] font-bold flex items-center gap-1.5 transition-colors disabled:opacity-50"
            >
              <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
              {triageLoading ? 'Menganalisis...' : 'Analisis Keluhan (ML + AI)'}
            </button>
          </div>
          <textarea
            rows={2}
            placeholder="Contoh: Demam tinggi 3 hari, batuk berdahak / Sakit gigi geraham bengkak..."
            value={form.complaint}
            onChange={(e) => setField('complaint', e.target.value)}
            className={inputCls}
          />
        </div>

        <AiTriagePanel
          result={triageResult}
          mode="patient"
          onApplyRecommendation={applyTriageRecommendation}
        />
      </div>

      <button
        type="submit"
        disabled={loading}
        className={`w-full py-3.5 text-white font-bold rounded-2xl text-sm sm:text-base transition-all shadow-md flex items-center justify-center gap-2 disabled:opacity-50 ${
          isWalkIn ? 'bg-slate-900 hover:bg-slate-800' : 'bg-primary-600 hover:bg-primary-700 shadow-primary-500/25'
        }`}
      >
        {loading
          ? 'Memproses...'
          : isWalkIn
          ? 'Terbitkan Nomor Antrean Walk-in'
          : 'Dapatkan Nomor Antrean & E-Tiket'}
        {!loading && <ArrowRight className="w-5 h-5" />}
      </button>
    </form>
  );
}
