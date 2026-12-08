import React from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarCheck,
  Search,
  Tv,
  Stethoscope,
  Clock,
  Volume2,
  QrCode,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';

const PORTALS = [
  {
    to: '/patient/booking',
    icon: CalendarCheck,
    title: 'Booking Pasien',
    desc: 'Pendaftaran mandiri online, pilih poli & dokter, langsung dapatkan E-Tiket QR.',
    cta: 'Mulai Pendaftaran',
    iconCls: 'bg-primary-100 text-primary-600',
    hoverCls: 'hover:border-primary-400',
    titleHover: 'group-hover:text-primary-600',
    ctaCls: 'text-primary-600',
  },
  {
    to: '/patient/track',
    icon: Search,
    title: 'Lacak Tiket Live',
    desc: 'Pantau sisa antrean di depan Anda dan hitung Dynamic ETA waktu perkiraan dipanggil.',
    cta: 'Cek Tiket Anda',
    iconCls: 'bg-emerald-100 text-emerald-600',
    hoverCls: 'hover:border-clinic-green',
    titleHover: 'group-hover:text-emerald-600',
    ctaCls: 'text-emerald-600',
  },
  {
    to: '/patient/history',
    icon: ShieldCheck,
    title: 'Riwayat Berobat',
    desc: 'Lihat catatan riwayat pemeriksaan masa lalu, diagnosis, dan resep obat berdasarkan NIK.',
    cta: 'Lihat Rekam Medis',
    iconCls: 'bg-blue-100 text-blue-600',
    hoverCls: 'hover:border-blue-500',
    titleHover: 'group-hover:text-blue-600',
    ctaCls: 'text-blue-600',
  },
  {
    to: '/display',
    target: '_blank',
    dark: true,
    icon: Tv,
    title: 'Smart TV Display',
    desc: 'Papan antrean ruang tunggu dengan sintesis suara panggilan Bahasa Indonesia.',
    cta: 'Buka Layar TV',
    iconCls: 'bg-amber-500/20 text-amber-400',
    hoverCls: 'hover:border-amber-400',
    titleHover: 'group-hover:text-amber-300',
    ctaCls: 'text-amber-400',
  },
  {
    to: '/login',
    icon: Stethoscope,
    title: 'Panel Dokter & Staff',
    desc: 'Kontrol antrean dokter, scanner resepsionis, dan pendaftaran pasien walk-in.',
    cta: 'Masuk Dashboard',
    iconCls: 'bg-purple-100 text-purple-600',
    hoverCls: 'hover:border-clinic-purple',
    titleHover: 'group-hover:text-purple-600',
    ctaCls: 'text-purple-600',
  },
];

const FEATURES = [
  {
    icon: Clock,
    iconCls: 'bg-blue-50 text-blue-600',
    title: 'Dynamic ETA Engine',
    desc: 'Menghitung moving-average durasi konsultasi dokter secara cerdas agar waktu tunggu pasien akurat.',
  },
  {
    icon: Volume2,
    iconCls: 'bg-emerald-50 text-emerald-600',
    title: 'Voice Announcer TTS',
    desc: 'Panggilan suara jernih otomatis melalui Web Speech API terintegrasi dengan nada lonceng ding-dong.',
  },
  {
    icon: QrCode,
    iconCls: 'bg-amber-50 text-amber-600',
    title: 'E-Tiket & Scanner QR',
    desc: 'Check-in kilat tanpa antre manual di resepsionis cukup dengan pemindaian kamera QR barcode tiket.',
  },
];

export default function Home() {
  return (
    <div className="min-h-[calc(100vh-4rem)] bg-gradient-to-b from-slate-50 via-white to-slate-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-16">
        <div className="text-center max-w-3xl mx-auto space-y-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-primary-50 border border-primary-100 text-primary-700 text-xs font-semibold">
            <Sparkles className="w-4 h-4 text-primary-500" />
            Sistem Manajemen Antrean Klinik Generasi Terbaru
          </div>
          <h1 className="text-4xl sm:text-5xl font-extrabold text-slate-900 tracking-tight leading-tight">
            Pelayanan Klinik Lebih Efisien dengan{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary-600 to-clinic-blue">MediQ</span>
          </h1>
          <p className="text-base sm:text-lg text-slate-600 leading-relaxed">
            Integrasi lengkap pendaftaran mandiri pasien, e-tiket QR digital, kalkulasi perkiraan waktu
            tunggu dinamis (Dynamic ETA), panggilan audio suara pintar di TV, dan kontrol dokter real-time.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-5">
          {PORTALS.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                target={item.target}
                className={`group relative p-5 rounded-2xl border shadow-sm hover:shadow-xl ${item.hoverCls} transition-all duration-300 flex flex-col justify-between ${
                  item.dark ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-200/80'
                }`}
              >
                <div>
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform ${item.iconCls}`}>
                    <Icon className="w-6 h-6" />
                  </div>
                  <h2 className={`text-base font-bold transition-colors ${item.dark ? 'text-white' : 'text-slate-800'} ${item.titleHover}`}>
                    {item.title}
                  </h2>
                  <p className={`mt-2 text-xs leading-relaxed ${item.dark ? 'text-slate-300' : 'text-slate-500'}`}>
                    {item.desc}
                  </p>
                </div>
                <div className={`mt-5 flex items-center text-xs font-semibold ${item.ctaCls}`}>
                  {item.cta} &rarr;
                </div>
              </Link>
            );
          })}
        </div>

        <div className="mt-16 bg-white rounded-3xl p-8 border border-slate-200/80 shadow-sm">
          <div className="text-center max-w-xl mx-auto mb-10">
            <h2 className="text-2xl font-bold text-slate-900">Keunggulan Arsitektur MediQ</h2>
            <p className="text-sm text-slate-500 mt-1">Dirancang untuk keandalan dan kenyamanan pasien</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {FEATURES.map((f) => {
              const Icon = f.icon;
              return (
                <div key={f.title} className="flex gap-4 items-start">
                  <div className={`p-3 rounded-xl ${f.iconCls}`}>
                    <Icon className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-800">{f.title}</h3>
                    <p className="text-sm text-slate-500 mt-1 leading-relaxed">{f.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
