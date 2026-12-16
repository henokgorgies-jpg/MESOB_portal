'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import useSWR from 'swr';
import {
  Search, ArrowRight, Users, Building2, ClipboardList,
  CheckCircle2, ChevronRight, Bell, Calendar, FileText,
  MessageSquare, Phone, MapPin, Star, Clock, Briefcase,
  Home, GraduationCap, Heart, Scale, HandHeart, BanknoteIcon, Play
} from 'lucide-react';
import { fetcher, api } from '@/lib/api';
import { useLanguage } from '@/contexts/language-context';
import { formatDate, truncate } from '@/lib/utils';

const categoryIcons: Record<string, any> = {
  briefcase: Briefcase,
  home: Home,
  users: Users,
  banknote: BanknoteIcon,
  'graduation-cap': GraduationCap,
  'heart-pulse': Heart,
  scale: Scale,
  'heart-handshake': HandHeart,
};

const categoryStyles: Record<string, string> = {
  briefcase: 'bg-blue-50 text-blue-700',
  home: 'bg-emerald-50 text-emerald-700',
  users: 'bg-violet-50 text-violet-700',
  banknote: 'bg-amber-50 text-amber-700',
  'graduation-cap': 'bg-cyan-50 text-cyan-700',
  'heart-pulse': 'bg-red-50 text-red-700',
  scale: 'bg-indigo-50 text-indigo-700',
  'heart-handshake': 'bg-pink-50 text-pink-700',
  landmark: 'bg-teal-50 text-teal-700',
  building: 'bg-amber-50 text-amber-800',
  'id-card': 'bg-sky-50 text-sky-700',
  'briefcase-business': 'bg-lime-50 text-lime-700',
  plug: 'bg-orange-50 text-orange-700',
};

function HeroSection() {
  const { t } = useLanguage();
  const router = useRouter();
  const [search, setSearch] = useState('');

  return (
    <section className="relative isolate overflow-hidden bg-gray-950 text-white">
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-cover bg-center hero-banner-bg"
      />
      <div aria-hidden="true" className="absolute inset-0 bg-black/55" />

      <div className="relative mx-auto flex min-h-[620px] max-w-7xl items-center px-4 py-16 sm:px-6 md:py-24">
        <div className="text-center max-w-4xl mx-auto">
          <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-sm rounded-full px-4 py-1.5 text-sm mb-6 border border-white/20">
            <Bell size={14} className="text-secondary-300" />
            <span className="text-secondary-100">
              {t('ፈጣን፣ ቀልጣፋ፣ ሁሉን አቀፍ የሕዝብ አገልግሎት', 'Fast, Efficient, All-in-One Government Services')}
            </span>
          </div>

          <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold leading-tight mb-6">
            <span className="block font-amharic">
              {t('ወልቂጤ MESOB', 'Wolkite MESOB')}
            </span>
            <span className="block text-secondary-300 font-amharic">
              {t('አንድ ቤት አገልግሎት ማዕከል', 'One-Stop Service Center')}
            </span>
          </h1>

          <p className="text-lg md:text-xl text-blue-100 mb-10 max-w-2xl mx-auto leading-relaxed">
            {t(
              'ሁሉም የሕዝብ አገልግሎቶችን ከአንድ ቦታ — ቀላል፣ ፈጣን እና ግልፅ',
              'All government services in one place — simple, fast, and transparent for every citizen of Gurage Zone.'
            )}
          </p>

          {/* Search bar */}
          <div className="max-w-2xl mx-auto mb-8">
            <div className="flex gap-2 bg-white rounded-xl p-1.5 shadow-2xl">
              <div className="flex items-center flex-1 gap-2 px-3">
                <Search size={20} className="text-gray-400 flex-shrink-0" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={t('አገልግሎቶችን ይፈልጉ...', 'Search for services...')}
                  className="flex-1 text-gray-800 placeholder-gray-400 outline-none text-base bg-transparent"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && search)
                      router.push(`/services?search=${encodeURIComponent(search)}`);
                  }}
                />
              </div>
              <Link
                href={`/services${search ? `?search=${encodeURIComponent(search)}` : ''}`}
                className="bg-secondary-500 hover:bg-secondary-600 text-white font-semibold px-6 py-3 rounded-lg transition-colors text-sm whitespace-nowrap"
              >
                {t('ፈልግ', 'Search')}
              </Link>
            </div>
          </div>

          {/* Quick actions */}
          <div className="flex flex-wrap justify-center gap-3">
            {[
              { href: '/citizen/register', labelAm: 'ዜጋ ተመዝገቡ', labelEn: 'Citizen Register', icon: Users },
              { href: '/citizen/applications', labelAm: 'ማመልከቻ', labelEn: 'My Applications', icon: FileText },
              { href: '/citizen/appointments', labelAm: 'ቀጠሮ', labelEn: 'Book Appointment', icon: Calendar },
              { href: '/complaints', labelAm: 'ቅሬታ አቅርቡ', labelEn: 'Submit Complaint', icon: MessageSquare },
            ].map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="flex items-center gap-2 bg-white/10 hover:bg-white/20 backdrop-blur-sm border border-white/20 rounded-lg px-4 py-2.5 text-sm font-medium transition-all"
              >
                <item.icon size={16} className="text-secondary-300" />
                {t(item.labelAm, item.labelEn)}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function CommunitySection() {
  const { t } = useLanguage();
  const benefits = [
    {
      icon: FileText,
      title: t('ዲጂታል አገልግሎቶች', 'Digital Services'),
      description: t('ለፈቃዶች በኦንላይን ያመልክቱ', 'Apply for permits online'),
    },
    {
      icon: Users,
      title: t('የዜጎች ድጋፍ', 'Citizen Support'),
      description: '24/7',
    },
    {
      icon: Clock,
      title: t('ፈጣን ሂደት', 'Quick Processing'),
      description: t('ፈጣንና ቀልጣፋ አገልግሎት', 'Fast and efficient service'),
    },
  ];

  return (
    <section className="bg-gray-50 py-16 md:py-20">
      <div className="mx-auto grid max-w-7xl gap-12 px-4 sm:px-6 lg:grid-cols-[1.3fr_0.7fr] lg:items-center">
        <div>
          <p className="text-xs font-bold uppercase text-secondary-700">
            {t('አገልግሎቶች በአንድ ቦታ', 'PUBLIC SERVICES, ONE PLACE')}
          </p>
          <h2 className="mt-3 max-w-2xl text-3xl font-bold leading-tight text-gray-950 sm:text-4xl">
            {t('ማህበረሰባችንን በልህቀት ማገልገል', 'Serving Our Community with Excellence')}
          </h2>
          <p className="mt-5 max-w-3xl text-base leading-7 text-gray-600">
            {t(
              'በአንድ መሶብ ማዕከል የመንግሥት አገልግሎቶችን፣ ሀብቶችንና መረጃዎችን በአንድ ዲጂታል መድረክ እናቀርባለን። ፈቃድ ማመልከት፣ የሕዝብ መዝገቦችን ማግኘት ወይም ማህበራዊ አገልግሎቶችን ማሰስ ቢፈልጉ፣ የዜጎችን ፍላጎት በቅድሚያ የሚያስቀምጠው መድረካችን ልምድዎን ፈጣን፣ ቀላልና ግልጽ ያደርጋል። ለእያንዳንዱ አገልግሎት የሚያስፈልጉ ሰነዶችን፣ የሂደት ጊዜንና ክፍያዎችን ይመልከቱ። ከተለያዩ የመንግሥት ተቋማት ጋር በአንድ ቦታ ይገናኙ።',
              'In one Mesob Center, we bring together essential government services, resources, and information into one seamless digital platform. Whether you are applying for permits, accessing public records, or exploring social services, our citizen-first hub is designed to make your experience faster, easier, and more transparent. Navigate through the website to understand the required documents, processing time, and fees for each service. Interact with multiple government institutions—all in one place.'
            )}
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/services"
              className="inline-flex items-center gap-2 rounded-lg bg-primary-700 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-primary-800"
            >
              {t('አገልግሎቶችን ያስሱ', 'Explore Services')}
              <ArrowRight size={16} />
            </Link>
            <Link
              href="/about"
              className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-5 py-3 text-sm font-semibold text-gray-800 transition-colors hover:bg-gray-100"
            >
              {t('ስለ እኛ ይወቁ', 'Learn More')}
            </Link>
          </div>
        </div>

        <div className="divide-y divide-gray-200 border-y border-gray-200">
          {benefits.map(({ icon: Icon, title, description }) => (
            <div key={title} className="flex items-center gap-4 py-5">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-primary-100 text-primary-700">
                <Icon size={20} />
              </span>
              <div>
                <h3 className="font-semibold text-gray-900">{title}</h3>
                <p className="mt-1 text-sm text-gray-600">{description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function StatsSection() {
  const { data: stats } = useSWR('/cms/stats', fetcher);
  const { t } = useLanguage();

  const items = [
    { value: stats ? String(stats.institutions ?? 0) : '—', labelAm: 'ተቋማት', labelEn: 'Institutions', icon: Building2 },
    { value: stats ? String(stats.services ?? 0) : '—', labelAm: 'አገልግሎቶች', labelEn: 'Services', icon: ClipboardList },
    { value: stats ? String(stats.todayTickets ?? 0) : '—', labelAm: 'የዛሬ ጎብኚዎች', labelEn: "Today's Visitors", icon: Users },
    { value: stats ? String(stats.totalCompleted ?? 0) : '—', labelAm: 'የተጠናቀቁ አገልግሎቶች', labelEn: 'Services Completed', icon: CheckCircle2 },
  ];

  return (
    <section className="bg-primary-700 text-white py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          {items.map((item) => (
            <div key={item.labelEn} className="text-center">
              <item.icon size={28} className="mx-auto mb-2 text-secondary-300" />
              <p className="text-3xl font-bold text-white">{item.value}</p>
              <p className="text-blue-200 text-sm mt-1">{t(item.labelAm, item.labelEn)}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function ServiceCategoriesSection() {
  const { data: categories } = useSWR('/services/categories', fetcher);
  const { t } = useLanguage();

  if (!categories?.length) return null;

  return (
    <section className="py-16 bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="text-center mb-10">
          <h2 className="section-title">{t('የአገልግሎት ምድቦች', 'Service Categories')}</h2>
          <p className="section-subtitle">
            {t('የሚፈልጉትን አገልግሎት ምድብ ይምረጡ', 'Browse services by category')}
          </p>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
          {categories.map((cat: any) => {
            const Icon = categoryIcons[cat.iconName] || ClipboardList;
            return (
              <Link
                key={cat.id}
                href={`/services?categoryId=${cat.id}`}
                className="group bg-white rounded-xl p-5 text-center card-hover border border-gray-100 shadow-sm"
              >
                <div
                  className={`w-12 h-12 rounded-xl flex items-center justify-center mx-auto mb-3 transition-colors ${categoryStyles[cat.iconName] || 'bg-primary-50 text-primary-700'}`}
                >
                  <Icon size={24} />
                </div>
                <h3 className="font-semibold text-gray-800 text-sm leading-tight">
                  {t(cat.nameAm, cat.nameEn)}
                </h3>
                {cat._count?.services > 0 && (
                  <p className="text-xs text-gray-400 mt-1">{cat._count.services} services</p>
                )}
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function PopularServicesSection() {
  const { data, isLoading } = useSWR('/services?limit=6', fetcher);
  const { t } = useLanguage();

  return (
    <section className="py-16 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex justify-between items-end mb-10">
          <div>
            <h2 className="section-title">{t('ታዋቂ አገልግሎቶች', 'Popular Services')}</h2>
            <p className="section-subtitle">{t('በብዛት ጥቅም ላይ የዋሉ አገልግሎቶች', 'Most accessed government services')}</p>
          </div>
          <Link href="/services" className="flex items-center gap-1 text-primary-600 hover:text-primary-700 text-sm font-medium">
            {t('ሁሉም አገልግሎቶች', 'All Services')} <ArrowRight size={16} />
          </Link>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {isLoading
            ? Array(6).fill(0).map((_, i) => (
                <div key={i} className="bg-gray-100 rounded-xl h-48 animate-pulse" />
              ))
            : data?.data?.map((service: any) => (
                <Link
                  key={service.id}
                  href={`/services/${service.slug}`}
                  className="group bg-white border border-gray-200 rounded-xl p-6 card-hover"
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="w-10 h-10 bg-primary-50 rounded-lg flex items-center justify-center">
                      <ClipboardList size={20} className="text-primary-600" />
                    </div>
                    {service.isOnlineAvailable && (
                      <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-medium">
                        {t('ኦንላይን', 'Online')}
                      </span>
                    )}
                  </div>
                  <h3 className="font-semibold text-gray-900 mb-1 group-hover:text-primary-700 transition-colors">
                    {t(service.nameAm, service.nameEn)}
                  </h3>
                  <p className="text-sm text-gray-500 mb-3 line-clamp-2">
                    {service.institution?.nameEn}
                  </p>
                  <div className="flex items-center justify-between text-xs text-gray-400">
                    <span className="flex items-center gap-1">
                      <Clock size={12} />
                      {service.processingDays} {t('ቀናት', 'days')}
                    </span>
                    {service.fees !== null && (
                      <span className="font-medium text-secondary-600">
                        {service.fees === 0 ? t('ነጻ', 'Free') : `ETB ${service.fees}`}
                      </span>
                    )}
                  </div>
                </Link>
              ))}
        </div>
      </div>
    </section>
  );
}

function InstitutionsSection() {
  const { data, isLoading } = useSWR('/institutions?limit=6', fetcher);
  const { t } = useLanguage();

  return (
    <section className="py-16 bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex justify-between items-end mb-10">
          <div>
            <h2 className="section-title">{t('የአገልግሎት ሰጪ ድርጅቶች', 'Service provider organizations')}</h2>
            <p className="section-subtitle">{t('ከእነዚህ የመንግሥት ተቋማት አገልግሎቶችን በአንድ ቦታ ያግኙ', 'Access services from these government institutions all in one place')}</p>
          </div>
          <Link href="/institutions" className="flex items-center gap-1 text-primary-600 hover:text-primary-700 text-sm font-medium">
            {t('ሁሉም ተቋማት', 'All Institutions')} <ArrowRight size={16} />
          </Link>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {isLoading
            ? Array(6).fill(0).map((_, i) => (
                <div key={i} className="bg-white rounded-xl h-36 animate-pulse" />
              ))
            : data?.data?.map((inst: any) => (
                <Link
                  key={inst.id}
                  href={`/institutions/${inst.slug}`}
                  className="group bg-white border border-gray-200 rounded-xl p-6 card-hover flex items-center gap-4"
                >
                  <div className="w-14 h-14 bg-primary-100 rounded-xl flex items-center justify-center flex-shrink-0 group-hover:bg-primary-200 transition-colors">
                    <Building2 size={24} className="text-primary-700" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-gray-900 text-sm leading-tight group-hover:text-primary-700 transition-colors">
                      {t(inst.nameAm, inst.nameEn)}
                    </h3>
                    {inst.acronym && (
                      <p className="text-xs text-gray-500 mt-0.5">{inst.acronym}</p>
                    )}
                    <p className="text-xs text-gray-400 mt-1">
                      {inst._count?.services} {t('አገልግሎቶች', 'services')}
                    </p>
                  </div>
                  <ChevronRight size={16} className="text-gray-300 group-hover:text-primary-500 flex-shrink-0" />
                </Link>
              ))}
        </div>
      </div>
    </section>
  );
}

function NewsSection() {
  const { data, isLoading } = useSWR('/cms/news?limit=3', fetcher);
  const { t } = useLanguage();

  return (
    <section className="py-16 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex justify-between items-end mb-10">
          <div>
            <h2 className="section-title">{t('የቅርብ ጊዜ ዜናዎች', 'Latest News')}</h2>
            <p className="section-subtitle">{t('አዲስ ዜናዎች እና ማስታወቂያዎች', 'News and announcements')}</p>
          </div>
          <Link href="/news" className="flex items-center gap-1 text-primary-600 hover:text-primary-700 text-sm font-medium">
            {t('ሁሉም ዜናዎች', 'All News')} <ArrowRight size={16} />
          </Link>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {isLoading
            ? Array(3).fill(0).map((_, i) => <div key={i} className="bg-gray-100 rounded-xl h-64 animate-pulse" />)
            : data?.data?.map((item: any, idx: number) => (
                <Link
                  key={item.id}
                  href={`/news/${item.slug}`}
                  className={`group bg-white border border-gray-200 rounded-xl overflow-hidden card-hover ${idx === 0 ? 'md:col-span-1' : ''}`}
                >
                  <div className="h-40 bg-gradient-to-br from-primary-100 to-primary-200 relative">
                    {item.isFeatured && (
                      <span className="absolute top-3 left-3 bg-secondary-500 text-white text-xs font-semibold px-2 py-0.5 rounded-full">
                        {t('ተለይቶ', 'Featured')}
                      </span>
                    )}
                    <div className="absolute inset-0 flex items-center justify-center">
                      <FileText size={32} className="text-primary-300" />
                    </div>
                  </div>
                  <div className="p-5">
                    <p className="text-xs text-gray-400 mb-2">{formatDate(item.publishedAt || item.createdAt)}</p>
                    <h3 className="font-semibold text-gray-900 text-sm leading-snug group-hover:text-primary-700 transition-colors line-clamp-2 mb-2">
                      {t(item.titleAm, item.titleEn)}
                    </h3>
                    {item.summaryEn && (
                      <p className="text-xs text-gray-500 line-clamp-2">{item.summaryEn}</p>
                    )}
                  </div>
                </Link>
              ))}
        </div>
      </div>
    </section>
  );
}

function CTASection() {
  const { t } = useLanguage();

  return (
    <section className="py-16 bg-gradient-to-r from-secondary-500 to-secondary-600 text-white">
      <div className="max-w-4xl mx-auto px-4 text-center">
        <h2 className="text-3xl md:text-4xl font-bold mb-4">
          {t('ዛሬ ዜጋ ይሆኑ', 'Register as a Citizen Today')}
        </h2>
        <p className="text-lg mb-8 text-yellow-100">
          {t(
            'ምዝገባ ያድርጉ እና ከቤትዎ ሆነው የመንግሥት አገልግሎቶችን ያግኙ',
            'Register your account and access government services from anywhere, anytime.'
          )}
        </p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link
            href="/citizen/register"
            className="bg-white text-secondary-600 font-bold px-8 py-3 rounded-xl hover:bg-yellow-50 transition-colors"
          >
            {t('አሁን ይመዝገቡ', 'Register Now')}
          </Link>
          <Link
            href="/services"
            className="border-2 border-white text-white font-semibold px-8 py-3 rounded-xl hover:bg-white/10 transition-colors"
          >
            {t('አገልግሎቶችን ያሰሱ', 'Browse Services')}
          </Link>
        </div>
      </div>
    </section>
  );
}

function YouTubeSection() {
  const { t } = useLanguage();
  const playlistId = process.env.NEXT_PUBLIC_YOUTUBE_PLAYLIST_ID?.trim();
  const channelUrl = process.env.NEXT_PUBLIC_YOUTUBE_CHANNEL_URL?.trim();

  return (
    <section className="bg-gray-50 py-16 md:py-20">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:px-6 lg:grid-cols-[0.7fr_1.3fr] lg:items-center">
        <div>
          <div className="mb-4 flex size-12 items-center justify-center rounded-lg bg-red-50 text-red-600">
            <Play size={24} />
          </div>
          <h2 className="text-3xl font-bold text-gray-950">
            {t('MESOB በዩቲዩብ', 'MESOB on YouTube')}
          </h2>
          <p className="mt-3 max-w-lg text-base leading-7 text-gray-600">
            {t(
              'ስለ አገልግሎቶቻችን፣ ሂደቶችና ዜናዎች የቅርብ ጊዜ ቪዲዮዎችን እዚህ ይመልከቱ።',
              'Watch our latest videos about services, processes, and news from the MESOB Center.'
            )}
          </p>
          {channelUrl && (
            <a
              href={channelUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 inline-flex items-center gap-2 rounded-lg bg-red-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-red-700"
            >
              <Play size={17} />
              {t('የዩቲዩብ ቻናላችንን ይጎብኙ', 'Visit our YouTube channel')}
            </a>
          )}
        </div>

        <div className="aspect-video overflow-hidden rounded-xl bg-gray-950 shadow-lg">
          {playlistId ? (
            <iframe
              className="h-full w-full"
              src={`https://www.youtube-nocookie.com/embed/videoseries?list=${encodeURIComponent(playlistId)}`}
              title={t('የMESOB የዩቲዩብ ቪዲዮዎች', 'MESOB YouTube videos')}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              referrerPolicy="strict-origin-when-cross-origin"
              allowFullScreen
            />
          ) : (
            <div className="flex h-full flex-col items-center justify-center px-6 text-center text-white">
              <Play size={36} className="text-red-500" />
              <p className="mt-4 font-semibold">{t('ቪዲዮዎች በቅርቡ ይታያሉ', 'Videos will appear here soon')}</p>
              <p className="mt-1 text-sm text-gray-300">{t('የዩቲዩብ ቻናላችን ሲዘጋጅ ይመልከቱ', 'Check back when our channel is configured')}</p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function ContactBanner() {
  const { t } = useLanguage();
  return (
    <section className="py-10 bg-primary-50 border-y border-primary-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="grid sm:grid-cols-3 gap-6 text-center">
          <div className="flex flex-col items-center gap-2">
            <div className="w-12 h-12 bg-primary-100 rounded-full flex items-center justify-center">
              <Phone size={20} className="text-primary-700" />
            </div>
            <p className="font-semibold text-gray-800">{t('ስልኩን ይደውሉ', 'Call Us')}</p>
            <a href="tel:+251112345670" className="text-primary-600 hover:underline">+251-11-234-5670</a>
          </div>
          <div className="flex flex-col items-center gap-2">
            <div className="w-12 h-12 bg-primary-100 rounded-full flex items-center justify-center">
              <MapPin size={20} className="text-primary-700" />
            </div>
            <p className="font-semibold text-gray-800">{t('ጎብኙን', 'Visit Us')}</p>
            <p className="text-gray-600 text-sm">Wolkite, Gurage Zone</p>
          </div>
          <div className="flex flex-col items-center gap-2">
            <div className="w-12 h-12 bg-primary-100 rounded-full flex items-center justify-center">
              <Clock size={20} className="text-primary-700" />
            </div>
            <p className="font-semibold text-gray-800">{t('የሥራ ሰዓት', 'Working Hours')}</p>
            <p className="text-gray-600 text-sm">Mon–Fri: 8:30am–5:30pm</p>
          </div>
        </div>
      </div>
    </section>
  );
}

export default function HomePage() {
  return (
    <>
      <HeroSection />
      <CommunitySection />
      <StatsSection />
      <InstitutionsSection />
      <ServiceCategoriesSection />
      <PopularServicesSection />
      <NewsSection />
      <CTASection />
      <YouTubeSection />
      <ContactBanner />
    </>
  );
}
