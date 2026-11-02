'use client';

import { useState } from 'react';
import useSWR from 'swr';
import {
  FileText,
  PlusCircle,
  Image as ImageIcon,
  HelpCircle,
  Bell,
  CheckCircle,
  Eye,
  Trash2,
  Calendar,
  Layers
} from 'lucide-react';
import { fetcher, api } from '@/lib/api';
import { formatDate } from '@/lib/utils';
import { toast } from 'sonner';

export default function AdminCmsPage() {
  const [activeTab, setActiveTab] = useState<'news' | 'banners' | 'faqs' | 'announcements'>('news');
  const [createModal, setCreateModal] = useState(false);

  // Form states for creating news
  const [titleEn, setTitleEn] = useState('');
  const [titleAm, setTitleAm] = useState('');
  const [summaryEn, setSummaryEn] = useState('');
  const [contentEn, setContentEn] = useState('');
  const [isFeatured, setIsFeatured] = useState(false);
  const [saving, setSaving] = useState(false);

  const { data: newsData, mutate: refreshNews } = useSWR('/cms/news?limit=20', fetcher);
  const { data: banners, mutate: refreshBanners } = useSWR('/cms/banners', fetcher);
  const { data: faqs, mutate: refreshFaqs } = useSWR('/cms/faqs', fetcher);
  const { data: announcements, mutate: refreshAnnounce } = useSWR('/cms/announcements', fetcher);

  const handleCreateNews = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!titleEn || !titleAm) {
      toast.error('Title in both English and Amharic is required.');
      return;
    }

    setSaving(true);
    try {
      await api.post('/cms/news', {
        titleEn,
        titleAm,
        summaryEn,
        contentEn,
        isFeatured,
        status: 'PUBLISHED',
      });
      toast.success('News article published successfully!');
      setCreateModal(false);
      setTitleEn('');
      setTitleAm('');
      setSummaryEn('');
      setContentEn('');
      refreshNews();
    } catch {
      toast.error('Failed to create article.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Content Management System (CMS)
          </h1>
          <p className="text-xs text-gray-500 mt-0.5">
            Manage public news, announcements, banners, FAQs, and multimedia announcements
          </p>
        </div>

        <button
          onClick={() => setCreateModal(true)}
          className="inline-flex items-center gap-2 bg-secondary-500 hover:bg-secondary-600 text-slate-950 font-bold text-xs px-4 py-2.5 rounded-xl shadow-sm transition-colors self-start sm:self-auto"
        >
          <PlusCircle size={16} />
          <span>Publish New Item</span>
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-gray-200 pb-2">
        {[
          { key: 'news', label: 'News Articles', icon: FileText, count: newsData?.total || 0 },
          { key: 'announcements', label: 'Public Notices', icon: Bell, count: announcements?.length || 0 },
          { key: 'banners', label: 'Homepage Banners', icon: ImageIcon, count: banners?.length || 0 },
          { key: 'faqs', label: 'FAQ Knowledgebase', icon: HelpCircle, count: faqs?.length || 0 },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key as any)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
                active
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              <Icon size={14} />
              <span>{tab.label}</span>
              <span className="text-[10px] bg-white/20 px-1.5 py-0.2 rounded-full">{tab.count}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      {activeTab === 'news' && (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden divide-y divide-gray-100">
          {(newsData?.data || []).map((item: any) => (
            <div key={item.id} className="p-5 flex items-center justify-between gap-4 hover:bg-gray-50/80">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-bold text-green-700 bg-green-50 px-2 py-0.5 rounded-full">
                    {item.status}
                  </span>
                  {item.isFeatured && (
                    <span className="text-[10px] font-bold text-secondary-800 bg-secondary-100 px-2 py-0.5 rounded-full">
                      Featured
                    </span>
                  )}
                  <span className="text-xs text-gray-400">• {formatDate(item.createdAt)}</span>
                </div>
                <h3 className="font-bold text-gray-900 text-sm">{item.titleEn}</h3>
                <p className="text-xs text-gray-500 font-amharic">{item.titleAm}</p>
              </div>

              <div className="flex items-center gap-2">
                <a
                  href={`/news/${item.slug}`}
                  target="_blank"
                  className="p-2 text-gray-400 hover:text-primary-600"
                >
                  <Eye size={16} />
                </a>
              </div>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'banners' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {(banners || []).map((b: any) => (
            <div key={b.id} className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm space-y-2">
              <span className="text-[10px] font-bold bg-green-50 text-green-700 px-2 py-0.5 rounded">
                Active Banner (Order: {b.displayOrder})
              </span>
              <h4 className="font-bold text-sm text-gray-900">{b.titleEn}</h4>
              <p className="text-xs text-gray-500 font-amharic">{b.titleAm}</p>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'faqs' && (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm divide-y divide-gray-100">
          {(faqs || []).map((f: any) => (
            <div key={f.id} className="p-5 space-y-1.5">
              <h4 className="font-bold text-sm text-gray-900">Q: {f.questionEn}</h4>
              <p className="text-xs text-gray-400 font-amharic">ጥ፡ {f.questionAm}</p>
              <p className="text-xs text-gray-600 pt-1 leading-relaxed">{f.answerEn}</p>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'announcements' && (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm divide-y divide-gray-100">
          {(announcements || []).map((a: any) => (
            <div key={a.id} className="p-5 space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold bg-amber-50 text-amber-800 px-2 py-0.5 rounded">
                  Urgent Notice
                </span>
                <span className="text-xs text-gray-400">{formatDate(a.createdAt)}</span>
              </div>
              <h4 className="font-bold text-sm text-gray-900">{a.titleEn}</h4>
              <p className="text-xs text-gray-500 font-amharic">{a.titleAm}</p>
            </div>
          ))}
        </div>
      )}

      {/* Creation Modal */}
      {createModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl space-y-4">
            <h2 className="text-base font-bold text-gray-900">Publish News / Notice</h2>
            <form onSubmit={handleCreateNews} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-gray-700 mb-1">Title (English) *</label>
                <input
                  type="text"
                  required
                  value={titleEn}
                  onChange={(e) => setTitleEn(e.target.value)}
                  placeholder="e.g. Center Extended Operating Hours Announcement"
                  className="w-full p-2.5 border rounded-lg outline-none text-gray-900"
                />
              </div>
              <div>
                <label className="block font-semibold text-gray-700 mb-1">Title (Amharic) *</label>
                <input
                  type="text"
                  required
                  value={titleAm}
                  onChange={(e) => setTitleAm(e.target.value)}
                  placeholder="የማዕከሉ የስራ ሰዓት ማስታወቂያ"
                  className="w-full p-2.5 border rounded-lg outline-none text-gray-900 font-amharic"
                />
              </div>
              <div>
                <label className="block font-semibold text-gray-700 mb-1">Summary (Short)</label>
                <input
                  type="text"
                  value={summaryEn}
                  onChange={(e) => setSummaryEn(e.target.value)}
                  placeholder="Brief 1-sentence synopsis"
                  className="w-full p-2.5 border rounded-lg outline-none text-gray-900"
                />
              </div>
              <div>
                <label className="block font-semibold text-gray-700 mb-1">Full Article Body</label>
                <textarea
                  rows={4}
                  value={contentEn}
                  onChange={(e) => setContentEn(e.target.value)}
                  placeholder="Full text or HTML formatted content..."
                  className="w-full p-2.5 border rounded-lg outline-none text-gray-900"
                />
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="feat"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                />
                <label htmlFor="feat" className="font-semibold text-gray-700">
                  Feature on homepage hero
                </label>
              </div>

              <div className="pt-3 border-t flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setCreateModal(false)}
                  className="px-4 py-2 border rounded-lg font-bold text-gray-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 bg-slate-900 text-white rounded-lg font-bold shadow"
                >
                  {saving ? 'Publishing...' : 'Publish Article'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
