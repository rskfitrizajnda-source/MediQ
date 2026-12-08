import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  Home,
  CalendarCheck,
  Search,
  History,
  User,
  Stethoscope,
  LayoutDashboard,
  QrCode,
  UserPlus,
  FolderHeart,
  Clock,
} from 'lucide-react';

export default function MobileNav() {
  const { isAuthenticated, role } = useAuth();

  let items;
  if (isAuthenticated && role === 'DOCTOR') {
    items = [
      { to: '/doctor/dashboard', label: 'Antrean', icon: Stethoscope },
      { to: '/doctor/schedule', label: 'Jadwal', icon: Clock },
      { to: '/admin/patients', label: 'Pasien', icon: FolderHeart },
      { to: '/', label: 'Beranda', icon: Home },
    ];
  } else if (isAuthenticated && (role === 'ADMIN' || role === 'RECEPTIONIST')) {
    items = [
      { to: '/admin/dashboard', label: 'Dasbor', icon: LayoutDashboard },
      { to: '/admin/scan-checkin', label: 'Scan QR', icon: QrCode },
      { to: '/admin/walk-in', label: 'Walk-in', icon: UserPlus },
      { to: '/admin/patients', label: 'Riwayat', icon: FolderHeart },
    ];
  } else {
    items = [
      { to: '/', label: 'Beranda', icon: Home },
      { to: '/patient/booking', label: 'Booking', icon: CalendarCheck },
      { to: '/patient/track', label: 'Lacak', icon: Search },
      { to: '/patient/history', label: 'Riwayat', icon: History },
      { to: '/login', label: 'Masuk', icon: User },
    ];
  }

  return (
    <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_20px_rgba(15,23,42,0.06)]">
      <div className="flex items-center justify-around h-16 px-1">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-0.5 flex-1 py-1.5 rounded-xl text-[11px] font-semibold transition-colors ${
                  isActive ? 'text-primary-600' : 'text-slate-500 hover:text-slate-800'
                }`
              }
            >
              <Icon className="w-5 h-5" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}
