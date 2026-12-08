import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import { useAuth } from '../../context/AuthContext';
import Badge from '../../components/Badge';
import Modal from '../../components/Modal';
import MedicalHistoryList from '../../components/MedicalHistoryList';
import { Volume2, Play, RotateCcw, CheckCircle2, SkipForward, RefreshCw, FolderHeart } from 'lucide-react';
import { format } from 'date-fns';

export default function DoctorDashboard() {
  const { user } = useAuth();
  const { socket } = useSocket();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  const [finishModalOpen, setFinishModalOpen] = useState(false);
  const [selectedQueue, setSelectedQueue] = useState(null);
  const [diagnosisNotes, setDiagnosisNotes] = useState('');

  const [historyModalOpen, setHistoryModalOpen] = useState(false);
  const [historyPatient, setHistoryPatient] = useState(null);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const fetchDoctorData = async () => {
    try {
      const res = await api.doctors.getQueues();
      if (res.success) setData(res);
    } catch (err) {
      console.error('Gagal mengambil antrean dokter:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDoctorData();
  }, []);

  useEffect(() => {
    if (!socket || !data?.doctor?.id) return undefined;
    socket.emit('join:doctor', data.doctor.id);
    socket.on('queue:updated', fetchDoctorData);
    socket.on('queue:status_changed', fetchDoctorData);
    return () => {
      socket.off('queue:updated', fetchDoctorData);
      socket.off('queue:status_changed', fetchDoctorData);
    };
  }, [socket, data?.doctor?.id]);

  const runQueueAction = async (actionFn, confirmText) => {
    if (confirmText && !window.confirm(confirmText)) return;
    try {
      setActionLoading(true);
      await actionFn();
      await fetchDoctorData();
    } catch (err) {
      alert(err.message || 'Gagal memproses tindakan antrean');
    } finally {
      setActionLoading(false);
    }
  };

  const openPatientHistory = async (patientId) => {
    if (!patientId) return;
    setLoadingHistory(true);
    setHistoryModalOpen(true);
    try {
      const res = await api.patients.getHistoryById(patientId);
      if (res.success && res.data) setHistoryPatient(res.data);
    } catch (err) {
      alert(err.message || 'Gagal mengambil riwayat medis pasien.');
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleFinishSubmit = async (e) => {
    e.preventDefault();
    if (!selectedQueue) return;
    await runQueueAction(async () => {
      await api.queues.finish(selectedQueue.id, diagnosisNotes);
      setFinishModalOpen(false);
      setSelectedQueue(null);
      setDiagnosisNotes('');
    });
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center space-y-3">
        <RefreshCw className="w-8 h-8 text-primary-600 animate-spin" />
        <p className="text-sm font-semibold text-slate-500">Menyiapkan Ruang Praktik Dokter...</p>
      </div>
    );
  }

  const activePatient = data?.activePatient;
  const queues = data?.queues || [];
  const stats = data?.stats || {};

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-6 rounded-3xl border border-slate-200/80 shadow-sm">
        <div>
          <span className="text-[11px] font-extrabold uppercase tracking-widest text-primary-600 bg-primary-50 px-3 py-1 rounded-full">
            {data?.doctor?.polyclinic?.name} &bull; {data?.doctor?.roomNumber}
          </span>
          <h1 className="text-2xl font-black text-slate-900 mt-2">Selamat Bertugas, {user?.name}</h1>
          <p className="text-xs text-slate-500">
            Jam Praktik: {data?.doctor?.startTime} - {data?.doctor?.endTime} WIB &bull; Kuota Harian: {data?.doctor?.quotaPerDay} Pasien
          </p>
        </div>

        <button
          onClick={fetchDoctorData}
          disabled={actionLoading}
          className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-colors flex items-center gap-2"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${actionLoading ? 'animate-spin' : ''}`} />
          Segarkan Data
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm">
          <p className="text-xs font-bold text-slate-400 uppercase">Total Terdaftar</p>
          <p className="text-2xl font-black text-slate-800 mt-1">{stats.total || 0}</p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm">
          <p className="text-xs font-bold text-blue-500 uppercase">Menunggu (Check-in)</p>
          <p className="text-2xl font-black text-blue-600 mt-1">{stats.checkedIn || 0}</p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm">
          <p className="text-xs font-bold text-emerald-500 uppercase">Selesai Diperiksa</p>
          <p className="text-2xl font-black text-emerald-600 mt-1">{stats.completed || 0}</p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm">
          <p className="text-xs font-bold text-amber-500 uppercase">Rata-rata Durasi</p>
          <p className="text-2xl font-black text-amber-600 mt-1">
            ~{stats.actualAvgDuration || 10} <span className="text-xs font-bold">menit</span>
          </p>
        </div>
      </div>

      <div className="bg-gradient-to-br from-slate-900 to-slate-800 text-white p-6 sm:p-8 rounded-3xl shadow-xl">
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <span className="px-3 py-1 bg-amber-400 text-slate-950 text-xs font-black rounded-full uppercase tracking-wider">
                {activePatient ? (activePatient.status === 'CALLING' ? 'SEDANG DIPANGGIL' : 'SEDANG KONSULTASI') : 'MENUNGGU PASIEN'}
              </span>
              {activePatient && <span className="text-xs text-slate-300">Panggilan ke-{activePatient.callCount}</span>}
            </div>

            {activePatient ? (
              <div>
                <div className="flex items-baseline gap-4">
                  <span className="text-5xl sm:text-6xl font-black font-mono text-amber-400">{activePatient.ticketNumber}</span>
                  <div>
                    <h2 className="text-2xl sm:text-3xl font-extrabold">{activePatient.patient?.name}</h2>
                    <p className="text-xs text-slate-300">
                      NIK: {activePatient.patient?.nik} &bull; HP: {activePatient.patient?.phone}
                    </p>
                  </div>
                </div>
                <div className="mt-3 bg-slate-800/80 p-3 rounded-xl border border-slate-700 text-xs text-slate-300 max-w-xl">
                  <strong>Keluhan:</strong> {activePatient.complaint || 'Tidak ada catatan keluhan.'}
                </div>
              </div>
            ) : (
              <div>
                <h2 className="text-xl font-bold text-slate-300">Belum Ada Pasien di Ruang Pemeriksaan</h2>
                <p className="text-xs text-slate-400 mt-1">
                  Pilih pasien dari daftar antrean yang sudah check-in di bawah untuk mulai memanggil.
                </p>
              </div>
            )}
          </div>

          {activePatient && (
            <div className="flex flex-wrap gap-2.5 w-full lg:w-auto">
              <button
                type="button"
                onClick={() => openPatientHistory(activePatient.patientId)}
                className="px-4 py-3 bg-slate-800 hover:bg-slate-700 text-white font-black rounded-2xl text-xs uppercase tracking-wider flex items-center gap-2 border border-slate-700"
              >
                <FolderHeart className="w-4 h-4 text-primary-400" /> Riwayat Medis
              </button>

              <button
                onClick={() => runQueueAction(() => api.queues.recall(activePatient.id))}
                disabled={actionLoading}
                className="px-4 py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black rounded-2xl text-xs uppercase tracking-wider flex items-center gap-2 shadow-md shadow-amber-500/20"
              >
                <RotateCcw className="w-4 h-4" /> Panggil Ulang
              </button>

              {activePatient.status === 'CALLING' && (
                <button
                  onClick={() => runQueueAction(() => api.queues.start(activePatient.id))}
                  disabled={actionLoading}
                  className="px-5 py-3 bg-blue-600 hover:bg-blue-500 text-white font-black rounded-2xl text-xs uppercase tracking-wider flex items-center gap-2 shadow-md shadow-blue-600/20"
                >
                  <Play className="w-4 h-4" /> Mulai Konsultasi
                </button>
              )}

              <button
                onClick={() => {
                  setSelectedQueue(activePatient);
                  setDiagnosisNotes(activePatient.diagnosisNotes || '');
                  setFinishModalOpen(true);
                }}
                disabled={actionLoading}
                className="px-5 py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-black rounded-2xl text-xs uppercase tracking-wider flex items-center gap-2 shadow-md shadow-emerald-600/20"
              >
                <CheckCircle2 className="w-4 h-4" /> Selesai
              </button>

              <button
                onClick={() => runQueueAction(() => api.queues.skip(activePatient.id), 'Lewati pasien ini?')}
                disabled={actionLoading}
                className="px-3.5 py-3 bg-slate-700 hover:bg-rose-600 text-white font-black rounded-2xl text-xs uppercase tracking-wider flex items-center gap-1.5"
              >
                <SkipForward className="w-4 h-4" /> Lewati
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex justify-between items-center">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Daftar Antrean Pasien Hari Ini</h2>
            <p className="text-xs text-slate-500">Urutan antrean berdasarkan nomor tiket dan waktu check-in</p>
          </div>
          <span className="text-xs font-bold text-slate-500 bg-slate-100 px-3 py-1.5 rounded-xl">{queues.length} Pasien</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs font-bold uppercase tracking-wider border-b border-slate-100">
              <tr>
                <th className="px-6 py-3.5">No. Tiket</th>
                <th className="px-6 py-3.5">Nama Pasien</th>
                <th className="px-6 py-3.5">Status</th>
                <th className="px-6 py-3.5">Keluhan</th>
                <th className="px-6 py-3.5">Check-in</th>
                <th className="px-6 py-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {queues.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-slate-400 text-sm">
                    Belum ada antrean untuk hari ini.
                  </td>
                </tr>
              ) : (
                queues.map((q) => (
                  <tr
                    key={q.id}
                    className={`hover:bg-slate-50 transition-colors ${
                      ['CALLING', 'IN_CONSULTATION'].includes(q.status) ? 'bg-primary-50/40 font-semibold' : ''
                    }`}
                  >
                    <td className="px-6 py-4 font-mono font-black text-base text-slate-800">{q.ticketNumber}</td>
                    <td className="px-6 py-4">
                      <button
                        type="button"
                        onClick={() => openPatientHistory(q.patientId)}
                        className="text-left group hover:text-primary-600 transition-colors"
                      >
                        <div className="font-bold text-slate-800 group-hover:text-primary-600 flex items-center gap-1.5">
                          {q.patient?.name}
                          <FolderHeart className="w-3.5 h-3.5 text-slate-400 group-hover:text-primary-600" />
                        </div>
                        <div className="text-[11px] text-slate-400 font-mono">{q.patient?.nik}</div>
                      </button>
                    </td>
                    <td className="px-6 py-4"><Badge status={q.status} /></td>
                    <td className="px-6 py-4 max-w-xs truncate text-xs text-slate-600">{q.complaint || '-'}</td>
                    <td className="px-6 py-4 text-xs text-slate-500">{q.checkInTime ? format(new Date(q.checkInTime), 'HH:mm') : '-'}</td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {q.status === 'CHECKED_IN' && (
                          <button
                            onClick={() => runQueueAction(() => api.queues.call(q.id))}
                            disabled={actionLoading}
                            className="px-3.5 py-1.5 bg-primary-600 hover:bg-primary-700 text-white rounded-xl text-xs font-bold shadow-sm flex items-center gap-1.5"
                          >
                            <Volume2 className="w-3.5 h-3.5" /> Panggil
                          </button>
                        )}
                        {q.status === 'CALLING' && (
                          <button
                            onClick={() => runQueueAction(() => api.queues.start(q.id))}
                            disabled={actionLoading}
                            className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold"
                          >
                            Mulai
                          </button>
                        )}
                        {q.status === 'IN_CONSULTATION' && (
                          <button
                            onClick={() => {
                              setSelectedQueue(q);
                              setDiagnosisNotes(q.diagnosisNotes || '');
                              setFinishModalOpen(true);
                            }}
                            disabled={actionLoading}
                            className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold"
                          >
                            Selesai
                          </button>
                        )}
                        {['CHECKED_IN', 'CALLING'].includes(q.status) && (
                          <button
                            onClick={() => runQueueAction(() => api.queues.skip(q.id), 'Lewati pasien ini?')}
                            disabled={actionLoading}
                            className="px-2.5 py-1.5 text-slate-400 hover:text-rose-600 rounded-lg text-xs"
                            title="Lewati"
                          >
                            <SkipForward className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        isOpen={finishModalOpen}
        onClose={() => setFinishModalOpen(false)}
        title={`Selesai Pemeriksaan: ${selectedQueue?.patient?.name} (${selectedQueue?.ticketNumber})`}
      >
        <form onSubmit={handleFinishSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Catatan Medis / Resep Obat (Diagnosis)
            </label>
            <textarea
              rows={4}
              required
              placeholder="Contoh: Paracetamol 500mg 3x1, Istirahat cukup, Kontrol ulang 3 hari jika belum membaik."
              value={diagnosisNotes}
              onChange={(e) => setDiagnosisNotes(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>
          <div className="flex gap-2 justify-end">
            <button type="button" onClick={() => setFinishModalOpen(false)} className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-xl text-sm font-semibold">
              Batal
            </button>
            <button type="submit" disabled={actionLoading} className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-bold shadow-md flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" /> Simpan & Selesaikan
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={historyModalOpen}
        onClose={() => setHistoryModalOpen(false)}
        title={`Riwayat Rekam Medis: ${historyPatient?.name || 'Pasien'}`}
        maxWidth="max-w-2xl"
      >
        {loadingHistory ? (
          <div className="p-8 text-center text-slate-500 text-sm">Memuat riwayat rekam medis pasien...</div>
        ) : (
          <MedicalHistoryList patient={historyPatient} compact />
        )}
      </Modal>
    </div>
  );
}
