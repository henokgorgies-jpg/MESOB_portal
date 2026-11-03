import { Metadata } from 'next';
import { Phone, Mail, MapPin, Clock, Send, MessageSquare, ChevronDown } from 'lucide-react';

export const metadata: Metadata = { title: 'Contact Us' };

export default function ContactPage() {
  return (
    <div className="min-h-screen">
      <div className="hero-gradient text-white py-12">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <h1 className="text-3xl md:text-4xl font-bold mb-4">Contact Us / ያግኙን</h1>
          <p className="text-blue-200">We&apos;re here to help. Reach out to us through any of the channels below.</p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Contact info */}
          <div className="space-y-4">
            {[
              {
                icon: Phone, title: 'Phone', lines: ['+251-11-234-5670', '+251-11-234-5671'],
                href: 'tel:+251112345670'
              },
              {
                icon: Mail, title: 'Email', lines: ['info@mesob.et', 'support@mesob.et'],
                href: 'mailto:info@mesob.et'
              },
              {
                icon: MapPin, title: 'Address',
                lines: ['Wolkite Town, Gurage Zone', 'Central Ethiopia Regional State, Ethiopia'],
              },
              {
                icon: Clock, title: 'Working Hours',
                lines: ['Monday – Friday: 8:30am – 5:30pm', 'Saturday: 8:30am – 12:30pm', 'Sunday & Holidays: Closed'],
              },
            ].map((item) => (
              <div key={item.title} className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 bg-primary-100 rounded-xl flex items-center justify-center">
                    <item.icon size={20} className="text-primary-600" />
                  </div>
                  <h3 className="font-semibold text-gray-800">{item.title}</h3>
                </div>
                <div className="space-y-1 text-gray-600 text-sm">
                  {item.lines.map((l, i) => <p key={i}>{l}</p>)}
                </div>
              </div>
            ))}
          </div>

          {/* Inquiry form */}
          <div className="lg:col-span-2 bg-white border border-gray-200 rounded-xl p-8 shadow-sm">
            <div className="flex items-center gap-3 mb-6">
              <MessageSquare className="text-primary-600" />
              <h2 className="text-xl font-bold text-gray-900">Send an Inquiry / ጥያቄ ላኩ</h2>
            </div>
            <form className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-700 block mb-1">Full Name *</label>
                  <input
                    type="text"
                    placeholder="Your full name"
                    className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700 block mb-1">Phone / Email *</label>
                  <input
                    type="text"
                    placeholder="Phone number or email"
                    className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700 block mb-1">Subject *</label>
                <select className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:ring-2 focus:ring-primary-500 outline-none">
                  <option value="">Select subject...</option>
                  <option>Service Inquiry</option>
                  <option>Complaint</option>
                  <option>Suggestion</option>
                  <option>Technical Issue</option>
                  <option>Other</option>
                </select>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700 block mb-1">Message *</label>
                <textarea
                  rows={5}
                  placeholder="Write your message here..."
                  className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:ring-2 focus:ring-primary-500 outline-none resize-none"
                />
              </div>
              <button
                type="submit"
                className="flex items-center gap-2 bg-primary-600 text-white font-semibold px-8 py-3 rounded-lg hover:bg-primary-700 transition-colors"
              >
                <Send size={16} />
                Send Message / መልዕክት ላኩ
              </button>
            </form>
          </div>
        </div>

        {/* Map embed placeholder */}
        <div className="mt-8 bg-primary-50 border border-primary-100 rounded-xl overflow-hidden h-64 flex items-center justify-center">
          <div className="text-center text-primary-600">
            <MapPin size={32} className="mx-auto mb-2" />
            <p className="font-semibold">Wolkite MESOB Center</p>
            <p className="text-sm text-primary-500">Wolkite, Gurage Zone, Ethiopia</p>
            <p className="text-xs text-primary-400 mt-1">Coordinates: 8.2883°N, 37.7730°E</p>
          </div>
        </div>
      </div>
    </div>
  );
}
