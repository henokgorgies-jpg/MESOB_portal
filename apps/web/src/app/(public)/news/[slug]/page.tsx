'use client';

import useSWR from 'swr';
import Link from 'next/link';
import { notFound, useParams } from 'next/navigation';
import { Calendar, User, ArrowLeft, Share2, Eye, Tag } from 'lucide-react';
import { fetcher } from '@/lib/api';
import { useLanguage } from '@/contexts/language-context';
import { formatDate } from '@/lib/utils';
import { toast } from 'sonner';

export default function NewsDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { data: item, error } = useSWR(`/cms/news/${slug}`, fetcher);
  const { t } = useLanguage();

  if (error) return notFound();
  if (!item) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full" />
      </div>
    );
  }

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: item.titleEn,
        url: window.location.href,
      }).catch(() => {});
    } else {
      navigator.clipboard.writeText(window.location.href);
      toast.success('Link copied to clipboard!');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-10">
      <div className="max-w-4xl mx-auto px-4 sm:px-6">
        <Link
          href="/news"
          className="inline-flex items-center gap-1.5 text-sm text-primary-600 hover:text-primary-800 font-medium mb-6 transition-colors"
        >
          <ArrowLeft size={16} />
          {t('ወደ ዜናዎች ተመለስ', 'Back to News')}
        </Link>

        <article className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="p-6 sm:p-10">
            <div className="flex flex-wrap items-center gap-4 text-xs text-gray-500 mb-4 pb-4 border-b border-gray-100">
              <span className="flex items-center gap-1.5 font-medium text-gray-700">
                <Calendar size={14} className="text-primary-600" />
                {formatDate(item.publishedAt || item.createdAt)}
              </span>
              <span className="flex items-center gap-1.5">
                <Eye size={14} className="text-gray-400" />
                {item.viewCount || 0} {t('እይታዎች', 'views')}
              </span>
              {item.isFeatured && (
                <span className="bg-secondary-100 text-secondary-800 font-semibold px-2.5 py-0.5 rounded-full text-[11px]">
                  {t('ተለይቶ የቀረበ', 'Featured')}
                </span>
              )}
              <button
                onClick={handleShare}
                className="ml-auto inline-flex items-center gap-1 text-primary-600 hover:text-primary-800 font-medium"
              >
                <Share2 size={14} />
                {t('አጋራ', 'Share')}
              </button>
            </div>

            <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-gray-900 leading-tight mb-6">
              {t(item.titleAm, item.titleEn)}
            </h1>

            {item.summaryEn && (
              <p className="text-base sm:text-lg text-gray-600 font-medium italic border-l-4 border-secondary-400 pl-4 my-6 bg-yellow-50/50 py-2 rounded-r-lg">
                {t(item.summaryAm || item.summaryEn, item.summaryEn)}
              </p>
            )}

            <div
              className="prose prose-blue max-w-none text-gray-700 leading-relaxed space-y-4 pt-4"
              dangerouslySetInnerHTML={{
                __html: t(item.contentAm || item.contentEn || '', item.contentEn || item.contentAm || ''),
              }}
            />

            {item.tags?.length > 0 && (
              <div className="mt-10 pt-6 border-t border-gray-100 flex flex-wrap items-center gap-2">
                <Tag size={16} className="text-gray-400" />
                {item.tags.map((tag: string) => (
                  <span
                    key={tag}
                    className="text-xs bg-gray-100 text-gray-700 px-3 py-1 rounded-full font-medium"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            )}
          </div>
        </article>
      </div>
    </div>
  );
}
