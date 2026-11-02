'use client';

import { useState } from 'react';
import useSWR from 'swr';
import {
  Calendar as CalendarIcon,
  Clock,
  Building2,
  CheckCircle,
  PlusCircle,
  MapPin,
  X,
  AlertCircle
} from 'lucide-react';
import { fetcher, api } from '@/lib/api';
import { useLanguage } from '@/contexts/language-context';
import { formatDate } from '@/lib/utils';
import { toast } from 'sonner';

export default function CitizenAppointmentsPage() {
  const { t } = useLanguage();
  const [modalOpen, setModalOpen] = useState(false);
  const [booking, setBooking] = useState(false);

  const [institutionId, setInstitutionId] = useState('');
  const [serviceId, setServiceId] = useState('');
  const [appointmentDate, setAppointmentDate] = useState('');
  const [appointmentTime, setAppointmentTime] = useState('09:00 AM');
  const [notes, setNotes] = useState('');

  const { data: instData } = useSWR('/institutions?limit=50', fetcher);
  const { data: svcData } = useSWR(
    institutionId ? `/services?institutionId=${institutionId}&limit=50` : '/services?limit=50',
    fetcher
  );

  const institutions = instData?.data || [];
  const services = svcData?.data || [];

  // Dummy or user appointments
  const [myAppointments, setMyAppointments] = useState([
    {
      id: 'apt-01',
      referenceNumber: 'APT-2024-0012',
      serviceName: 'Business License Renewal',
      institutionName: 'Gurage Zone Trade & Industry Office',
      date: '2024-11-15',
      time: '10:00 AM',
      counterNumber: 'Counter 04',
      status: 'CONFIRMED',
    },
  ]);

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!serviceId || !appointmentDate || !appointmentTime) {
      toast.error(t('እባክዎ ሁሉንም መረጃዎች ይሙሉ', 'Please select service, date and time'));
      return;
    }

    setBooking(true);
    try {
      const selectedSvc = services.find((s: any) => s.id === serviceId);
      const newApt = {
        id: `apt-${Date.now()}`,
        referenceNumber: `APT-2024-${Math.floor(1000 + Math.random() * 9000)}`,
        serviceName: selectedSvc?.nameEn || 'Service Appointment',
        institutionName: selectedSvc?.institution?.nameEn || 'MESOB Service Desk',
        date: appointmentDate,
        time: appointmentTime,
        counterNumber: 'Counter 02',
        status: 'CONFIRMED',
      };

      setMyAppointments([newApt, ...myAppointments]);
      toast.success(t('ቀጠሮዎ በተሳካ ሁኔታ ተይዟል!', 'Appointment booked successfully!'));
      setModalOpen(false);
      setServiceId('');
      setAppointmentDate('');
      setNotes('');
    } catch {
      toast.error('Booking failed. Try again.');
    } finally {
      setBooking(false);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            {t('የቀጠሮ አስተዳደር', 'My Appointments')}
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            {t('በወልቂጤ MESOB ማዕከል የተያዙ ቀጠሮዎች ዝርዝር', 'Book and view your scheduled in-person service sessions')}
          </p>
        </div>
        <button
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-2 bg-secondary-500 hover:bg-secondary-600 text-white font-semibold text-sm px-4 py-2.5 rounded-xl shadow-sm transition-colors whitespace-nowrap self-start sm:self-auto"
        >
          <PlusCircle size={17} />
          {t('አዲስ ቀጠሮ ያሲዙ', 'Book New Slot')}
        </button>
      </div>

      {/* Appointments List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {myAppointments.map((apt) => (
          <div
            key={apt.id}
            className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-4 hover:border-primary-200 transition-colors"
          >
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs font-bold text-primary-700 bg-primary-50 px-2.5 py-1 rounded">
                {apt.referenceNumber}
              </span>
              <span className="bg-green-100 text-green-800 text-[11px] font-bold px-2.5 py-0.5 rounded-full">
                {apt.status}
              </span>
            </div>

            <div>
              <h3 className="font-bold text-gray-900 text-base leading-snug">{apt.serviceName}</h3>
              <p className="text-xs text-gray-500 mt-1 flex items-center gap-1.5">
                <Building2 size={13} className="text-gray-400" />
                {apt.institutionName}
              </p>
            </div>

            <div className="pt-3 border-t border-gray-100 grid grid-cols-3 gap-2 text-xs">
              <div>
                <span className="text-gray-400 block text-[10px] uppercase font-bold">{t('ቀን', 'Date')}</span>
                <span className="font-semibold text-gray-800">{apt.date}</span>
              </div>
              <div>
                <span className="text-gray-400 block text-[10px] uppercase font-bold">{t('ሰዓት', 'Time')}</span>
                <span className="font-semibold text-gray-800">{apt.time}</span>
              </div>
              <div>
                <span className="text-gray-400 block text-[10px] uppercase font-bold">{t('መስኮት', 'Counter')}</span>
                <span className="font-semibold text-primary-700">{apt.counterNumber}</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Booking Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-5 animate-fade-in">
            <div className="flex items-center justify-between border-b pb-3">
              <h2 className="text-lg font-bold text-gray-900">{t('አዲስ ቀጠሮ ማስያዣ', 'Book Appointment Slot')}</h2>
              <button onClick={() => setModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleBook} className="space-y-4 text-sm">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  {t('ተቋም', 'Institution')}
                </label>
                <select
                  value={institutionId}
                  onChange={(e) => setInstitutionId(e.target.value)}
                  className="w-full p-2.5 border border-gray-300 rounded-lg text-xs outline-none bg-white text-gray-900"
                >
                  <option value="">-- {t('ሁሉንም ተቋማት', 'All Institutions')} --</option>
                  {institutions.map((inst: any) => (
                    <option key={inst.id} value={inst.id}>
                      {t(inst.nameAm, inst.nameEn)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  {t('አገልግሎት', 'Service')} *
                </label>
                <select
                  required
                  value={serviceId}
                  onChange={(e) => setServiceId(e.target.value)}
                  className="w-full p-2.5 border border-gray-300 rounded-lg text-xs outline-none bg-white text-gray-900"
                >
                  <option value="">-- {t('አገልግሎት ይምረጡ', 'Select Service')} --</option>
                  {services.map((svc: any) => (
                    <option key={svc.id} value={svc.id}>
                      {t(svc.nameAm, svc.nameEn)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    {t('ቀን', 'Date')} *
                  </label>
                  <input
                    type="date"
                    required
                    value={appointmentDate}
                    onChange={(e) => setAppointmentDate(e.target.value)}
                    className="w-full p-2 border border-gray-300 rounded-lg text-xs outline-none text-gray-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    {t('ሰዓት', 'Time')} *
                  </label>
                  <select
                    value={appointmentTime}
                    onChange={(e) => setAppointmentTime(e.target.value)}
                    className="w-full p-2 border border-gray-300 rounded-lg text-xs outline-none bg-white text-gray-900"
                  >
                    <option>08:30 AM</option>
                    <option>09:30 AM</option>
                    <option>10:30 AM</option>
                    <option>11:30 AM</option>
                    <option>02:00 PM</option>
                    <option>03:30 PM</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  {t('ማስታወሻ (አማራጭ)', 'Notes')}
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Additional context or requirements..."
                  className="w-full p-2 border border-gray-300 rounded-lg text-xs outline-none text-gray-900"
                />
              </div>

              <div className="pt-3 border-t flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 border rounded-lg text-xs font-semibold text-gray-600 hover:bg-gray-50"
                >
                  {t('ሰርዝ', 'Cancel')}
                </button>
                <button
                  type="submit"
                  disabled={booking}
                  className="px-5 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg text-xs font-bold shadow"
                >
                  {booking ? t('በመያዝ ላይ...', 'Booking...') : t('ቀጠሮ አረጋግጥ', 'Confirm Slot')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
