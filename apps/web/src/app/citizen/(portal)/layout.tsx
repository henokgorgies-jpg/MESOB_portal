'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  FileText,
  Calendar,
  MessageSquare,
  User,
  LogOut,
  Bell,
  Globe,
  PlusCircle,
  Menu,
  X
} from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '@/contexts/auth-context';
import { useLanguage } from '@/contexts/language-context';
import { cn } from '@/lib/utils';

export default function CitizenLayout({ children }: { children: React.ReactNode }) {
  const { user, loading, logout, isRole } = useAuth();
  const { lang, setLang, t } = useLanguage();
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace('/citizen/login');
      return;
    }
    if (!isRole('citizen')) {
      if (
        isRole('queue_officer', 'service_officer') &&
        !isRole('super_admin', 'mesob_admin', 'mesob_manager', 'institution_admin', 'auditor')
      ) {
        router.replace('/reception');
      } else {
        router.replace('/admin/dashboard');
      }
    }
  }, [user, loading, router, isRole]);

  if (loading || !user || !isRole('citizen')) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="w-8 h-8 border-3 border-primary-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const navLinks = [
    {
      href: '/citizen/dashboard',
      labelAm: 'ዳሽቦርድ',
      labelEn: 'Dashboard',
      icon: LayoutDashboard,
    },
    {
      href: '/citizen/applications',
      labelAm: 'የኔ ማመልከቻዎች',
      labelEn: 'My Applications',
      icon: FileText,
    },
    {
      href: '/citizen/appointments',
      labelAm: 'ቀጠሮዎች',
      labelEn: 'Appointments',
      icon: Calendar,
    },
    {
      href: '/citizen/complaints',
      labelAm: 'ቅሬታዎች',
      labelEn: 'My Complaints',
      icon: MessageSquare,
    },
    {
      href: '/citizen/profile',
      labelAm: 'የግል መረጃና ደህንነት',
      labelEn: 'Profile & Security',
      icon: User,
    },
  ];

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col md:flex-row">
      {/* Mobile top header */}
      <div className="md:hidden bg-primary-800 text-white px-4 py-3 flex items-center justify-between shadow-md">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-secondary-500 rounded-full flex items-center justify-center font-bold text-sm">
            M
          </div>
          <span className="font-bold text-sm">Wolkite MESOB</span>
        </div>
        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="p-1 rounded-md text-white hover:bg-primary-700"
        >
          {sidebarOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {/* Sidebar */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-40 w-64 bg-primary-900 text-white flex flex-col transition-transform duration-200 ease-in-out md:static md:translate-x-0',
          sidebarOpen ? 'translate-x-0' : '-translate-x-0 max-md:-translate-x-full'
        )}
      >
        <div className="p-5 border-b border-primary-800 flex items-center gap-3">
          <div className="w-10 h-10 bg-secondary-500 rounded-full flex items-center justify-center font-black text-lg text-white">
            M
          </div>
          <div>
            <h1 className="font-bold text-sm leading-tight text-white">ወልቂጤ MESOB</h1>
            <p className="text-[11px] text-blue-200">የዜጎች ፖርታል (Citizen Portal)</p>
          </div>
        </div>

        <div className="p-4 border-b border-primary-800/60 bg-primary-950/40">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-primary-700 flex items-center justify-center font-bold text-sm text-secondary-300">
              {user?.firstName?.[0] || 'U'}
            </div>
            <div className="min-w-0">
              <p className="font-semibold text-xs text-white truncate">
                {user?.firstName || 'Citizen'} {user?.lastName || ''}
              </p>
              <p className="text-[11px] text-blue-200 truncate">{user?.phone || user?.email || ''}</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {navLinks.map((item) => {
            const active = pathname === item.href;
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                className={cn(
                  'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors',
                  active
                    ? 'bg-primary-700 text-white shadow-sm font-semibold'
                    : 'text-blue-100/80 hover:bg-primary-800 hover:text-white'
                )}
              >
                <Icon size={18} className={active ? 'text-secondary-400' : 'text-blue-300'} />
                <span>{t(item.labelAm, item.labelEn)}</span>
              </Link>
            );
          })}

          <div className="pt-4 mt-4 border-t border-primary-800">
            <Link
              href="/services"
              className="flex items-center gap-2 px-3 py-2 text-xs font-semibold text-secondary-300 hover:text-white transition-colors"
            >
              <PlusCircle size={16} />
              <span>{t('አዲስ አገልግሎት ያመልክቱ', 'Apply For New Service')}</span>
            </Link>
          </div>
        </nav>

        <div className="p-4 border-t border-primary-800 flex items-center justify-between text-xs text-blue-200">
          <button
            onClick={() => setLang(lang === 'am' ? 'en' : 'am')}
            className="flex items-center gap-1.5 hover:text-white transition-colors"
          >
            <Globe size={14} />
            <span>{lang === 'am' ? 'English' : 'አማርኛ'}</span>
          </button>
          <button
            onClick={logout}
            className="flex items-center gap-1 text-red-300 hover:text-red-200 transition-colors"
          >
            <LogOut size={14} />
            <span>{t('ውጣ', 'Logout')}</span>
          </button>
        </div>
      </aside>

      {/* Main content container */}
      <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        <header className="hidden md:flex bg-white border-b border-gray-200 px-8 py-3.5 items-center justify-between shadow-sm">
          <div className="flex items-center gap-2 text-sm text-gray-500">
            <span>{t('እንኳን ደህና መጡ', 'Welcome')},</span>
            <span className="font-semibold text-gray-800">{user?.firstName || 'Citizen'} {user?.lastName || ''}</span>
          </div>
          <div className="flex items-center gap-4">
            <Link
              href="/services"
              className="inline-flex items-center gap-1.5 bg-secondary-500 hover:bg-secondary-600 text-white font-semibold text-xs px-3.5 py-2 rounded-lg shadow-sm transition-colors"
            >
              <PlusCircle size={15} />
              {t('አዲስ ማመልከቻ', 'New Application')}
            </Link>
          </div>
        </header>

        <main className="p-4 sm:p-6 lg:p-8 flex-1">{children}</main>
      </div>
    </div>
  );
}
