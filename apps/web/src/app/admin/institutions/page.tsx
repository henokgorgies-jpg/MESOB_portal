'use client';

import { useState } from 'react';
import useSWR from 'swr';
import { Building2, Search, PlusCircle, Pencil, Trash2, X } from 'lucide-react';
import { api, fetcher } from '@/lib/api';
import { useLanguage } from '@/contexts/language-context';
import { useAuth } from '@/contexts/auth-context';
import { toast } from 'sonner';

export default function AdminInstitutionsPage() {
  const [search, setSearch] = useState('');
  const { t } = useLanguage();
  const { isRole } = useAuth();
  const { data, error, isLoading, mutate } = useSWR(
    `/institutions/admin/all?limit=100&search=${encodeURIComponent(search)}`,
    fetcher,
  );
  const institutions: any[] = Array.isArray(data?.data) ? data.data : [];

  const canCreateOrRemove = isRole('super_admin', 'mesob_admin');
  const canEdit = isRole('super_admin', 'mesob_admin', 'institution_admin');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);
  const [confirmDeactivate, setConfirmDeactivate] = useState<any>(null);

  const [form, setForm] = useState({
    slug: '',
    nameAm: '',
    nameEn: '',
    acronym: '',
    description: '',
    phone: '',
    email: '',
    address: '',
    status: 'ACTIVE',
  });

  const openModal = (inst?: any) => {
    setModalError(null);
    if (inst) {
      setEditingId(inst.id);
      setForm({
        slug: inst.slug || '',
        nameAm: inst.nameAm || '',
        nameEn: inst.nameEn || '',
        acronym: inst.acronym || '',
        description: inst.description || '',
        phone: inst.phone || '',
        email: inst.email || '',
        address: inst.address || '',
        status: inst.status || 'ACTIVE',
      });
    } else {
      setEditingId(null);
      setForm({
        slug: '',
        nameAm: '',
        nameEn: '',
        acronym: '',
        description: '',
        phone: '',
        email: '',
        address: '',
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
        slug: form.slug.trim(),
        nameAm: form.nameAm.trim(),
        nameEn: form.nameEn.trim(),
        ...(form.acronym.trim() && { acronym: form.acronym.trim() }),
        ...(form.description.trim() && { description: form.description.trim() }),
        ...(form.phone.trim() && { phone: form.phone.trim() }),
        ...(form.email.trim() && { email: form.email.trim() }),
        ...(form.address.trim() && { address: form.address.trim() }),
      };
      if (editingId) {
        payload.status = form.status;
        await api.put(`/institutions/${editingId}`, payload);
        toast.success(t('ተቋሙ በተሳካ ሁኔታ ተዘምኗል።', 'Institution updated successfully.'));
      } else {
        await api.post('/institutions', payload);
        toast.success(t('አዲስ ተቋም በተሳካ ሁኔታ ተፈጥሯል።', 'Institution created successfully.'));
      }
      setModalOpen(false);
      await mutate();
    } catch (err: any) {
      const msg = err?.response?.data?.message || t('ተቋሙን ማስቀመጥ አልተቻለም።', 'Failed to save institution.');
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
      await api.delete(`/institutions/${confirmDeactivate.id}`);
      toast.success(t('ተቋሙ ቦዝኗል (Deactivated)።', 'Institution deactivated.'));
      setConfirmDeactivate(null);
      await mutate();
    } catch (err: any) {
      const msg = err?.response?.data?.message || t('ተቋሙን ማቦዘን አልተቻለም።', 'Failed to deactivate institution.');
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
            {t('አጋር የመንግሥት ተቋማት', 'Partner Government Institutions')}
          </h1>
          <p className="text-xs text-gray-500 mt-0.5">
            {t('ተሳታፊ መምሪያዎችን፣ ቢሮዎችንና የተመደቡ የአገልግሎት መስኮቶችን ያዋቅሩ', 'Configure participating departments, offices, and assigned service desks')}
          </p>
        </div>

        {canCreateOrRemove && (
          <button
            onClick={() => openModal()}
            className="inline-flex items-center gap-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-sm self-start sm:self-auto"
          >
            <PlusCircle size={15} />
            <span>{t('ተቋም ጨምር', 'Add Institution')}</span>
          </button>
        )}
      </div>

      <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm flex items-center gap-3">
        <Search size={16} className="text-gray-400" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t('ተቋማትን በስም ወይም በምህጻረ ቃል ያጣሩ...', 'Filter institutions by name or acronym...')}
          className="flex-1 text-xs outline-none text-gray-900"
        />
      </div>

      {isLoading ? (
        <div className="py-12 flex justify-center bg-white rounded-2xl border border-gray-200">
          <div className="w-7 h-7 border-2 border-slate-900 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : error ? (
        <div role="alert" className="bg-white rounded-2xl border border-red-200 p-8 text-center space-y-3">
          <p className="text-sm font-semibold text-red-700">
            {t('ተቋማትን ከአገልጋዩ መጫን አልተቻለም።', 'Failed to load institutions from server.')}
          </p>
          <button onClick={() => mutate()} className="px-4 py-2 bg-slate-900 text-white rounded-lg text-xs font-bold">
            {t('እንደገና ሞክር', 'Retry')}
          </button>
        </div>
      ) : institutions.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center text-sm text-gray-500">
          {t('ምንም ተቋም አልተገኘም።', 'No institutions matched your filter.')}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {institutions.map((inst: any) => (
            <div
              key={inst.id}
              className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 space-y-4 hover:border-slate-400 transition-colors flex flex-col justify-between"
            >
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <div className="w-12 h-12 bg-primary-50 rounded-xl flex items-center justify-center text-primary-700 flex-shrink-0">
                    <Building2 size={24} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-bold text-gray-900 text-sm leading-tight">
                      {t(inst.nameAm || inst.nameEn, inst.nameEn || inst.nameAm)}
                    </h3>
                    <p className="text-xs text-gray-400 mt-0.5">{inst.nameAm}</p>
                    {inst.acronym && (
                      <span className="inline-block text-[10px] bg-gray-100 text-gray-600 font-bold px-2 py-0.5 rounded mt-1">
                        {inst.acronym}
                      </span>
                    )}
                  </div>
                </div>

                <p className="text-xs text-gray-600 line-clamp-2">
                  {t(inst.descriptionAm || inst.description || '', inst.description || inst.descriptionAm || '')}
                </p>
              </div>

              <div className="pt-3 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500 gap-2">
                <span>
                  {t(`${inst._count?.services || 0} አገልግሎቶች`, `${inst._count?.services || 0} Services`)}
                </span>
                <div className="flex items-center gap-2">
                  <span
                    className={`font-bold px-2 py-0.5 rounded text-[11px] ${
                      inst.status === 'ACTIVE'
                        ? 'text-green-700 bg-green-50'
                        : 'text-red-700 bg-red-50'
                    }`}
                  >
                    {inst.status}
                  </span>
                  {canEdit && (
                    <button
                      onClick={() => openModal(inst)}
                      className="p-1.5 rounded-lg border border-gray-200 hover:bg-gray-100 text-gray-700"
                      aria-label={t('አርትዕ', 'Edit')}
                    >
                      <Pencil size={12} />
                    </button>
                  )}
                  {canCreateOrRemove && (
                    <button
                      onClick={() => setConfirmDeactivate(inst)}
                      className="p-1.5 rounded-lg border border-red-200 hover:bg-red-50 text-red-700"
                      aria-label={t('አቦዝን', 'Deactivate')}
                    >
                      <Trash2 size={12} />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h2 className="text-base font-bold text-gray-900">
                {editingId ? t('ተቋም ያስተካክሉ', 'Edit Institution') : t('አዲስ ተቋም ይመዝግቡ', 'Add Institution')}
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
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-gray-700 block mb-1">Slug *</label>
                  <input
                    required
                    value={form.slug}
                    onChange={(e) => setForm({ ...form, slug: e.target.value })}
                    placeholder="gurage-zone-office"
                    className="w-full p-2 border border-gray-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="font-semibold text-gray-700 block mb-1">{t('ምህጻረ ቃል', 'Acronym')}</label>
                  <input
                    value={form.acronym}
                    onChange={(e) => setForm({ ...form, acronym: e.target.value })}
                    className="w-full p-2 border border-gray-300 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold text-gray-700 block mb-1">{t('ስም (አማርኛ) *', 'Name (Amharic) *')}</label>
                <input
                  required
                  value={form.nameAm}
                  onChange={(e) => setForm({ ...form, nameAm: e.target.value })}
                  className="w-full p-2 border border-gray-300 rounded-lg"
                />
              </div>

              <div>
                <label className="font-semibold text-gray-700 block mb-1">{t('ስም (እንግሊዝኛ) *', 'Name (English) *')}</label>
                <input
                  required
                  value={form.nameEn}
                  onChange={(e) => setForm({ ...form, nameEn: e.target.value })}
                  className="w-full p-2 border border-gray-300 rounded-lg"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-gray-700 block mb-1">{t('ስልክ', 'Phone')}</label>
                  <input
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="w-full p-2 border border-gray-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="font-semibold text-gray-700 block mb-1">{t('ኢሜይል', 'Email')}</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full p-2 border border-gray-300 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold text-gray-700 block mb-1">{t('መግለጫ', 'Description')}</label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full p-2 border border-gray-300 rounded-lg"
                />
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

      {/* Confirm Deactivation Modal */}
      {confirmDeactivate && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <h2 className="text-base font-bold text-gray-900">
              {t('ተቋሙን ማቦዘን ያረጋግጡ', 'Confirm Institution Deactivation')}
            </h2>
            <p className="text-xs text-gray-600">
              {t(
                `ተቋም "${confirmDeactivate.nameAm}" ን ለማቦዘን እርግጠኛ ነዎት?`,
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
