'use client';

import { useState } from 'react';
import useSWR from 'swr';
import {
  Search,
  PlusCircle,
  Wifi,
  WifiOff,
  Pencil,
  Trash2,
  X,
} from 'lucide-react';
import { api, fetcher } from '@/lib/api';
import { formatCurrency } from '@/lib/utils';
import { useLanguage } from '@/contexts/language-context';
import { useAuth } from '@/contexts/auth-context';
import { toast } from 'sonner';

export default function AdminServicesPage() {
  const [search, setSearch] = useState('');
  const { t } = useLanguage();
  const { isRole } = useAuth();
  const { data, error, isLoading, mutate } = useSWR(
    `/services/admin/all?limit=100&search=${encodeURIComponent(search)}`,
    fetcher,
  );
  const { data: instData } = useSWR('/institutions/admin/all?limit=100', fetcher);
  const { data: categoriesData } = useSWR('/services/categories', fetcher);

  const services: any[] = Array.isArray(data?.data) ? data.data : [];
  const institutions: any[] = Array.isArray(instData?.data) ? instData.data : [];
  const categories: any[] = Array.isArray(categoriesData) ? categoriesData : [];

  const canManage = isRole('super_admin', 'mesob_admin', 'institution_admin');
  const canDeactivate = isRole('super_admin', 'mesob_admin');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);
  const [confirmDeactivate, setConfirmDeactivate] = useState<any>(null);

  const [form, setForm] = useState({
    nameAm: '',
    nameEn: '',
    institutionId: '',
    categoryId: '',
    descriptionEn: '',
    descriptionAm: '',
    fees: '',
    processingDays: '',
    deliveryMode: 'BOTH',
    isOnlineAvailable: true,
    requiresAppointment: false,
    status: 'ACTIVE',
  });

  const openModal = (svc?: any) => {
    setModalError(null);
    if (svc) {
      setEditingId(svc.id);
      setForm({
        nameAm: svc.nameAm || '',
        nameEn: svc.nameEn || '',
        institutionId: svc.institutionId || svc.institution?.id || '',
        categoryId: svc.categoryId || svc.category?.id || '',
        descriptionEn: svc.descriptionEn || '',
        descriptionAm: svc.descriptionAm || '',
        fees: svc.fees != null ? String(svc.fees) : '',
        processingDays: svc.processingDays != null ? String(svc.processingDays) : '',
        deliveryMode: svc.deliveryMode || 'BOTH',
        isOnlineAvailable: Boolean(svc.isOnlineAvailable),
        requiresAppointment: Boolean(svc.requiresAppointment),
        status: svc.status || 'ACTIVE',
      });
    } else {
      setEditingId(null);
      setForm({
        nameAm: '',
        nameEn: '',
        institutionId: institutions[0]?.id || '',
        categoryId: categories[0]?.id || '',
        descriptionEn: '',
        descriptionAm: '',
        fees: '',
        processingDays: '',
        deliveryMode: 'BOTH',
        isOnlineAvailable: true,
        requiresAppointment: false,
        status: 'ACTIVE',
      });
    }
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setModalError(null);
    try {
      const payload: Record<string, unknown> = {
        nameAm: form.nameAm.trim(),
        nameEn: form.nameEn.trim(),
        ...(form.categoryId && { categoryId: form.categoryId }),
        ...(form.descriptionEn.trim() && { descriptionEn: form.descriptionEn.trim() }),
        ...(form.descriptionAm.trim() && { descriptionAm: form.descriptionAm.trim() }),
        ...(form.fees !== '' && { fees: Number(form.fees) }),
        ...(form.processingDays !== '' && { processingDays: Number(form.processingDays) }),
        deliveryMode: form.deliveryMode,
        isOnlineAvailable: form.isOnlineAvailable,
        requiresAppointment: form.requiresAppointment,
      };
      if (editingId) {
        payload.status = form.status;
        await api.put(`/services/${editingId}`, payload);
        toast.success(t('አገልግሎቱ በተሳካ ሁኔታ ተዘምኗል።', 'Service updated successfully.'));
      } else {
        payload.institutionId = form.institutionId;
        await api.post('/services', payload);
        toast.success(t('አዲስ አገልግሎት ተፈጥሯል።', 'Service created successfully.'));
      }
      setModalOpen(false);
      await mutate();
    } catch (err: any) {
      const msg = err?.response?.data?.message || t('አገልግሎቱን ማስቀመጥ አልተቻለም።', 'Failed to save service.');
      const text = Array.isArray(msg) ? msg.join(', ') : String(msg);
      setModalError(text);
      toast.error(text);
    } finally {
      setSaving(false);
    }
  };

  const handleDeactivate = async () => {
    if (!confirmDeactivate) return;
    setSaving(true);
    try {
      await api.delete(`/services/${confirmDeactivate.id}`);
      toast.success(t('አገልግሎቱ ቦዝኗል (Deactivated)።', 'Service deactivated.'));
      setConfirmDeactivate(null);
      await mutate();
    } catch (err: any) {
      const msg = err?.response?.data?.message || t('አገልግሎቱን ማቦዘን አልተቻለም።', 'Failed to deactivate service.');
      toast.error(Array.isArray(msg) ? msg.join(', ') : String(msg));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            {t('የሕዝብ አገልግሎቶች ካታሎግ', 'Public Services Catalogue')}
          </h1>
          <p className="text-xs text-gray-500 mt-0.5">
            {t('የዜጎችን ብቁነት፣ የሂደት ጊዜ፣ ሕጋዊ መሠረትና ክፍያዎችን ያዋቅሩ', 'Configure citizen eligibility, processing SLAs, legal basis, and fees')}
          </p>
        </div>

        {canManage && (
          <button
            onClick={() => openModal()}
            className="inline-flex items-center gap-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-sm self-start sm:self-auto"
          >
            <PlusCircle size={15} />
            <span>{t('አገልግሎት ጨምር', 'Add Service')}</span>
          </button>
        )}
      </div>

      <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm flex items-center gap-3">
        <Search size={16} className="text-gray-400" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t('አገልግሎቶችን በኮድ፣ በርዕስ ወይም በቁልፍ ቃላት ይፈልጉ...', 'Search services by code, title, or keywords...')}
          className="flex-1 text-xs outline-none text-gray-900"
        />
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="py-12 flex justify-center">
            <div className="w-7 h-7 border-2 border-slate-900 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : error ? (
          <div role="alert" className="p-8 text-center space-y-3">
            <p className="text-sm font-semibold text-red-700">
              {t('አገልግሎቶችን ከአገልጋዩ መጫን አልተቻለም።', 'Failed to load services from server.')}
            </p>
            <button onClick={() => mutate()} className="px-4 py-2 bg-slate-900 text-white rounded-lg text-xs font-bold">
              {t('እንደገና ሞክር', 'Retry')}
            </button>
          </div>
        ) : services.length === 0 ? (
          <div className="p-12 text-center text-sm text-gray-500">
            {t('ምንም አገልግሎት አልተገኘም።', 'No services found.')}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-gray-50/80 border-b border-gray-200 text-gray-500 uppercase tracking-wider font-semibold">
                  <th className="py-3 px-4">{t('ኮድ', 'Code')}</th>
                  <th className="py-3 px-4">{t('የአገልግሎት ርዕስ', 'Service Title')}</th>
                  <th className="py-3 px-4">{t('ተቋም', 'Institution')}</th>
                  <th className="py-3 px-4 text-center">{t('ዘዴ', 'Mode')}</th>
                  <th className="py-3 px-4 text-center">{t('ሁኔታ', 'Status')}</th>
                  <th className="py-3 px-4 text-right">{t('ክፍያ', 'Fee')}</th>
                  <th className="py-3 px-4 text-right">{t('እርምጃ', 'Actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 font-medium">
                {services.map((svc: any) => (
                  <tr key={svc.id} className="hover:bg-gray-50/80 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-bold text-primary-700">{svc.code}</td>
                    <td className="py-3.5 px-4">
                      <p className="font-bold text-gray-900">{t(svc.nameAm || svc.nameEn, svc.nameEn || svc.nameAm)}</p>
                      <p className="text-[10px] text-gray-400">{svc.nameAm}</p>
                    </td>
                    <td className="py-3.5 px-4 text-gray-600">
                      {t(svc.institution?.nameAm || svc.institution?.nameEn, svc.institution?.nameEn || svc.institution?.nameAm)}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      {svc.isOnlineAvailable ? (
                        <span className="inline-flex items-center gap-1 text-[10px] bg-green-50 text-green-700 border border-green-200 px-2 py-0.5 rounded-full font-bold">
                          <Wifi size={10} /> {t('ኦንላይን', 'Online')}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[10px] bg-gray-50 text-gray-600 border border-gray-200 px-2 py-0.5 rounded-full font-bold">
                          <WifiOff size={10} /> {t('በአካል', 'In Person')}
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          svc.status === 'ACTIVE'
                            ? 'bg-green-50 text-green-700'
                            : 'bg-red-50 text-red-700'
                        }`}
                      >
                        {svc.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right font-bold text-secondary-600">
                      {svc.fees == null
                        ? t('ከቢሮው ያረጋግጡ', 'Confirm with office')
                        : Number(svc.fees) === 0
                        ? t('ነጻ', 'Free')
                        : formatCurrency(Number(svc.fees))}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {canManage && (
                          <button
                            onClick={() => openModal(svc)}
                            className="p-1.5 rounded-lg border border-gray-200 hover:bg-gray-100 text-gray-700"
                            aria-label={t('አርትዕ', 'Edit')}
                          >
                            <Pencil size={12} />
                          </button>
                        )}
                        {canDeactivate && (
                          <button
                            onClick={() => setConfirmDeactivate(svc)}
                            className="p-1.5 rounded-lg border border-red-200 hover:bg-red-50 text-red-700"
                            aria-label={t('አቦዝን', 'Deactivate')}
                          >
                            <Trash2 size={12} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h2 className="text-base font-bold text-gray-900">
                {editingId ? t('አገልግሎት ያስተካክሉ', 'Edit Service') : t('አዲስ አገልግሎት ያክሉ', 'Add Service')}
              </h2>
              <button onClick={() => setModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X size={18} />
              </button>
            </div>

            {modalError && (
              <div role="alert" className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
                {modalError}
              </div>
            )}

            <form onSubmit={handleSave} className="space-y-3 text-xs">
              {!editingId && (
                <div>
                  <label className="font-semibold text-gray-700 block mb-1">{t('ተቋም *', 'Institution *')}</label>
                  <select
                    required
                    value={form.institutionId}
                    onChange={(e) => setForm({ ...form, institutionId: e.target.value })}
                    className="w-full p-2 border border-gray-300 rounded-lg bg-white"
                  >
                    <option value="">-- {t('ተቋም ይምረጡ', 'Select Institution')} --</option>
                    {institutions.map((inst) => (
                      <option key={inst.id} value={inst.id}>
                        {t(inst.nameAm, inst.nameEn)}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="font-semibold text-gray-700 block mb-1">{t('ምድብ', 'Category')}</label>
                <select
                  value={form.categoryId}
                  onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                  className="w-full p-2 border border-gray-300 rounded-lg bg-white"
                >
                  <option value="">-- {t('ያለ ምድብ', 'Uncategorized')} --</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {t(cat.nameAm, cat.nameEn)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-semibold text-gray-700 block mb-1">{t('የአገልግሎት ስም (አማርኛ) *', 'Name (Amharic) *')}</label>
                <input
                  required
                  value={form.nameAm}
                  onChange={(e) => setForm({ ...form, nameAm: e.target.value })}
                  className="w-full p-2 border border-gray-300 rounded-lg"
                />
              </div>

              <div>
                <label className="font-semibold text-gray-700 block mb-1">{t('የአገልግሎት ስም (እንግሊዝኛ) *', 'Name (English) *')}</label>
                <input
                  required
                  value={form.nameEn}
                  onChange={(e) => setForm({ ...form, nameEn: e.target.value })}
                  className="w-full p-2 border border-gray-300 rounded-lg"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="font-semibold text-gray-700 block mb-1">{t('ክፍያ (ETB)', 'Fee (ETB)')}</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.fees}
                    onChange={(e) => setForm({ ...form, fees: e.target.value })}
                    className="w-full p-2 border border-gray-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="font-semibold text-gray-700 block mb-1">{t('ቀናት', 'SLA Days')}</label>
                  <input
                    type="number"
                    min="0"
                    value={form.processingDays}
                    onChange={(e) => setForm({ ...form, processingDays: e.target.value })}
                    className="w-full p-2 border border-gray-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="font-semibold text-gray-700 block mb-1">{t('ዘዴ', 'Delivery Mode')}</label>
                  <select
                    value={form.deliveryMode}
                    onChange={(e) => setForm({ ...form, deliveryMode: e.target.value })}
                    className="w-full p-2 border border-gray-300 rounded-lg bg-white"
                  >
                    <option value="ONLINE">ONLINE</option>
                    <option value="IN_PERSON">IN_PERSON</option>
                    <option value="BOTH">BOTH</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap gap-4 pt-1">
                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={form.isOnlineAvailable}
                    onChange={(e) => setForm({ ...form, isOnlineAvailable: e.target.checked })}
                  />
                  <span>{t('ኦንላይን ይገኛል', 'Online Application Enabled')}</span>
                </label>
                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={form.requiresAppointment}
                    onChange={(e) => setForm({ ...form, requiresAppointment: e.target.checked })}
                  />
                  <span>{t('ቀጠሮ ያስፈልጋል', 'Requires Appointment')}</span>
                </label>
              </div>

              {editingId && (
                <div>
                  <label className="font-semibold text-gray-700 block mb-1">{t('ሁኔታ', 'Status')}</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                    className="w-full p-2 border border-gray-300 rounded-lg bg-white"
                  >
                    <option value="ACTIVE">ACTIVE</option>
                    <option value="INACTIVE">INACTIVE</option>
                    <option value="SUSPENDED">SUSPENDED</option>
                  </select>
                </div>
              )}

              <div className="pt-3 border-t flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 border rounded-lg font-semibold text-gray-600"
                >
                  {t('ሰርዝ', 'Cancel')}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 bg-slate-900 text-white rounded-lg font-bold disabled:opacity-60"
                >
                  {saving ? t('በማስቀመጥ ላይ...', 'Saving...') : t('አስቀምጥ', 'Save')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirm Deactivation */}
      {confirmDeactivate && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <h2 className="text-base font-bold text-gray-900">
              {t('አገልግሎቱን ማቦዘን ያረጋግጡ', 'Confirm Service Deactivation')}
            </h2>
            <p className="text-xs text-gray-600">
              {t(
                `አገልግሎት "${confirmDeactivate.nameAm}" ን ለማቦዘን እርግጠኛ ነዎት?`,
                `Are you sure you want to deactivate "${confirmDeactivate.nameEn}"?`,
              )}
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setConfirmDeactivate(null)}
                className="px-4 py-2 border rounded-lg text-xs font-semibold text-gray-600"
              >
                {t('ሰርዝ', 'Cancel')}
              </button>
              <button
                disabled={saving}
                onClick={handleDeactivate}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-bold"
              >
                {t('አቦዝን', 'Deactivate')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
