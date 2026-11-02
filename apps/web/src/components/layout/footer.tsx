import Link from 'next/link';
import { Phone, Mail, MapPin, Clock, Globe, Share2, MessageCircle } from 'lucide-react';

export function Footer() {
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
              Bringing government services closer to citizens of Gurage Zone, Central Ethiopia.
            </p>
            <div className="flex gap-3 mt-4">
              <a href="#" aria-label="Website" className="hover:text-white transition-colors"><Globe size={18} /></a>
              <a href="#" aria-label="Social Share" className="hover:text-white transition-colors"><Share2 size={18} /></a>
              <a href="#" aria-label="Chat Support" className="hover:text-white transition-colors"><MessageCircle size={18} /></a>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-white font-semibold mb-4">Quick Links</h3>
            <ul className="space-y-2 text-sm">
              {[
                { href: '/about', label: 'About MESOB' },
                { href: '/institutions', label: 'Institutions' },
                { href: '/services', label: 'Services' },
                { href: '/news', label: 'News' },
                { href: '/citizen/register', label: 'Citizen Portal' },
                { href: '/complaints', label: 'Submit Complaint' },
              ].map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="hover:text-white transition-colors">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Services */}
          <div>
            <h3 className="text-white font-semibold mb-4">Popular Services</h3>
            <ul className="space-y-2 text-sm">
              {[
                'Business Registration',
                'Land Title Registration',
                'Birth Certificate',
                'Tax Identification Number',
                'Notary Services',
                'Business License Renewal',
              ].map((s) => (
                <li key={s}>
                  <Link href={`/services?search=${encodeURIComponent(s)}`} className="hover:text-white transition-colors">
                    {s}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="text-white font-semibold mb-4">Contact Us</h3>
            <ul className="space-y-3 text-sm">
              <li className="flex items-start gap-2">
                <MapPin size={16} className="text-secondary-400 mt-0.5 flex-shrink-0" />
                <span>Wolkite Town, Gurage Zone, Central Ethiopia Regional State</span>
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
                  <p>Mon–Fri: 8:30am – 5:30pm</p>
                  <p>Sat: 8:30am – 12:30pm</p>
                </div>
              </li>
            </ul>
          </div>
        </div>
      </div>

      <div className="border-t border-primary-700">
        <div className="max-w-7xl mx-auto px-4 py-4 flex flex-col sm:flex-row justify-between items-center gap-2 text-xs text-gray-500">
          <p>© 2024 Wolkite MESOB One-Stop Service Center. All rights reserved.</p>
          <div className="flex gap-4">
            <Link href="/about" className="hover:text-gray-300">Privacy Policy</Link>
            <Link href="/about" className="hover:text-gray-300">Terms of Service</Link>
            <Link href="/contact" className="hover:text-gray-300">Support</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
