'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Building2,
  ClipboardList,
  MessageSquare,
  FileText,
  BarChart3,
  Shield,
  History,
  CheckSquare,
  LogOut,
  Globe,
  Ticket,
  Menu,
  X
} from 'lucide-react';
import { useAuth } from '@/contexts/auth-context';
import { useLanguage } from '@/contexts/language-context';
import { cn } from '@/lib/utils';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, loading, logout, isRole } = useAuth();
  const { lang, setLang, t } = useLanguage();
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navLinks = [
    {
      href: '/admin/dashboard',
      labelAm: 'የዳሽቦርድ አጠቃላይ እይታ',
      labelEn: 'Dashboard Overview',
      icon: LayoutDashboard,
      roles: ['super_admin', 'mesob_admin', 'mesob_manager', 'institution_admin', 'auditor'],
    },
    {
      href: '/admin/applications',
      labelAm: 'ማመልከቻዎች ግምገማ',
      labelEn: 'Applications Review',
      icon: CheckSquare,
      roles: ['super_admin', 'mesob_admin', 'mesob_manager', 'institution_admin', 'service_officer'],
    },
    {
      href: '/admin/institutions',
      labelAm: 'ተቋማት',
      labelEn: 'Institutions',
      icon: Building2,
      roles: ['super_admin', 'mesob_admin', 'mesob_manager', 'institution_admin'],
    },
    {
      href: '/admin/services',
      labelAm: 'የአገልግሎት ካታሎግ',
      labelEn: 'Services Catalogue',
      icon: ClipboardList,
      roles: ['super_admin', 'mesob_admin', 'mesob_manager', 'institution_admin'],
    },
    {
      href: '/admin/complaints',
      labelAm: 'ቅሬታዎችና ጉዳዮች',
      labelEn: 'Complaints & Issues',
      icon: MessageSquare,
      roles: ['super_admin', 'mesob_admin', 'mesob_manager', 'institution_admin'],
    },
    {
      href: '/admin/cms',
      labelAm: 'ይዘት እና ዜና (CMS)',
      labelEn: 'CMS & News',
      icon: FileText,
      roles: ['super_admin', 'mesob_admin', 'content_editor'],
    },
    {
      href: '/admin/reports',
      labelAm: 'ሪፖርቶች እና ትንተና',
      labelEn: 'Reports & Analytics',
      icon: BarChart3,
      roles: ['super_admin', 'mesob_admin', 'mesob_manager', 'institution_admin', 'auditor'],
    },
    {
      href: '/admin/audit',
      labelAm: 'የኦዲት መዝገብ',
      labelEn: 'Audit Logs',
      icon: History,
      roles: ['super_admin', 'mesob_admin', 'auditor'],
    },
    {
      href: '/admin/security',
      labelAm: 'የመለያ ደህንነት (MFA)',
      labelEn: 'Account Security',
      icon: Shield,
      roles: ['super_admin', 'mesob_admin', 'mesob_manager', 'institution_admin', 'service_officer', 'content_editor', 'auditor'],
    },
    {
      href: '/reception',
      labelAm: 'መቀበያና ወረፋ ዴስክ',
      labelEn: 'Reception & Queue Desk',
      icon: Ticket,
      roles: ['super_admin', 'mesob_admin', 'mesob_manager', 'institution_admin', 'service_officer'],
    },
  ];

  const allowedLinks = navLinks.filter((item) => isRole(...item.roles));
  const defaultRoute = isRole('super_admin', 'mesob_admin', 'mesob_manager', 'institution_admin', 'auditor')
    ? '/admin/dashboard'
    : isRole('service_officer')
      ? '/admin/applications'
      : isRole('content_editor')
        ? '/admin/cms'
        : '/staff/login';

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace('/staff/login');
      return;
    }
    if (!isRole('super_admin', 'mesob_admin', 'mesob_manager', 'institution_admin', 'service_officer', 'content_editor', 'auditor')) {
      if (isRole('queue_officer')) {
        router.replace('/reception');
      } else {
        router.replace('/citizen/dashboard');
      }
      return;
    }

    const matchedRule = navLinks.find((item) => item.href !== '/reception' && pathname.startsWith(item.href));
    if (matchedRule && !isRole(...matchedRule.roles)) {
      router.replace(defaultRoute);
    }
  }, [user, loading, pathname, router, isRole, defaultRoute]);

  if (loading || !user || !isRole('super_admin', 'mesob_admin', 'mesob_manager', 'institution_admin', 'service_officer', 'content_editor', 'auditor')) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100">
        <div className="w-8 h-8 border-3 border-primary-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col md:flex-row">
      {/* Mobile Bar */}
      <div className="md:hidden bg-slate-900 text-white px-4 py-3 flex items-center justify-between">
        <span className="font-bold text-sm">{t('ወልቂጤ MESOB አስተዳደር', 'Wolkite MESOB Admin')}</span>
        <div className="flex items-center gap-3">
          <button onClick={() => setLang(lang === 'am' ? 'en' : 'am')} className="flex items-center gap-1 text-xs" aria-label={t('ቋንቋ ቀይር', 'Change language')}>
            <Globe size={14} />{lang === 'am' ? 'English' : 'አማርኛ'}
          </button>
          <button onClick={() => setSidebarOpen(!sidebarOpen)} className="p-1" aria-label={t('ምናሌ ክፈት', 'Toggle menu')}>
            {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {/* Admin Sidebar */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-40 w-64 bg-slate-900 text-white flex flex-col transition-transform duration-200 ease-in-out md:static md:translate-x-0',
          sidebarOpen ? 'translate-x-0' : '-translate-x-0 max-md:-translate-x-full'
        )}
      >
        <div className="p-5 border-b border-slate-800 flex items-center gap-3">
          <div className="w-9 h-9 bg-secondary-500 rounded-lg flex items-center justify-center font-black text-slate-950 text-base">
            M
          </div>
          <div>
            <h1 className="font-bold text-sm text-white leading-tight">Wolkite MESOB</h1>
            <p className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">{t('የአስተዳደር ማዕከል', 'Management Console')}</p>
          </div>
        </div>

        <div className="p-4 bg-slate-950/60 border-b border-slate-800 text-xs">
          <p className="font-bold text-white truncate">{user.firstName} {user.lastName}</p>
          <span className="inline-block bg-secondary-500/20 text-secondary-300 text-[10px] font-bold px-2 py-0.5 rounded mt-1">
            {user.roles?.[0] || t('አስተዳዳሪ', 'Administrator')}
          </span>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {allowedLinks.map((item) => {
            const active = pathname === item.href || (item.href !== '/reception' && pathname.startsWith(`${item.href}/`));
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                className={cn(
                  'flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-semibold transition-colors',
                  active
                    ? 'bg-secondary-500 text-slate-950 shadow-sm'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                )}
              >
                <Icon size={16} />
                <span>{t(item.labelAm, item.labelEn)}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
          <Link href="/" className="hover:text-white transition-colors">
            ← {t('የሕዝብ ፖርታል', 'Public Portal')}
          </Link>
          <button onClick={logout} className="text-red-400 hover:text-red-300 transition-colors">
            {t('ውጣ', 'Logout')}
          </button>
        </div>
      </aside>

      {/* Main admin content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        <header className="hidden md:flex bg-white border-b border-gray-200 px-8 py-3.5 items-center justify-between shadow-sm">
          <p className="text-xs font-bold text-gray-500 uppercase tracking-wider">
            {t('ወልቂጤ MESOB የተቀናጀ አስተዳደር ሥርዓት', 'Wolkite MESOB Integrated Management System')}
          </p>
          <div className="flex items-center gap-3">
            <button onClick={() => setLang(lang === 'am' ? 'en' : 'am')} className="inline-flex items-center gap-1 text-xs text-gray-600 hover:text-primary-700" aria-label={t('ቋንቋ ቀይር', 'Change language')}>
              <Globe size={14} />{lang === 'am' ? 'English' : 'አማርኛ'}
            </button>
            <Link
              href="/reception/display"
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs font-semibold text-primary-600 hover:underline"
            >
              {t('የአዳራሽ ማሳያን ክፈት', 'Open Hall Display')} ↗
            </Link>
          </div>
        </header>

        <main className="p-4 sm:p-6 lg:p-8 flex-1">{children}</main>
      </div>
    </div>
  );
}
