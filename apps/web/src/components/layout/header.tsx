'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Menu, X, Globe, Phone, Mail } from 'lucide-react';
import { useLanguage } from '@/contexts/language-context';
import { useAuth } from '@/contexts/auth-context';

const navItems = [
  { labelAm: 'ዋና ገጽ', labelEn: 'Home', href: '/' },
  { labelAm: 'ስለ እኛ', labelEn: 'About Us', href: '/about' },
  { labelAm: 'ተቋማት', labelEn: 'Institutions', href: '/institutions' },
  { labelAm: 'አገልግሎቶች', labelEn: 'Services', href: '/services' },
  { labelAm: 'ዜናዎች', labelEn: 'News', href: '/news' },
  { labelAm: 'ያግኙን', labelEn: 'Contact', href: '/contact' },
];

export function Header() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { lang, setLang, t } = useLanguage();
  const { user, logout } = useAuth();

  return (
    <header className="sticky top-0 z-50 w-full shadow-sm">
      {/* Top bar */}
      <div className="bg-primary-800 text-white py-1.5 px-4">
        <div className="max-w-7xl mx-auto flex justify-between items-center text-xs">
          <div className="flex items-center gap-4">
            <a href="tel:+251112345670" className="flex items-center gap-1 hover:text-secondary-300">
              <Phone size={12} />
              <span>+251-11-234-5670</span>
            </a>
            <a href="mailto:info@mesob.et" className="hidden sm:flex items-center gap-1 hover:text-secondary-300">
              <Mail size={12} />
              <span>info@mesob.et</span>
            </a>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setLang(lang === 'am' ? 'en' : 'am')}
              className="flex items-center gap-1 hover:text-secondary-300 transition-colors"
            >
              <Globe size={12} />
              <span>{lang === 'am' ? 'English' : 'አማርኛ'}</span>
            </button>
            {user ? (
              <div className="flex items-center gap-2">
                <Link href="/citizen/dashboard" className="hover:text-secondary-300">
                  {user.firstName}
                </Link>
                <span>|</span>
                <button onClick={logout} className="hover:text-secondary-300">
                  {t('ውጣ', 'Logout')}
                </button>
              </div>
            ) : (
              <Link href="/citizen/login" className="hover:text-secondary-300">
                {t('ወደ ተጠቃሚ ቦርድ ግቡ', 'Citizen Portal')}
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Main nav */}
      <nav className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <Link href="/" className="flex items-center gap-3 flex-shrink-0">
              <div className="w-10 h-10 bg-primary-700 rounded-full flex items-center justify-center text-white font-bold text-sm">
                M
              </div>
              <div className="hidden sm:block">
                <p className="text-primary-800 font-bold text-sm leading-tight">
                  ወልቂጤ MESOB
                </p>
                <p className="text-gray-500 text-xs">
                  አንድ ቤት አገልግሎት ማዕከል
                </p>
              </div>
            </Link>

            {/* Desktop nav */}
            <div className="hidden md:flex items-center gap-1">
              {navItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="px-3 py-2 text-sm font-medium text-gray-700 rounded-md hover:bg-primary-50 hover:text-primary-700 transition-colors"
                >
                  {lang === 'am' ? item.labelAm : item.labelEn}
                </Link>
              ))}
              <Link
                href="/citizen/register"
                className="ml-2 px-4 py-2 bg-secondary-500 text-white text-sm font-semibold rounded-md hover:bg-secondary-600 transition-colors"
              >
                {t('ያመልክቱ', 'Apply Online')}
              </Link>
              <Link
                href="/admin/login"
                className="px-3 py-2 text-sm font-semibold text-primary-700 hover:bg-primary-50 rounded-md transition-colors"
              >
                {t('የአስተዳደር መግቢያ', 'Admin Login')}
              </Link>
            </div>

            {/* Mobile menu button */}
            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              className="md:hidden p-2 rounded-md text-gray-600 hover:bg-gray-100"
              aria-label="Toggle menu"
            >
              {mobileOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>

        {/* Mobile nav */}
        {mobileOpen && (
          <div className="md:hidden border-t border-gray-200 bg-white pb-4">
            <div className="px-4 pt-2 space-y-1">
              {navItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="block px-3 py-2 text-base font-medium text-gray-700 rounded-md hover:bg-primary-50 hover:text-primary-700"
                >
                  {lang === 'am' ? item.labelAm : item.labelEn}
                </Link>
              ))}
              <Link
                href="/citizen/register"
                onClick={() => setMobileOpen(false)}
                className="block px-3 py-2 mt-2 bg-secondary-500 text-white font-semibold rounded-md text-center"
              >
                {t('ያመልክቱ', 'Apply Online')}
              </Link>
              <Link
                href="/admin/login"
                onClick={() => setMobileOpen(false)}
                className="block px-3 py-2 text-base font-semibold text-primary-700 hover:bg-primary-50 rounded-md"
              >
                {t('የአስተዳደር መግቢያ', 'Admin Login')}
              </Link>
            </div>
          </div>
        )}
      </nav>
    </header>
  );
}
