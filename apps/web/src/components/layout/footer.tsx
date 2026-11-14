'use client';

import Link from 'next/link';
import { Phone, Mail, MapPin, Clock, Globe, Share2, MessageCircle } from 'lucide-react';
import { useLanguage } from '@/contexts/language-context';

export function Footer() {
  const { t } = useLanguage();

  return (
    <footer className="bg-primary-900 text-gray-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Brand */}
          <div>
            <div className="flex items-center gap-2 mb-4">
              <div className="w-10 h-10 bg-secondary-500 rounded-full flex items-center justify-center text-white font-bold">M</div>
              <div>
                <p className="text-white font-bold text-sm">ወልቂጤ MESOB</p>
                <p className="text-gray-400 text-xs">አንድ ቤት አገልግሎት ማዕከል</p>
              </div>
            </div>
            <p className="text-sm text-gray-400 leading-relaxed">
              {t('በመካከለኛው ኢትዮጵያ የጉራጌ ዞን ዜጎች የመንግሥት አገልግሎቶችን በቀላሉ እንዲያገኙ እናቀርባለን።', 'Bringing government services closer to citizens of Gurage Zone, Central Ethiopia.')}
            </p>
            <div className="flex gap-3 mt-4">
              <a href="#" aria-label={t('ድረ ገጽ', 'Website')} className="hover:text-white transition-colors"><Globe size={18} /></a>
              <a href="#" aria-label={t('በማህበራዊ ገጾች አጋራ', 'Social Share')} className="hover:text-white transition-colors"><Share2 size={18} /></a>
              <a href="#" aria-label={t('የውይይት ድጋፍ', 'Chat Support')} className="hover:text-white transition-colors"><MessageCircle size={18} /></a>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-white font-semibold mb-4">{t('ፈጣን አገናኞች', 'Quick Links')}</h3>
            <ul className="space-y-2 text-sm">
              {[
                { href: '/about', am: 'ስለ MESOB', en: 'About MESOB' },
                { href: '/institutions', am: 'ተቋማት', en: 'Institutions' },
                { href: '/services', am: 'አገልግሎቶች', en: 'Services' },
                { href: '/news', am: 'ዜናዎች', en: 'News' },
                { href: '/citizen/register', am: 'የዜጎች ፖርታል', en: 'Citizen Portal' },
                { href: '/complaints', am: 'ቅሬታ ያቅርቡ', en: 'Submit Complaint' },
              ].map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="hover:text-white transition-colors">
                    {t(link.am, link.en)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Services */}
          <div>
            <h3 className="text-white font-semibold mb-4">{t('ታዋቂ አገልግሎቶች', 'Popular Services')}</h3>
            <ul className="space-y-2 text-sm">
              {[
                { am: 'የንግድ ምዝገባ', en: 'Business Registration' },
                { am: 'የመሬት ርዕስ ምዝገባ', en: 'Land Title Registration' },
                { am: 'የልደት ምስክር ወረቀት', en: 'Birth Certificate' },
                { am: 'የግብር መለያ ቁጥር', en: 'Tax Identification Number' },
                { am: 'የኖተሪ አገልግሎቶች', en: 'Notary Services' },
                { am: 'የንግድ ፈቃድ እድሳት', en: 'Business License Renewal' },
              ].map((s) => (
                <li key={s.en}>
                  <Link href={`/services?search=${encodeURIComponent(s.en)}`} className="hover:text-white transition-colors">
                    {t(s.am, s.en)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="text-white font-semibold mb-4">{t('ያግኙን', 'Contact Us')}</h3>
            <ul className="space-y-3 text-sm">
              <li className="flex items-start gap-2">
                <MapPin size={16} className="text-secondary-400 mt-0.5 flex-shrink-0" />
                <span>{t('ወልቂጤ ከተማ፣ ጉራጌ ዞን፣ መካከለኛው ኢትዮጵያ ክልል', 'Wolkite Town, Gurage Zone, Central Ethiopia Regional State')}</span>
              </li>
              <li className="flex items-center gap-2">
                <Phone size={16} className="text-secondary-400" />
                <a href="tel:+251112345670" className="hover:text-white">+251-11-234-5670</a>
              </li>
              <li className="flex items-center gap-2">
                <Mail size={16} className="text-secondary-400" />
                <a href="mailto:info@mesob.et" className="hover:text-white">info@mesob.et</a>
              </li>
              <li className="flex items-start gap-2">
                <Clock size={16} className="text-secondary-400 mt-0.5 flex-shrink-0" />
                <div>
                  <p>{t('ሰኞ–ዓርብ፡ 8:30 – 5:30', 'Mon–Fri: 8:30am – 5:30pm')}</p>
                  <p>{t('ቅዳሜ፡ 8:30 – 12:30', 'Sat: 8:30am – 12:30pm')}</p>
                </div>
              </li>
            </ul>
          </div>
        </div>
      </div>

      <div className="border-t border-primary-700">
        <div className="max-w-7xl mx-auto px-4 py-4 flex flex-col sm:flex-row justify-between items-center gap-2 text-xs text-gray-500">
          <p>{t('© 2024 ወልቂጤ MESOB አንድ ቤት አገልግሎት ማዕከል። መብቱ በሕግ የተጠበቀ ነው።', '© 2024 Wolkite MESOB One-Stop Service Center. All rights reserved.')}</p>
          <div className="flex gap-4">
            <Link href="/about" className="hover:text-gray-300">{t('የግላዊነት ፖሊሲ', 'Privacy Policy')}</Link>
            <Link href="/about" className="hover:text-gray-300">{t('የአገልግሎት ውሎች', 'Terms of Service')}</Link>
            <Link href="/contact" className="hover:text-gray-300">{t('ድጋፍ', 'Support')}</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
