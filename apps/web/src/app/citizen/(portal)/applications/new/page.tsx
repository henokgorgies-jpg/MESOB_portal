'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import useSWR from 'swr';
import Link from 'next/link';
import {
  FileText,
  Upload,
  CheckCircle,
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Building2,
  Clock,
  DollarSign
} from 'lucide-react';
import { fetcher, api } from '@/lib/api';
import { useLanguage } from '@/contexts/language-context';
import { formatCurrency } from '@/lib/utils';
import { toast } from 'sonner';

export default function NewApplicationPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const serviceIdParam = searchParams.get('serviceId');
  const { t } = useLanguage();

  const [selectedServiceId, setSelectedServiceId] = useState(serviceIdParam || '');
  const [formData, setFormData] = useState<Record<string, string>>({});
  const [files, setFiles] = useState<Record<string, File>>({});
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Fetch online-available services
  const { data: servicesData } = useSWR('/services?isOnlineAvailable=true&limit=100', fetcher);
  const services = servicesData?.data || [];

  // Find currently selected service
  const currentService = services.find((s: any) => s.id === selectedServiceId);

  useEffect(() => {
    if (serviceIdParam) setSelectedServiceId(serviceIdParam);
  }, [serviceIdParam]);

  const handleInputChange = (field: string, val: string) => {
    setFormData((prev) => ({ ...prev, [field]: val }));
  };

  const handleFileChange = (reqId: string, file: File | null) => {
    if (!file) {
      setFiles((prev) => {
        const next = { ...prev };
        delete next[reqId];
        return next;
      });
      return;
    }
    const lower = file.name.toLowerCase();
    const validExt =
      lower.endsWith('.pdf') ||
      lower.endsWith('.jpg') ||
      lower.endsWith('.jpeg') ||
      lower.endsWith('.png');
    if (!validExt) {
      toast.error(t('የሚፈቀዱ ፋይሎች PDF, JPG, PNG ብቻ ናቸው።', 'Only PDF, JPG, or PNG files are allowed.'));
      return;
    }
    if (file.size <= 0 || file.size > 5 * 1024 * 1024) {
      toast.error(t('የፋይል መጠን ከ 5MB መብለጥ የለበትም።', 'File size must be between 1 byte and 5 MB.'));
      return;
    }
    setFiles((prev) => ({ ...prev, [reqId]: file }));
  };

  const handleSubmit = async (isDraft = false) => {
    if (!selectedServiceId) {
      toast.error(t('እባክዎ አገልግሎት ይምረጡ', 'Please select a service first'));
      return;
    }

    const requirementsList =
      currentService?.requirements?.length > 0
        ? currentService.requirements
        : [];
    if (!isDraft) {
      for (const req of requirementsList) {
        if (req.isMandatory && !files[req.id]) {
          toast.error(
            `${t('አስገዳጅ ሰነድ ይጎድላል:', 'Missing required document:')} ${t(req.nameAm, req.nameEn)}`,
          );
          return;
        }
      }
    }

    setSubmitting(true);
    let createdAppId: string | null = null;
    try {
      const fieldValues = Object.entries(formData).map(([k, v]) => ({
        fieldName: k,
        fieldValue: v,
      }));

      // 1. Create Application
      const createRes = await api.post('/applications', {
        serviceId: selectedServiceId,
        fieldValues,
        notes,
      });

      const newApp = createRes.data.data;
      createdAppId = newApp.id;

      // 2. Upload selected supporting documents cleanly before final submission
      const fileEntries = Object.entries(files);
      for (const [docType, file] of fileEntries) {
        const body = new FormData();
        body.append('file', file);
        body.append('documentType', docType);
        await api.post(`/applications/${newApp.id}/documents`, body);
      }

      // 3. If submitting immediately, call submit endpoint
      if (!isDraft) {
        await api.put(`/applications/${newApp.id}/submit`);
        toast.success(t('ማመልከቻዎ በተሳካ ሁኔታ ገብቷል!', 'Application submitted successfully!'));
      } else {
        toast.info(t('ረቂቅ ማመልከቻ ተቀምጧል', 'Application draft saved.'));
      }

      router.push(`/citizen/applications/${newApp.id}`);
    } catch (err: any) {
      const msg = err?.response?.data?.message || 'Failed to save or upload application. Try again.';
      const text = Array.isArray(msg) ? msg.join(', ') : String(msg);
      toast.error(text);
      if (createdAppId) {
        router.push(`/citizen/applications/${createdAppId}`);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center gap-2 text-sm text-gray-500">
        <Link href="/citizen/applications" className="hover:text-primary-600 flex items-center gap-1">
          <ArrowLeft size={15} />
          {t('ወደ ማመልከቻዎች ተመለስ', 'Back to Applications')}
        </Link>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 sm:p-8">
        <h1 className="text-xl sm:text-2xl font-bold text-gray-900 mb-2">
          {t('አዲስ የመንግሥት አገልግሎት ማመልከቻ', 'New Public Service Application')}
        </h1>
        <p className="text-xs sm:text-sm text-gray-500 mb-6">
          {t(
            'መረጃዎችን በትክክል በመሙላት እና ሰነዶችን በማያያዝ ማመልከቻዎን በዲጂታል መንገድ ያቅርቡ።',
            'Please fill all required inputs accurately. Your request will be reviewed by authorized officers.'
          )}
        </p>

        {/* Step 1: Select Service */}
        <div className="mb-8">
          <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">
            1. {t('የሚፈልጉትን አገልግሎት ይምረጡ', 'Select Service')} *
          </label>
          <select
            value={selectedServiceId}
            onChange={(e) => setSelectedServiceId(e.target.value)}
            className="w-full p-3 border border-gray-300 rounded-xl text-sm font-medium text-gray-900 focus:ring-2 focus:ring-primary-500 outline-none bg-white"
          >
            <option value="">-- {t('አገልግሎት ይምረጡ', 'Choose an authorized service')} --</option>
            {services.map((svc: any) => (
              <option key={svc.id} value={svc.id}>
                [{svc.code}] {t(svc.nameAm, svc.nameEn)} — {svc.institution?.nameEn}
              </option>
            ))}
          </select>
        </div>

        {currentService && (
          <div className="mb-8 p-4 bg-primary-50/60 rounded-xl border border-primary-100 flex flex-wrap gap-6 text-xs text-primary-900">
            <div className="flex items-center gap-2">
              <Building2 size={16} className="text-primary-700" />
              <span>{t(currentService.institution?.nameAm, currentService.institution?.nameEn)}</span>
            </div>
            <div className="flex items-center gap-2">
              <Clock size={16} className="text-primary-700" />
              <span>{currentService.processingDays} {t('የሥራ ቀናት', 'processing days')}</span>
            </div>
            <div className="flex items-center gap-2">
              <DollarSign size={16} className="text-primary-700" />
              <span>
                {currentService.fees == null || currentService.fees === 0
                  ? t('ነጻ', 'Free')
                  : formatCurrency(Number(currentService.fees))}
              </span>
            </div>
          </div>
        )}

        {/* Step 2: Information form */}
        {currentService && (
          <div className="space-y-6">
            <div>
              <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-3">
                2. {t('የማመልከቻ መረጃዎች', 'Applicant Details & Purpose')}
              </label>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    {t('የማመልከቻ ምክንያት / ዝርዝር መግለጫ', 'Application Purpose / Description')} *
                  </label>
                  <textarea
                    rows={4}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder={t(
                      'ለዚህ አገልግሎት ያመለከቱበትን ምክንያት እና ዝርዝር ሁኔታ ይግለጹ...',
                      'State the details of your service request...'
                    )}
                    className="w-full p-3 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-primary-500 outline-none text-gray-900"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      {t('የመኖሪያ ቀበሌ / አካባቢ', 'Kebele / Neighborhood')}
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Kebele 02, Wolkite"
                      value={formData['kebele'] || ''}
                      onChange={(e) => handleInputChange('kebele', e.target.value)}
                      className="w-full p-2.5 border border-gray-300 rounded-lg text-sm text-gray-900 focus:ring-2 focus:ring-primary-500 outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      {t('የመታወቂያ ቁጥር (ካለ)', 'Kebele ID / Fayda No (If available)')}
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. WK-12948"
                      value={formData['nationalId'] || ''}
                      onChange={(e) => handleInputChange('nationalId', e.target.value)}
                      className="w-full p-2.5 border border-gray-300 rounded-lg text-sm text-gray-900 focus:ring-2 focus:ring-primary-500 outline-none"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Step 3: Required documents attachment */}
            <div>
              <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-3">
                3. {t('አስፈላጊ ሰነዶች ማያያዣ', 'Supporting Documents')}
              </label>

              <div className="space-y-3">
                {(currentService.requirements?.length > 0
                  ? currentService.requirements
                  : [
                      { id: 'id_card', nameAm: 'የታደሰ የቀበሌ መታወቂያ', nameEn: 'Valid Kebele ID Card', isMandatory: true },
                      { id: 'photo', nameAm: 'የቅርብ ጊዜ ጉርድ ፎቶግራፍ', nameEn: 'Recent Passport Size Photo', isMandatory: true },
                    ]
                ).map((req: any) => (
                  <div
                    key={req.id}
                    className="p-4 border border-dashed border-gray-300 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-gray-50/50"
                  >
                    <div>
                      <p className="text-xs font-bold text-gray-800">
                        {t(req.nameAm, req.nameEn)}{' '}
                        {req.isMandatory && <span className="text-red-500">*</span>}
                      </p>
                      <p className="text-[11px] text-gray-500">PDF, JPG, PNG (Max 5MB)</p>
                    </div>

                    <div>
                      <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-gray-300 hover:border-primary-500 text-gray-700 rounded-lg text-xs font-semibold shadow-sm transition-colors">
                        <Upload size={14} className="text-primary-600" />
                        <span>
                          {files[req.id] ? files[req.id].name : t('ፋይል ምረጥ', 'Browse File')}
                        </span>
                        <input
                          type="file"
                          accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                          className="hidden"
                          onChange={(e) => handleFileChange(req.id, e.target.files?.[0] || null)}
                        />
                      </label>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Action buttons */}
            <div className="pt-6 border-t border-gray-200 flex flex-wrap gap-3 justify-end">
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleSubmit(true)}
                className="px-5 py-2.5 rounded-xl border border-gray-300 text-gray-700 hover:bg-gray-50 text-xs font-bold transition-colors"
              >
                {t('ረቂቅ አስቀምጥ', 'Save as Draft')}
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleSubmit(false)}
                className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-xs font-bold shadow transition-colors disabled:opacity-70"
              >
                {submitting ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <span>{t('ማመልከቻውን አስገባ', 'Submit Application')}</span>
                    <ArrowRight size={14} />
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
