'use client';

import useSWR from 'swr';
import Link from 'next/link';
import { useState } from 'react';
import { notFound, useParams } from 'next/navigation';
import { Calendar, ArrowLeft, Share2, Eye, Tag, MessageSquare } from 'lucide-react';
import { api, fetcher } from '@/lib/api';
import { sanitizeHtml } from '@/lib/sanitize-html';
import { useLanguage } from '@/contexts/language-context';
import { formatDate } from '@/lib/utils';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/auth-context';

export default function NewsDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { data: item, error } = useSWR(`/cms/news/${slug}`, fetcher);
  const { data: comments, error: commentsError, mutate: refreshComments } = useSWR(
    `/cms/news/${slug}/comments`,
    fetcher,
  );
  const { user } = useAuth();
  const { t } = useLanguage();
  const [comment, setComment] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);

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

  const handleSubmitComment = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const content = comment.trim();
    if (!content) return;

    setSubmittingComment(true);
    try {
      await api.post(`/cms/news/${slug}/comments`, { content });
      setComment('');
      toast.success(t('አስተያየትዎ ለግምገማ ተልኳል።', 'Your comment was submitted for review.'));
      await refreshComments();
    } catch {
      toast.error(t('አስተያየቱን መላክ አልተቻለም።', 'Unable to submit your comment.'));
    } finally {
      setSubmittingComment(false);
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
                __html: sanitizeHtml(t(item.contentAm || item.contentEn || '', item.contentEn || item.contentAm || '')),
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

        <section className="mt-8 bg-white rounded-2xl shadow-sm border border-gray-100 p-6 sm:p-8">
          <div className="flex items-center gap-2 mb-6">
            <MessageSquare size={20} className="text-primary-600" />
            <h2 className="text-xl font-bold text-gray-900">{t('አስተያየቶች', 'Comments')}</h2>
          </div>

          {user?.roles.includes('citizen') ? (
            <form onSubmit={handleSubmitComment} className="mb-8 space-y-3">
              <label htmlFor="news-comment" className="block text-sm font-medium text-gray-700">
                {t('አስተያየት ይጻፉ', 'Write a comment')}
              </label>
              <textarea
                id="news-comment"
                required
                minLength={1}
                maxLength={3000}
                rows={4}
                value={comment}
                onChange={(event) => setComment(event.target.value)}
                className="w-full rounded-lg border border-gray-300 p-3 text-sm text-gray-900 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-100"
              />
              <button
                type="submit"
                disabled={submittingComment || !comment.trim()}
                className="rounded-lg bg-primary-700 px-4 py-2 text-sm font-semibold text-white hover:bg-primary-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submittingComment
                  ? t('በመላክ ላይ...', 'Submitting...')
                  : t('አስተያየት ላክ', 'Submit comment')}
              </button>
            </form>
          ) : (
            <p className="mb-8 text-sm text-gray-600">
              <Link href="/citizen/login" className="font-semibold text-primary-700 hover:underline">
                {t('ግባ', 'Sign in')}
              </Link>{' '}
              {t('አስተያየት ለመስጠት።', 'to leave a comment. Comments are reviewed before publication.')}
            </p>
          )}

          {commentsError ? (
            <p role="alert" className="text-sm text-red-700">
              {t('አስተያየቶችን መጫን አልተቻለም።', 'Unable to load comments.')}
            </p>
          ) : comments?.length ? (
            <div className="space-y-5">
              {comments.map((entry: any) => (
                <article key={entry.id} className="border-t border-gray-100 pt-4">
                  <p className="text-sm font-semibold text-gray-900">{entry.author}</p>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-gray-700">{entry.content}</p>
                  <time className="mt-2 block text-xs text-gray-400">{formatDate(entry.createdAt)}</time>
                </article>
              ))}
            </div>
          ) : (
            <p className="text-sm text-gray-500">{t('ገና አስተያየት የለም።', 'No comments yet.')}</p>
          )}
        </section>
      </div>
    </div>
  );
}
