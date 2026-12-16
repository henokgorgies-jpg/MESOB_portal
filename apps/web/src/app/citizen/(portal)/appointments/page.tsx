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
  const [appointmentTime, setAppointmentTime] = useState('08:30 AM');
  const [notes, setNotes] = useState('');
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const { data: instData } = useSWR('/institutions?limit=50', fetcher);
  const { data: svcData } = useSWR(
    institutionId ? `/services?institutionId=${institutionId}&limit=50` : '/services?limit=50',
    fetcher
  );
  const {
    data: appointmentsData,
    error: appointmentsError,
    isLoading: appointmentsLoading,
    mutate: refreshAppointments,
  } = useSWR('/appointments/my?limit=50', fetcher);

  const institutions = instData?.data || [];
  const services = svcData?.data || [];
  const myAppointments: any[] = Array.isArray(appointmentsData?.data) ? appointmentsData.data : [];
  const todayIso = new Date().toISOString().slice(0, 10);

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!serviceId || !appointmentDate || !appointmentTime) {
      toast.error(t('እባክዎ ሁሉንም መረጃዎች ይሙሉ', 'Please select service, date and time'));
      return;
    }

    setBooking(true);
    try {
      await api.post('/appointments', {
        serviceId,
        appointmentDate,
        appointmentTime,
        notes: notes.trim() || undefined,
      });

      await refreshAppointments();
      toast.success(t('ቀጠሮዎ በተሳካ ሁኔታ ተይዟል!', 'Appointment booked successfully!'));
      setModalOpen(false);
      setServiceId('');
      setAppointmentDate('');
      setNotes('');
    } catch (err: any) {
      const msg = err?.response?.data?.message || 'Booking failed. Try again.';
      toast.error(Array.isArray(msg) ? msg.join(', ') : String(msg));
    } finally {
      setBooking(false);
    }
  };

  const handleCancel = async (id: string) => {
    setCancellingId(id);
    try {
      await api.put(`/appointments/${id}/cancel`);
      toast.success(t('ቀጠሮው ተሰርዟል።', 'Appointment cancelled.'));
      await refreshAppointments();
    } catch (err: any) {
      const msg = err?.response?.data?.message || t('ቀጠሮውን መሰረዝ አልተቻለም።', 'Failed to cancel appointment.');
      toast.error(Array.isArray(msg) ? msg.join(', ') : String(msg));
    } finally {
      setCancellingId(null);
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
      {appointmentsLoading ? (
        <div className="py-12 flex justify-center bg-white rounded-2xl border border-gray-100">
          <div className="w-7 h-7 border-2 border-primary-600 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : appointmentsError ? (
        <div role="alert" className="bg-white rounded-2xl border border-red-200 p-8 text-center space-y-3">
          <p className="text-sm font-semibold text-red-700">
            {t('ቀጠሮዎችን ከአገልጋዩ መጫን አልተቻለም።', 'Failed to load appointments from server.')}
          </p>
          <button
            onClick={() => refreshAppointments()}
            className="px-4 py-2 bg-primary-600 text-white rounded-lg text-xs font-bold"
          >
            {t('እንደገና ሞክር', 'Retry')}
          </button>
        </div>
      ) : myAppointments.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center space-y-2">
          <CalendarIcon size={40} className="mx-auto text-gray-300" />
          <p className="text-sm font-semibold text-gray-600">
            {t('ምንም የተያዘ ቀጠሮ የለም', 'No scheduled appointments found')}
          </p>
          <p className="text-xs text-gray-400">
            {t('አዲስ ቀጠሮ ለማስያዝ ከላይ ያለውን ቁልፍ ይጫኑ።', 'Use Book New Slot above to reserve an in-person service session.')}
          </p>
        </div>
      ) : (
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
              <span
                className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                  apt.status === 'CANCELLED'
                    ? 'bg-red-100 text-red-700'
                    : apt.status === 'COMPLETED'
                    ? 'bg-blue-100 text-blue-800'
                    : 'bg-green-100 text-green-800'
                }`}
              >
                {apt.status}
              </span>
            </div>

            <div>
              <h3 className="font-bold text-gray-900 text-base leading-snug">
                {t(apt.service?.nameAm || apt.service?.nameEn, apt.service?.nameEn || apt.service?.nameAm)}
              </h3>
              <p className="text-xs text-gray-500 mt-1 flex items-center gap-1.5">
                <Building2 size={13} className="text-gray-400" />
                {t(apt.institution?.nameAm || apt.institution?.nameEn, apt.institution?.nameEn || apt.institution?.nameAm)}
              </p>
            </div>

            <div className="pt-3 border-t border-gray-100 grid grid-cols-3 gap-2 text-xs">
              <div>
                <span className="text-gray-400 block text-[10px] uppercase font-bold">{t('ቀን', 'Date')}</span>
                <span className="font-semibold text-gray-800">
                  {apt.appointmentDate ? formatDate(apt.appointmentDate) : '—'}
                </span>
              </div>
              <div>
                <span className="text-gray-400 block text-[10px] uppercase font-bold">{t('ሰዓት', 'Time')}</span>
                <span className="font-semibold text-gray-800">{apt.appointmentTime}</span>
              </div>
              <div>
                <span className="text-gray-400 block text-[10px] uppercase font-bold">{t('መስኮት', 'Counter')}</span>
                <span className="font-semibold text-primary-700">
                  {apt.counter?.number || t('በቦታው ይመደባል', 'Assigned on arrival')}
                </span>
              </div>
            </div>

            {(apt.status === 'PENDING' || apt.status === 'CONFIRMED' || apt.status === 'RESCHEDULED') && (
              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  disabled={cancellingId === apt.id}
                  onClick={() => handleCancel(apt.id)}
                  className="text-xs font-semibold text-red-600 hover:text-red-800 disabled:opacity-50"
                >
                  {cancellingId === apt.id ? t('በመሰረዝ ላይ...', 'Cancelling...') : t('ቀጠሮ ሰርዝ', 'Cancel Appointment')}
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
      )}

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
                    min={todayIso}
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
