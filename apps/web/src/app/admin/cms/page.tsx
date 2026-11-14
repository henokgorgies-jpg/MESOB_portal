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
  Layers,
  Pencil,
  FileStack,
  MessageSquare,
  Check,
  X,
} from 'lucide-react';
import { fetcher, api } from '@/lib/api';
import { formatDate } from '@/lib/utils';
import { toast } from 'sonner';
import { useLanguage } from '@/contexts/language-context';

export default function AdminCmsPage() {
  const { t } = useLanguage();
  const statusLabel = (status: string) => {
    const labels: Record<string, [string, string]> = {
      DRAFT: ['ረቂቅ', 'Draft'],
      REVIEW: ['በግምገማ ላይ', 'In Review'],
      PUBLISHED: ['ታትሟል', 'Published'],
      ARCHIVED: ['ተመዝግቧል', 'Archived'],
      SCHEDULED: ['በመርሃ ግብር ላይ', 'Scheduled'],
    };
    return labels[status] ? t(...labels[status]) : status;
  };
  const [activeTab, setActiveTab] = useState<'news' | 'banners' | 'faqs' | 'announcements' | 'pages' | 'comments'>('news');
  const [createModal, setCreateModal] = useState(false);
  const [editingNewsId, setEditingNewsId] = useState<string | null>(null);
  const [pageModal, setPageModal] = useState(false);
  const [editingPageId, setEditingPageId] = useState<string | null>(null);
  const [pageForm, setPageForm] = useState({
    slug: '',
    titleEn: '',
    titleAm: '',
    contentEn: '',
    contentAm: '',
    status: 'DRAFT',
  });
  const [pageSaving, setPageSaving] = useState(false);

  // News editor state
  const [titleEn, setTitleEn] = useState('');
  const [titleAm, setTitleAm] = useState('');
  const [summaryEn, setSummaryEn] = useState('');
  const [summaryAm, setSummaryAm] = useState('');
  const [contentEn, setContentEn] = useState('');
  const [contentAm, setContentAm] = useState('');
  const [isFeatured, setIsFeatured] = useState(false);
  const [newsStatus, setNewsStatus] = useState('PUBLISHED');
  const [saving, setSaving] = useState(false);

  const { data: newsData, mutate: refreshNews } = useSWR('/cms/admin/news?limit=100', fetcher);
  const { data: banners, mutate: refreshBanners } = useSWR('/cms/banners', fetcher);
  const { data: faqs, mutate: refreshFaqs } = useSWR('/cms/faqs', fetcher);
  const { data: announcements, mutate: refreshAnnounce } = useSWR('/cms/announcements', fetcher);
  const { data: pages, mutate: refreshPages } = useSWR('/cms/pages', fetcher);
  const { data: comments, mutate: refreshComments } = useSWR('/cms/comments?status=REVIEW', fetcher);

  const openNewsEditor = (item?: any) => {
    setEditingNewsId(item?.id || null);
    setTitleEn(item?.titleEn || '');
    setTitleAm(item?.titleAm || '');
    setSummaryEn(item?.summaryEn || '');
    setSummaryAm(item?.summaryAm || '');
    setContentEn(item?.contentEn || '');
    setContentAm(item?.contentAm || '');
    setIsFeatured(item?.isFeatured || false);
    setNewsStatus(item?.status || 'PUBLISHED');
    setCreateModal(true);
  };

  const handleSaveNews = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!titleEn || !titleAm) {
      toast.error(t('ርዕሱን በእንግሊዝኛና በአማርኛ ማስገባት ያስፈልጋል።', 'Title in both English and Amharic is required.'));
      return;
    }

    setSaving(true);
    try {
      const payload = {
        titleEn,
        titleAm,
        summaryEn,
        summaryAm,
        contentEn,
        contentAm,
        isFeatured,
        status: newsStatus,
      };
      if (editingNewsId) {
        await api.put(`/cms/news/${editingNewsId}`, payload);
      } else {
        await api.post('/cms/news', payload);
      }
      toast.success(t('የዜና ጽሑፉ ተቀምጧል።', 'News article saved.'));
      setCreateModal(false);
      setEditingNewsId(null);
      refreshNews();
    } catch {
      toast.error(t('ጽሑፉን ማስቀመጥ አልተቻለም።', 'Failed to save article.'));
    } finally {
      setSaving(false);
    }
  };

  const openPageEditor = (page?: any) => {
    setEditingPageId(page?.id || null);
    setPageForm({
      slug: page?.slug || '',
      titleEn: page?.titleEn || '',
      titleAm: page?.titleAm || '',
      contentEn: page?.contentEn || '',
      contentAm: page?.contentAm || '',
      status: page?.status || 'DRAFT',
    });
    setPageModal(true);
  };

  const handleSavePage = async (event: React.FormEvent) => {
    event.preventDefault();
    setPageSaving(true);
    try {
      const payload = {
        ...pageForm,
      };
      if (editingPageId) {
        await api.put(`/cms/pages/${editingPageId}`, payload);
      } else {
        await api.post('/cms/pages', payload);
      }
      toast.success(t('ገጹ ተቀምጧል።', 'Page saved.'));
      setPageModal(false);
      refreshPages();
    } catch {
      toast.error(t('ገጹን ማስቀመጥ አልተቻለም።', 'Failed to save page.'));
    } finally {
      setPageSaving(false);
    }
  };

  const moderateComment = async (id: string, status: 'PUBLISHED' | 'ARCHIVED') => {
    try {
      await api.put(`/cms/comments/${id}/status`, { status });
      toast.success(status === 'PUBLISHED'
        ? t('አስተያየቱ ታትሟል።', 'Comment published.')
        : t('አስተያየቱ ተወግዷል።', 'Comment rejected.'));
      refreshComments();
    } catch {
      toast.error(t('አስተያየቱን ማዘመን አልተቻለም።', 'Failed to update comment.'));
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            {t('የይዘት አስተዳደር ሥርዓት (CMS)', 'Content Management System (CMS)')}
          </h1>
          <p className="text-xs text-gray-500 mt-0.5">
            {t('የሕዝብ ዜናዎችን፣ ማስታወቂያዎችን፣ ባነሮችንና ተደጋጋሚ ጥያቄዎችን ያስተዳድሩ', 'Manage public news, announcements, banners, FAQs, and multimedia announcements')}
          </p>
        </div>

        <button
          onClick={() => openNewsEditor()}
          className="inline-flex items-center gap-2 bg-secondary-500 hover:bg-secondary-600 text-slate-950 font-bold text-xs px-4 py-2.5 rounded-xl shadow-sm transition-colors self-start sm:self-auto"
        >
          <PlusCircle size={16} />
          <span>{t('አዲስ ዜና ያክሉ', 'Add News')}</span>
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-gray-200 pb-2">
        {[
          { key: 'news', labelAm: 'የዜና ጽሑፎች', labelEn: 'News Articles', icon: FileText, count: newsData?.total || 0 },
          { key: 'announcements', labelAm: 'የሕዝብ ማስታወቂያዎች', labelEn: 'Public Notices', icon: Bell, count: announcements?.length || 0 },
          { key: 'banners', labelAm: 'የመነሻ ገጽ ባነሮች', labelEn: 'Homepage Banners', icon: ImageIcon, count: banners?.length || 0 },
          { key: 'faqs', labelAm: 'ተደጋጋሚ ጥያቄዎች', labelEn: 'FAQ Knowledgebase', icon: HelpCircle, count: faqs?.length || 0 },
          { key: 'pages', labelAm: 'የይዘት ገጾች', labelEn: 'Content Pages', icon: FileStack, count: pages?.length || 0 },
          { key: 'comments', labelAm: 'አስተያየቶች', labelEn: 'Comments to Review', icon: MessageSquare, count: comments?.length || 0 },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key as typeof activeTab)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
                active
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              <Icon size={14} />
              <span>{t(tab.labelAm, tab.labelEn)}</span>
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
                    {statusLabel(item.status)}
                  </span>
                  {item.isFeatured && (
                    <span className="text-[10px] font-bold text-secondary-800 bg-secondary-100 px-2 py-0.5 rounded-full">
                      {t('ተለይቶ የቀረበ', 'Featured')}
                    </span>
                  )}
                  <span className="text-xs text-gray-400">• {formatDate(item.createdAt)}</span>
                </div>
                <h3 className="font-bold text-gray-900 text-sm">{t(item.titleAm || item.titleEn, item.titleEn || item.titleAm)}</h3>
              </div>

              <div className="flex items-center gap-2">
                <a
                  href={`/news/${item.slug}`}
                  target="_blank"
                  className="p-2 text-gray-400 hover:text-primary-600"
                >
                  <Eye size={16} />
                </a>
                <button
                  type="button"
                  onClick={() => openNewsEditor(item)}
                  aria-label={t('ዜና አርትዕ', 'Edit news')}
                  className="p-2 text-gray-400 hover:text-primary-600"
                >
                  <Pencil size={16} />
                </button>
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
                {t(`ንቁ ባነር (ቅደም ተከተል፡ ${b.displayOrder})`, `Active Banner (Order: ${b.displayOrder})`)}
              </span>
              <h4 className="font-bold text-sm text-gray-900">{t(b.titleAm || b.titleEn, b.titleEn || b.titleAm)}</h4>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'faqs' && (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm divide-y divide-gray-100">
          {(faqs || []).map((f: any) => (
            <div key={f.id} className="p-5 space-y-1.5">
              <h4 className="font-bold text-sm text-gray-900">{t(`ጥ፡ ${f.questionAm || f.questionEn}`, `Q: ${f.questionEn || f.questionAm}`)}</h4>
              <p className="text-xs text-gray-600 pt-1 leading-relaxed">{t(f.answerAm || f.answerEn, f.answerEn || f.answerAm)}</p>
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
                  {t('አስቸኳይ ማስታወቂያ', 'Urgent Notice')}
                </span>
                <span className="text-xs text-gray-400">{formatDate(a.createdAt)}</span>
              </div>
              <h4 className="font-bold text-sm text-gray-900">{t(a.titleAm || a.titleEn, a.titleEn || a.titleAm)}</h4>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'pages' && (
        <section className="space-y-4">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => openPageEditor()}
              className="inline-flex items-center gap-2 rounded-lg bg-primary-700 px-4 py-2 text-sm font-semibold text-white hover:bg-primary-800"
            >
              <PlusCircle size={16} />
              {t('አዲስ ገጽ ያክሉ', 'Add page')}
            </button>
          </div>
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm divide-y divide-gray-100">
            {(pages || []).map((page: any) => (
              <div key={page.id} className="p-5 flex items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold text-gray-700 bg-gray-100 px-2 py-0.5 rounded-full">
                      {statusLabel(page.status)}
                    </span>
                    <span className="text-xs text-gray-400">/{page.slug}</span>
                  </div>
                  <h3 className="mt-1 font-bold text-sm text-gray-900">{t(page.titleAm, page.titleEn)}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => openPageEditor(page)}
                  aria-label={t('ገጽ አርትዕ', 'Edit page')}
                  className="p-2 text-gray-400 hover:text-primary-600"
                >
                  <Pencil size={16} />
                </button>
              </div>
            ))}
            {!pages?.length && (
              <p className="p-6 text-center text-sm text-gray-500">{t('ምንም ገጽ የለም።', 'No content pages yet.')}</p>
            )}
          </div>
        </section>
      )}

      {activeTab === 'comments' && (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm divide-y divide-gray-100">
          {(comments || []).map((comment: any) => (
            <div key={comment.id} className="p-5 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0 space-y-2">
                <p className="text-xs text-gray-500">
                  {comment.user.firstName} {comment.user.lastName} · {formatDate(comment.createdAt)}
                </p>
                <p className="text-sm font-semibold text-gray-800">
                  {t(comment.news.titleAm, comment.news.titleEn)}
                </p>
                <p className="whitespace-pre-wrap text-sm leading-6 text-gray-700">{comment.content}</p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => moderateComment(comment.id, 'PUBLISHED')}
                  aria-label={t('አስተያየት አጽድቅ', 'Approve comment')}
                  className="inline-flex items-center gap-1 rounded-lg bg-green-50 px-3 py-2 text-xs font-semibold text-green-700 hover:bg-green-100"
                >
                  <Check size={14} />
                  {t('አጽድቅ', 'Approve')}
                </button>
                <button
                  type="button"
                  onClick={() => moderateComment(comment.id, 'ARCHIVED')}
                  aria-label={t('አስተያየት አትቀበል', 'Reject comment')}
                  className="inline-flex items-center gap-1 rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-100"
                >
                  <X size={14} />
                  {t('አትቀበል', 'Reject')}
                </button>
              </div>
            </div>
          ))}
          {!comments?.length && (
            <p className="p-6 text-center text-sm text-gray-500">{t('ለግምገማ የሚጠብቅ አስተያየት የለም።', 'No comments are waiting for review.')}</p>
          )}
        </div>
      )}

      {/* News editor */}
      {createModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl space-y-4">
            <h2 className="text-base font-bold text-gray-900">
              {editingNewsId ? t('ዜና አርትዕ', 'Edit News') : t('ዜና ያክሉ', 'Add News')}
            </h2>
            <form onSubmit={handleSaveNews} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-gray-700 mb-1">{t('ርዕስ (እንግሊዝኛ) *', 'Title (English) *')}</label>
                <input
                  type="text"
                  required
                  value={titleEn}
                  onChange={(e) => setTitleEn(e.target.value)}
                  placeholder={t('ለምሳሌ፡ የማዕከሉ የሥራ ሰዓት ማራዘሚያ ማስታወቂያ', 'e.g. Center Extended Operating Hours Announcement')}
                  className="w-full p-2.5 border rounded-lg outline-none text-gray-900"
                />
              </div>
              <div>
                <label className="block font-semibold text-gray-700 mb-1">{t('ርዕስ (አማርኛ) *', 'Title (Amharic) *')}</label>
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
                <label className="block font-semibold text-gray-700 mb-1">{t('ማጠቃለያ (አጭር)', 'Summary (Short)')}</label>
                <input
                  type="text"
                  value={summaryEn}
                  onChange={(e) => setSummaryEn(e.target.value)}
                  placeholder={t('በአንድ አረፍተ ነገር አጭር ማጠቃለያ', 'Brief 1-sentence synopsis')}
                  className="w-full p-2.5 border rounded-lg outline-none text-gray-900"
                />
              </div>
              <div>
                <label className="block font-semibold text-gray-700 mb-1">{t('ማጠቃለያ (አማርኛ)', 'Summary (Amharic)')}</label>
                <input
                  type="text"
                  value={summaryAm}
                  onChange={(e) => setSummaryAm(e.target.value)}
                  className="w-full p-2.5 border rounded-lg outline-none text-gray-900 font-amharic"
                />
              </div>
              <div>
                <label className="block font-semibold text-gray-700 mb-1">{t('የጽሑፉ ሙሉ ይዘት (እንግሊዝኛ)', 'Full Article Body (English)')}</label>
                <textarea
                  rows={4}
                  value={contentEn}
                  onChange={(e) => setContentEn(e.target.value)}
                  placeholder={t('ሙሉ ጽሑፍ ያስገቡ...', 'Enter the full article text...')}
                  className="w-full p-2.5 border rounded-lg outline-none text-gray-900"
                />
              </div>
              <div>
                <label className="block font-semibold text-gray-700 mb-1">{t('የጽሑፉ ሙሉ ይዘት (አማርኛ)', 'Full Article Body (Amharic)')}</label>
                <textarea
                  rows={4}
                  value={contentAm}
                  onChange={(e) => setContentAm(e.target.value)}
                  className="w-full p-2.5 border rounded-lg outline-none text-gray-900 font-amharic"
                />
              </div>
              <div>
                <label className="block font-semibold text-gray-700 mb-1">{t('የህትመት ሁኔታ', 'Publication status')}</label>
                <select
                  value={newsStatus}
                  onChange={(e) => setNewsStatus(e.target.value)}
                  className="w-full p-2.5 border rounded-lg outline-none text-gray-900"
                >
                  <option value="DRAFT">{t('ረቂቅ', 'Draft')}</option>
                  <option value="PUBLISHED">{t('ታትሟል', 'Published')}</option>
                  <option value="ARCHIVED">{t('ተመዝግቧል', 'Archived')}</option>
                </select>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="feat"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                />
                <label htmlFor="feat" className="font-semibold text-gray-700">
                  {t('በመነሻ ገጽ ላይ አሳይ', 'Feature on homepage hero')}
                </label>
              </div>

              <div className="pt-3 border-t flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => { setCreateModal(false); setEditingNewsId(null); }}
                  className="px-4 py-2 border rounded-lg font-bold text-gray-600"
                >
                  {t('ይቅር', 'Cancel')}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 bg-slate-900 text-white rounded-lg font-bold shadow"
                >
                  {saving ? t('በማስቀመጥ ላይ...', 'Saving...') : t('ጽሑፉን አስቀምጥ', 'Save Article')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {pageModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl space-y-4">
            <h2 className="text-base font-bold text-gray-900">
              {editingPageId ? t('ገጽ አርትዕ', 'Edit Page') : t('አዲስ ገጽ', 'New Page')}
            </h2>
            <form onSubmit={handleSavePage} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-gray-700 mb-1">{t('የገጽ አገናኝ (slug)', 'Page slug')}</label>
                <input
                  required
                  value={pageForm.slug}
                  onChange={(event) => setPageForm({ ...pageForm, slug: event.target.value })}
                  placeholder="about"
                  className="w-full p-2.5 border rounded-lg outline-none text-gray-900"
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">{t('ርዕስ (እንግሊዝኛ)', 'Title (English)')}</label>
                  <input
                    required
                    value={pageForm.titleEn}
                    onChange={(event) => setPageForm({ ...pageForm, titleEn: event.target.value })}
                    className="w-full p-2.5 border rounded-lg outline-none text-gray-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">{t('ርዕስ (አማርኛ)', 'Title (Amharic)')}</label>
                  <input
                    required
                    value={pageForm.titleAm}
                    onChange={(event) => setPageForm({ ...pageForm, titleAm: event.target.value })}
                    className="w-full p-2.5 border rounded-lg outline-none text-gray-900 font-amharic"
                  />
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">{t('ይዘት (እንግሊዝኛ)', 'Content (English)')}</label>
                  <textarea
                    rows={8}
                    value={pageForm.contentEn}
                    onChange={(event) => setPageForm({ ...pageForm, contentEn: event.target.value })}
                    className="w-full p-2.5 border rounded-lg outline-none text-gray-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">{t('ይዘት (አማርኛ)', 'Content (Amharic)')}</label>
                  <textarea
                    rows={8}
                    value={pageForm.contentAm}
                    onChange={(event) => setPageForm({ ...pageForm, contentAm: event.target.value })}
                    className="w-full p-2.5 border rounded-lg outline-none text-gray-900 font-amharic"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold text-gray-700 mb-1">{t('የህትመት ሁኔታ', 'Publication status')}</label>
                <select
                  value={pageForm.status}
                  onChange={(event) => setPageForm({ ...pageForm, status: event.target.value })}
                  className="w-full p-2.5 border rounded-lg outline-none text-gray-900"
                >
                  <option value="DRAFT">{t('ረቂቅ', 'Draft')}</option>
                  <option value="PUBLISHED">{t('ታትሟል', 'Published')}</option>
                  <option value="ARCHIVED">{t('ተመዝግቧል', 'Archived')}</option>
                </select>
              </div>
              <div className="pt-3 border-t flex justify-end gap-2">
                <button type="button" onClick={() => setPageModal(false)} className="px-4 py-2 border rounded-lg font-bold text-gray-600">
                  {t('ይቅር', 'Cancel')}
                </button>
                <button type="submit" disabled={pageSaving} className="px-5 py-2 bg-slate-900 text-white rounded-lg font-bold shadow disabled:opacity-50">
                  {pageSaving ? t('በማስቀመጥ ላይ...', 'Saving...') : t('ገጹን አስቀምጥ', 'Save Page')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
