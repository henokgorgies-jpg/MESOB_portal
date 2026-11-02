'use client';

import { useState } from 'react';
import { Search, ShieldAlert, CheckCircle, Clock, ArrowRight, MessageSquare } from 'lucide-react';
import { api } from '@/lib/api';
import { useLanguage } from '@/contexts/language-context';
import { formatDate } from '@/lib/utils';
import { toast } from 'sonner';

export default function PublicComplaintsPage() {
  const { t } = useLanguage();
  const [refNumber, setRefNumber] = useState('');
  const [searching, setSearching] = useState(false);
  const [record, setRecord] = useState<any>(null);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!refNumber) return;

    setSearching(true);
    setRecord(null);
    try {
      const res = await api.get(`/complaints/track/${refNumber.trim()}`);
      setRecord(res.data.data);
    } catch {
      toast.error(t('ይህ የማጣቀሻ ቁጥር ያለው ቅሬታ አልተገኘም', 'No complaint found with this reference number'));
    } finally {
      setSearching(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-3xl mx-auto px-4 space-y-8">
        <div className="text-center space-y-3">
          <div className="w-12 h-12 bg-amber-100 rounded-full flex items-center justify-center text-amber-700 mx-auto">
            <ShieldAlert size={26} />
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900">
            {t('የቅሬታ ክትትል እና አስተያየት', 'Complaint Tracking & Feedback')}
          </h1>
          <p className="text-sm text-gray-500 max-w-lg mx-auto">
            {t(
              'ያስገቡትን ቅሬታ ሁኔታ በማጣቀሻ ቁጥርዎ (CMP-...) እዚህ መከታተል ይችላሉ።',
              'Track the review and resolution progress of your filed complaint using your tracking code.'
            )}
          </p>
        </div>

        {/* Search tracking bar */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 sm:p-8">
          <form onSubmit={handleTrack} className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search size={18} className="absolute left-3.5 top-3.5 text-gray-400" />
              <input
                type="text"
                required
                value={refNumber}
                onChange={(e) => setRefNumber(e.target.value)}
                placeholder="e.g. CMP-1718293-XXXX"
                className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl text-sm font-mono text-gray-900 focus:ring-2 focus:ring-primary-500 outline-none uppercase"
              />
            </div>
            <button
              type="submit"
              disabled={searching}
              className="px-6 py-3 bg-primary-600 hover:bg-primary-700 text-white font-bold text-xs rounded-xl shadow transition-colors flex items-center justify-center gap-2"
            >
              {searching ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <span>{t('ፈልግ', 'Track Status')}</span>
                  <ArrowRight size={15} />
                </>
              )}
            </button>
          </form>

          {/* Search result display */}
          {record && (
            <div className="mt-8 pt-6 border-t border-gray-100 space-y-5 animate-fade-in">
              <div className="flex items-center justify-between">
                <div>
                  <span className="font-mono text-xs font-bold text-primary-700 bg-primary-50 px-3 py-1 rounded-md">
                    {record.referenceNumber}
                  </span>
                  <h3 className="font-bold text-gray-900 text-base mt-2">{record.subject}</h3>
                </div>
                <span className="text-xs font-bold bg-amber-100 text-amber-800 px-3 py-1 rounded-full">
                  {record.status}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs text-gray-600 bg-gray-50 p-4 rounded-xl">
                <div>
                  <span className="text-gray-400 block font-semibold">{t('ምድብ', 'Category')}</span>
                  <span className="font-medium text-gray-800">{record.category}</span>
                </div>
                <div>
                  <span className="text-gray-400 block font-semibold">{t('የቀረበበት ቀን', 'Date Filed')}</span>
                  <span className="font-medium text-gray-800">{formatDate(record.createdAt)}</span>
                </div>
              </div>

              {/* Status history milestones */}
              {record.statusHistory?.length > 0 && (
                <div className="space-y-3 pt-2">
                  <h4 className="text-xs font-bold text-gray-700 uppercase tracking-wider">
                    {t('የውሳኔ ደረጃዎች', 'Resolution Timeline')}
                  </h4>
                  <div className="space-y-2">
                    {record.statusHistory.map((sh: any, idx: number) => (
                      <div key={idx} className="flex items-start gap-3 text-xs">
                        <CheckCircle size={15} className="text-green-600 mt-0.5 flex-shrink-0" />
                        <div>
                          <p className="font-bold text-gray-900">{sh.toStatus}</p>
                          {sh.notes && <p className="text-gray-500">{sh.notes}</p>}
                          <p className="text-[10px] text-gray-400">{formatDate(sh.changedAt)}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
