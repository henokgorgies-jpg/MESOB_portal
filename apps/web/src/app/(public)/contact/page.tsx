'use client';

import { useState } from 'react';
import { Phone, Mail, MapPin, Clock, Send, MessageSquare, CheckCircle2 } from 'lucide-react';
import { api } from '@/lib/api';
import { useLanguage } from '@/contexts/language-context';
import { toast } from 'sonner';

export default function ContactPage() {
  const { t } = useLanguage();
  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  const contactItems = [
    {
      icon: Phone,
      titleAm: 'ስልክ',
      titleEn: 'Phone',
      linesAm: ['+251-11-234-5670', '+251-11-234-5671'],
      linesEn: ['+251-11-234-5670', '+251-11-234-5671'],
    },
    {
      icon: Mail,
      titleAm: 'ኢሜይል',
      titleEn: 'Email',
      linesAm: ['info@mesob.et', 'support@mesob.et'],
      linesEn: ['info@mesob.et', 'support@mesob.et'],
    },
    {
      icon: MapPin,
      titleAm: 'አድራሻ',
      titleEn: 'Address',
      linesAm: ['ወልቂጤ ከተማ፣ ጉራጌ ዞን', 'መካከለኛው ኢትዮጵያ ክልል፣ ኢትዮጵያ'],
      linesEn: ['Wolkite Town, Gurage Zone', 'Central Ethiopia Regional State, Ethiopia'],
    },
    {
      icon: Clock,
      titleAm: 'የሥራ ሰዓት',
      titleEn: 'Working Hours',
      linesAm: ['ሰኞ – ዓርብ፡ 8:30 – 5:30', 'ቅዳሜ፡ 8:30 – 12:30', 'እሑድና በዓላት፡ ዝግ'],
      linesEn: ['Monday – Friday: 8:30am – 5:30pm', 'Saturday: 8:30am – 12:30pm', 'Sunday & Holidays: Closed'],
    },
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!name.trim() || !contact.trim() || !subject.trim() || !message.trim()) {
      const msg = t('እባክዎ ሁሉንም አስፈላጊ መስኮች ይሙሉ።', 'Please fill in all required fields.');
      setErrorMsg(msg);
      toast.error(msg);
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post('/cms/inquiries', {
        name: name.trim(),
        contact: contact.trim(),
        subject: subject.trim(),
        message: message.trim(),
      });
      const created = res.data?.data;
      setSubmittedRef(created?.referenceNumber || 'INQ-RECORDED');
      toast.success(
        `${t('ጥያቄዎ በተሳካ ሁኔታ ተልኳል! መለያ፡', 'Inquiry submitted successfully! Ref:')} ${created?.referenceNumber || ''}`,
      );
      setName('');
      setContact('');
      setSubject('');
      setMessage('');
    } catch (err: any) {
      const rawMsg =
        err?.response?.data?.message ||
        t('መልዕክቱን መላክ አልተቻለም። እባክዎ ቆይተው ይሞክሩ።', 'Failed to submit inquiry. Please try again.');
      const text = Array.isArray(rawMsg) ? rawMsg.join(', ') : String(rawMsg);
      setErrorMsg(text);
      toast.error(text);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen">
      <div className="hero-gradient text-white py-12">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <h1 className="text-3xl md:text-4xl font-bold mb-4">{t('ያግኙን', 'Contact Us')}</h1>
          <p className="text-blue-200">
            {t('እንረዳዎታለን። ከታች ካሉት መንገዶች በአንዱ ያግኙን።', "We're here to help. Reach out to us through any of the channels below.")}
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="grid lg:grid-cols-3 gap-8">
          <div className="space-y-4">
            {contactItems.map((item) => (
              <div key={item.titleEn} className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 bg-primary-100 rounded-xl flex items-center justify-center">
                    <item.icon size={20} className="text-primary-600" />
                  </div>
                  <h3 className="font-semibold text-gray-800">{t(item.titleAm, item.titleEn)}</h3>
                </div>
                <div className="space-y-1 text-gray-600 text-sm">
                  {t(item.linesAm.join('|'), item.linesEn.join('|'))
                    .split('|')
                    .map((line, i) => (
                      <p key={i}>{line}</p>
                    ))}
                </div>
              </div>
            ))}
          </div>

          <div className="lg:col-span-2 bg-white border border-gray-200 rounded-xl p-8 shadow-sm">
            <div className="flex items-center gap-3 mb-6">
              <MessageSquare className="text-primary-600" />
              <h2 className="text-xl font-bold text-gray-900">{t('ጥያቄ ላኩ', 'Send an Inquiry')}</h2>
            </div>

            {submittedRef && (
              <div className="mb-5 rounded-xl border border-green-200 bg-green-50 p-4 text-xs text-green-900 flex items-center gap-2">
                <CheckCircle2 size={16} className="text-green-600 flex-shrink-0" />
                <span>
                  {t('ጥያቄዎ በመዝገብ ተቀምጧል። የማጣቀሻ ቁጥርዎ፡', 'Your inquiry has been recorded. Reference number:')}{' '}
                  <strong className="font-mono">{submittedRef}</strong>
                </span>
              </div>
            )}

            {errorMsg && (
              <div role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-xs font-semibold text-red-700">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-700 block mb-1">{t('ሙሉ ስም *', 'Full Name *')}</label>
                  <input
                    type="text"
                    required
                    maxLength={150}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={t('ሙሉ ስምዎን ያስገቡ', 'Your full name')}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700 block mb-1">{t('ስልክ / ኢሜይል *', 'Phone / Email *')}</label>
                  <input
                    type="text"
                    required
                    maxLength={200}
                    value={contact}
                    onChange={(e) => setContact(e.target.value)}
                    placeholder={t('ስልክ ቁጥር ወይም ኢሜይል', 'Phone number or email')}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700 block mb-1">{t('ርዕስ *', 'Subject *')}</label>
                <select
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:ring-2 focus:ring-primary-500 outline-none bg-white"
                >
                  <option value="">{t('ርዕስ ይምረጡ...', 'Select subject...')}</option>
                  <option value="Service Inquiry">{t('የአገልግሎት ጥያቄ', 'Service Inquiry')}</option>
                  <option value="Complaint">{t('ቅሬታ', 'Complaint')}</option>
                  <option value="Suggestion">{t('አስተያየት', 'Suggestion')}</option>
                  <option value="Technical Issue">{t('የቴክኒክ ችግር', 'Technical Issue')}</option>
                  <option value="Other">{t('ሌላ', 'Other')}</option>
                </select>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700 block mb-1">{t('መልዕክት *', 'Message *')}</label>
                <textarea
                  rows={5}
                  required
                  maxLength={5000}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={t('መልዕክትዎን እዚህ ይጻፉ...', 'Write your message here...')}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:ring-2 focus:ring-primary-500 outline-none resize-none"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="flex items-center gap-2 bg-primary-600 text-white font-semibold px-8 py-3 rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-70"
              >
                <Send size={16} />
                {submitting ? t('በመላክ ላይ...', 'Sending...') : t('መልዕክት ላኩ', 'Send Message')}
              </button>
            </form>
          </div>
        </div>

        <div className="mt-8 bg-primary-50 border border-primary-100 rounded-xl p-6 flex items-center justify-center">
          <div className="text-center text-primary-700">
            <MapPin size={28} className="mx-auto mb-2" />
            <p className="font-semibold">{t('ወልቂጤ MESOB ማዕከል', 'Wolkite MESOB Center')}</p>
            <p className="text-sm text-primary-600">{t('ወልቂጤ፣ ጉራጌ ዞን፣ ኢትዮጵያ', 'Wolkite, Gurage Zone, Ethiopia')}</p>
            <p className="text-xs text-primary-500 mt-1">{t('መጋጠሚያ፡ 8.2883°N, 37.7730°E', 'Coordinates: 8.2883°N, 37.7730°E')}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
