import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Activity, Lock, Mail, AlertCircle, ArrowRight } from 'lucide-react';

const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL || '').trim().replace(/\/$/, '');

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const { login, loginWithGoogleToken } = useAuth();
  const navigate = useNavigate();

  const redirectByRole = (role) => {
    if (role === 'DOCTOR') navigate('/doctor/dashboard');
    else if (role === 'PATIENT') navigate('/patient/booking');
    else navigate('/admin/dashboard');
  };

  // Tangkap callback Supabase Google OAuth (#access_token=...)
  useEffect(() => {
    const hash = window.location.hash;
    if (!hash || hash.length < 2) return;

    const params = new URLSearchParams(hash.slice(1));
    const accessToken = params.get('access_token');
    const oauthError = params.get('error_description') || params.get('error');

    if (oauthError) {
      setError(decodeURIComponent(oauthError));
      window.history.replaceState(null, '', window.location.pathname);
      return;
    }

    if (accessToken) {
      window.history.replaceState(null, '', window.location.pathname);
      setLoading(true);
      loginWithGoogleToken(accessToken)
        .then((res) => redirectByRole(res.user.role))
        .catch((err) => setError(err.message || 'Gagal verifikasi Google Login.'))
        .finally(() => setLoading(false));
    }
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await login(email, password);
      redirectByRole(res.user.role);
    } catch (err) {
      setError(err.message || 'Email atau password salah.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = () => {
    setError(null);
    if (!SUPABASE_URL) {
      setError('Google Login belum aktif: isi VITE_SUPABASE_URL di Vercel / client/.env dan aktifkan Google Provider di Supabase Auth.');
      return;
    }
    const redirectTo = `${window.location.origin}/login`;
    window.location.href = `${SUPABASE_URL}/auth/v1/authorize?provider=google&redirect_to=${encodeURIComponent(redirectTo)}`;
  };

  const handleQuickLogin = (quickEmail) => {
    setEmail(quickEmail);
    setPassword('password123');
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center p-4 bg-slate-50">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-xl border border-slate-100 p-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-primary-600 text-white flex items-center justify-center mx-auto shadow-lg shadow-primary-500/30">
            <Activity className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-black text-slate-800">Masuk Portal MediQ</h1>
          <p className="text-xs text-slate-500">
            Masuk untuk mengakses layanan dokter, resepsionis, atau portal pasien
          </p>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Tombol Google OAuth (Supabase Auth) */}
        <button
          type="button"
          onClick={handleGoogleLogin}
          disabled={loading}
          className="w-full py-2.5 px-4 bg-white hover:bg-slate-50 text-slate-700 font-bold rounded-xl text-sm border border-slate-200 shadow-sm transition-all flex items-center justify-center gap-2.5 disabled:opacity-50"
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="#4285F4" d="M23.745 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-8.97Z" />
            <path fill="#34A853" d="M12 24c3.3 0 6.08-1.09 8.1-2.96l-3.88-3.05c-1.1.74-2.5 1.18-4.22 1.18-3.24 0-5.99-2.19-6.97-5.13H1.03v3.14C3.04 21.18 7.21 24 12 24Z" />
            <path fill="#FBBC05" d="M5.03 14.04c-.25-.74-.39-1.54-.39-2.36s.14-1.62.39-2.36V6.18H1.03A11.96 11.96 0 0 0 0 11.68c0 1.93.46 3.75 1.03 5.5l4-3.14Z" />
            <path fill="#EA4335" d="M12 4.75c1.8 0 3.41.62 4.68 1.84l3.5-3.5C18.07 1.19 15.3 0 12 0 7.21 0 3.04 2.82 1.03 6.86l4 3.14C6.01 6.94 8.76 4.75 12 4.75Z" />
          </svg>
          Masuk dengan Google
        </button>

        <div className="relative flex items-center">
          <div className="flex-grow border-t border-slate-200" />
          <span className="flex-shrink mx-3 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
            atau email
          </span>
          <div className="flex-grow border-t border-slate-200" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Email Pengguna
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@gmail.com"
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Kata Sandi
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-primary-600 hover:bg-primary-700 text-white font-bold rounded-xl text-sm transition-all shadow-md shadow-primary-500/25 flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {loading ? 'Memproses...' : 'Masuk ke Sistem'}
            {!loading && <ArrowRight className="w-4 h-4" />}
          </button>
        </form>

        <div className="pt-4 border-t border-slate-100">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 text-center mb-2.5">
            Akun Percobaan (Demo Quick Access)
          </p>
          <div className="grid grid-cols-3 gap-2 text-xs">
            <button
              type="button"
              onClick={() => handleQuickLogin('dokter.andi@gmail.com')}
              className="p-2 border border-slate-200 hover:border-primary-400 hover:bg-primary-50 rounded-lg text-slate-700 transition-colors text-left"
            >
              <div className="font-bold text-[11px] truncate">dr. Andi</div>
              <div className="text-[10px] text-slate-400 truncate">Poli Umum</div>
            </button>
            <button
              type="button"
              onClick={() => handleQuickLogin('resepsionis@gmail.com')}
              className="p-2 border border-slate-200 hover:border-primary-400 hover:bg-primary-50 rounded-lg text-slate-700 transition-colors text-left"
            >
              <div className="font-bold text-[11px] truncate">Resepsionis</div>
              <div className="text-[10px] text-slate-400 truncate">Siti</div>
            </button>
            <button
              type="button"
              onClick={() => handleQuickLogin('pasien@gmail.com')}
              className="p-2 border border-slate-200 hover:border-primary-400 hover:bg-primary-50 rounded-lg text-slate-700 transition-colors text-left"
            >
              <div className="font-bold text-[11px] truncate">Pasien Rian</div>
              <div className="text-[10px] text-slate-400 truncate">Demo Pasien</div>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
