import React from 'react';
import { Sparkles, Brain, AlertTriangle, CheckCircle2, Clock, Stethoscope } from 'lucide-react';

const URGENCY_BADGE = {
  DARURAT: 'bg-rose-100 text-rose-800 border-rose-200',
  SEDANG: 'bg-amber-100 text-amber-800 border-amber-200',
  NORMAL: 'bg-emerald-100 text-emerald-800 border-emerald-200',
};

export default function AiTriagePanel({
  result,
  mode = 'patient',
  onApplyRecommendation,
  onUseDoctorNote,
  dark = false,
}) {
  if (!result?.ml || !result?.ai) return null;
  const { ml, ai } = result;
  const urgencyCls = URGENCY_BADGE[ml.urgency] || URGENCY_BADGE.NORMAL;

  return (
    <div
      className={`rounded-2xl border p-4 space-y-3 text-xs ${
        dark
          ? 'bg-slate-950/70 border-primary-500/40 text-slate-200'
          : 'bg-gradient-to-br from-primary-50/80 to-indigo-50/60 border-primary-200 text-slate-700'
      }`}
    >
      {/* Header ML + AI */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-extrabold">
          <Brain className="w-4 h-4 text-primary-500" />
          <span>Analisis Triase ML + AI</span>
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-primary-600 text-white">
            {ml.confidence}% Match
          </span>
        </div>

        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black border ${urgencyCls}`}>
          Urgensi: {ml.urgency}
        </span>
      </div>

      {/* Ringkasan Prediksi ML */}
      <div className={`grid grid-cols-2 sm:grid-cols-3 gap-2 p-2.5 rounded-xl border ${dark ? 'bg-slate-900 border-slate-800' : 'bg-white border-primary-100'}`}>
        <div>
          <span className="text-[10px] text-slate-400 block font-semibold">Rekomendasi Poli</span>
          <span className="font-bold text-primary-600">{ml.recommendedPolyclinicName || ml.predictedPolyclinicName}</span>
        </div>
        <div>
          <span className="text-[10px] text-slate-400 block font-semibold">Prediksi Durasi</span>
          <span className="font-bold flex items-center gap-1">
            <Clock className="w-3 h-3 text-amber-500" /> ~{ml.predictedDurationMinutes} menit
          </span>
        </div>
        <div className="col-span-2 sm:col-span-1">
          <span className="text-[10px] text-slate-400 block font-semibold">Antrean Saat Ini</span>
          <span className="font-bold">
            {ml.currentWaitingCount ?? 0} menunggu (~{ml.estimatedWaitMinutes ?? 5} mnt)
          </span>
        </div>
      </div>

      {/* Penjelasan AI */}
      <div className="space-y-2">
        <p className="leading-relaxed font-medium flex items-start gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-amber-500 flex-shrink-0 mt-0.5" />
          <span>{ai.summary}</span>
        </p>

        {ai.recommendations?.length > 0 && (
          <ul className="space-y-1 pl-1">
            {ai.recommendations.map((rec, i) => (
              <li key={i} className="flex items-start gap-1.5 text-[11px]">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 flex-shrink-0 mt-0.5" />
                <span>{rec}</span>
              </li>
            ))}
          </ul>
        )}

        {mode === 'doctor' && ai.doctorQuestions?.length > 0 && (
          <div className={`p-2.5 rounded-xl border ${dark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
            <span className="text-[10px] font-bold uppercase tracking-wider text-primary-500 flex items-center gap-1 mb-1">
              <Stethoscope className="w-3 h-3" /> Pertanyaan Anamnesis Disarankan
            </span>
            <ul className="list-disc list-inside space-y-0.5 text-[11px]">
              {ai.doctorQuestions.map((q, i) => (
                <li key={i}>{q}</li>
              ))}
            </ul>
          </div>
        )}

        {ai.redFlags?.length > 0 && (
          <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-[11px] flex items-start gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
            <span>{ai.redFlags[0]}</span>
          </div>
        )}
      </div>

      {/* Aksi Cepat + Metadata Model */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-primary-200/30">
        <span className="text-[10px] text-slate-400 font-mono">
          {ml.model} &bull; {ai.provider}
        </span>

        {mode === 'patient' && onApplyRecommendation && ml.recommendedPolyclinicId && (
          <button
            type="button"
            onClick={() => onApplyRecommendation(ml)}
            className="px-3 py-1.5 bg-primary-600 hover:bg-primary-700 text-white rounded-xl text-[11px] font-bold shadow-sm transition-colors"
          >
            Terapkan Rekomendasi Poli & Dokter
          </button>
        )}

        {mode === 'doctor' && onUseDoctorNote && ai.suggestedNote && (
          <button
            type="button"
            onClick={() => onUseDoctorNote(ai.suggestedNote)}
            className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-[11px] font-bold shadow-sm transition-colors"
          >
            Pakai Draft ke Catatan Selesai
          </button>
        )}
      </div>
    </div>
  );
}
