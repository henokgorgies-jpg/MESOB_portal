'use client';

import useSWR from 'swr';
import { Building2, Target, Eye, Users, Award, CheckCircle } from 'lucide-react';
import { fetcher } from '@/lib/api';
import { useLanguage } from '@/contexts/language-context';

const leadership = [
  { name: 'Ato Demeke Bekele', titleAm: 'የማዕከሉ ዳይሬክተር', titleEn: 'Center Director', since: '2023' },
  { name: 'W/ro Mekdes Haile', titleAm: 'ምክትል ዳይሬክተር፣ ኦፕሬሽንስ', titleEn: 'Deputy Director, Operations', since: '2023' },
  { name: 'Ato Girma Tadesse', titleAm: 'ምክትል ዳይሬክተር፣ ዲጂታል አገልግሎቶች', titleEn: 'Deputy Director, Digital Services', since: '2024' },
];

const principles = [
  { am: 'ዜጋን ያማከለ አገልግሎት አሰጣጥ', en: 'Citizen-centered service delivery' },
  { am: 'ግልጽነትና ተጠያቂነት', en: 'Transparency and accountability' },
  { am: 'ቅልጥፍናና በወቅቱ ማገልገል', en: 'Efficiency and timeliness' },
  { am: 'ለሁሉም ዜጎች እኩል ተደራሽነት', en: 'Equal access for all citizens' },
  { am: 'ቀጣይነት ያለው መሻሻል', en: 'Continuous improvement' },
  { am: 'ዲጂታል ተሳትፎና ተደራሽነት', en: 'Digital inclusion and accessibility' },
];

export default function AboutPage() {
  const { t } = useLanguage();
  const { data: page } = useSWR('/cms/pages/about', fetcher);

  if (page) {
    const title = t(page.titleAm || page.titleEn, page.titleEn || page.titleAm);
    const content = t(page.contentAm || page.contentEn || '', page.contentEn || page.contentAm || '');

    return (
      <div className="min-h-screen">
        <div className="hero-gradient text-white py-16">
          <div className="max-w-4xl mx-auto px-4 text-center">
            <h1 className="text-3xl md:text-4xl font-bold font-amharic">{title}</h1>
          </div>
        </div>
        <section className="py-16 bg-white">
          <article className="max-w-4xl mx-auto px-4 sm:px-6 whitespace-pre-line text-gray-700 leading-8">
            {content}
          </article>
        </section>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      {/* Hero */}
      <div className="hero-gradient text-white py-16">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <h1 className="text-3xl md:text-4xl font-bold mb-4 font-amharic">
            {t('ስለ ወልቂጤ MESOB ማዕከል', 'About Wolkite MESOB Center')}
          </h1>
          <p className="text-xl text-blue-200">{t('የወልቂጤ MESOB አንድ ቤት አገልግሎት ማዕከል', 'Wolkite MESOB One-Stop Service Center')}</p>
        </div>
      </div>

      {/* Background */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <Building2 className="text-primary-600" />
                <span className="text-primary-600 font-semibold uppercase text-sm tracking-wide">{t('ዳራ', 'Background')}</span>
              </div>
              <h2 className="text-3xl font-bold text-gray-900 mb-6">
                {t('ዜጎችን በተሻለ ሁኔታ ለማገልገል የተቋቋመ', 'Established to Serve Citizens Better')}
              </h2>
              <div className="space-y-4 text-gray-600 leading-relaxed">
                <p>
                  {t(
                    'የወልቂጤ MESOB አንድ ቤት አገልግሎት ማዕከል በብሔራዊው MESOB ኢኒሼቲቭ ስር በመካከለኛው ኢትዮጵያ ክልል በጉራጌ ዞን የሕዝብ አገልግሎት አሰጣጥን ለማዘመን ተቋቋመ። ዜጎች ወደ ተለያዩ ቢሮዎች መሄድ እንዳይጠበቅባቸው፣ በርካታ የመንግሥት ተቋማትን በአንድ ቦታ ለማሰባሰብ ማዕከሉ ተመረቀ።',
                    'The Wolkite MESOB One-Stop Service Center was established under the National MESOB Initiative to modernize public service delivery in Gurage Zone, Central Ethiopia Regional State. The center was inaugurated to bring multiple government agencies under a single roof, eliminating the need for citizens to visit multiple offices.'
                  )}
                </p>
                <p>
                  {t(
                    'በወልቂጤ ከተማ የሚገኘው ማዕከል በመላው ጉራጌ ዞን ላሉ ዜጎች ዋና የመንግሥት አገልግሎት መስጫ ነው። ከ15 በላይ የመንግሥት ተቋማት አገልግሎት የሚሰጡበት ሲሆን፣ በየቀኑ በሺዎች የሚቆጠሩ የአገልግሎት ጥያቄዎችን ያስተናግዳል።',
                    'Located in Wolkite town, the center serves as the primary government service delivery point for citizens across Gurage Zone. With more than 15 government institutions providing services, the center handles thousands of service requests daily.'
                  )}
                </p>
                <p>
                  {t(
                    'ማዕከሉ በመካከለኛው ኢትዮጵያ ክልል መመሪያ ስር ይሰራል፤ ከብሔራዊው የMESOB ማዕቀፍ ጋር በመጣጣም የጉራጌ ዞን ዜጎችን ልዩ ፍላጎቶች ያስተናግዳል።',
                    'The center operates under the guidance of the Central Ethiopia Regional State and aligns with the national MESOB framework while adapting to the specific needs of Gurage Zone citizens.'
                  )}
                </p>
              </div>
            </div>
            <div className="bg-primary-50 rounded-2xl p-8">
              <div className="grid grid-cols-2 gap-6">
                {[
                  { num: '15+', labelAm: 'አጋር ተቋማት', labelEn: 'Partner Institutions' },
                  { num: '50+', labelAm: 'የመንግሥት አገልግሎቶች', labelEn: 'Government Services' },
                  { num: '500+', labelAm: 'የዕለት ጎብኚዎች', labelEn: 'Daily Visitors' },
                  { num: '98%', labelAm: 'የእርካታ መጠን', labelEn: 'Satisfaction Rate' },
                ].map((stat) => (
                  <div key={stat.labelEn} className="text-center bg-white rounded-xl p-4 shadow-sm">
                    <p className="text-3xl font-bold text-primary-700">{stat.num}</p>
                    <p className="text-gray-600 text-sm mt-1">{t(stat.labelAm, stat.labelEn)}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Vision & Mission */}
      <section className="py-16 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="grid md:grid-cols-2 gap-8">
            <div className="bg-white rounded-2xl p-8 shadow-sm border border-gray-100">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-primary-100 rounded-xl flex items-center justify-center">
                  <Eye className="text-primary-600" size={20} />
                </div>
                <h3 className="text-xl font-bold text-gray-900">{t('ራዕይ', 'Vision')}</h3>
              </div>
              <p className="text-gray-600 leading-relaxed">
                {t(
                  'በኢትዮጵያ በተደራሽነቱ፣ በቅልጥፍናውና በታማኝነቱ ቀዳሚ የመንግሥት አገልግሎት ማዕከል መሆን፤ እያንዳንዱ የጉራጌ ዞን ዜጋ ጥራት ያለውን የሕዝብ አገልግሎት በክብርና በግልጽነት፣ ያለ አላስፈላጊ ጫና እንዲያገኝ ማድረግ።',
                  'To be the most accessible, efficient, and trusted government service center in Ethiopia, where every citizen of Gurage Zone can access quality public services with dignity, transparency, and without unnecessary burden.'
                )}
              </p>
            </div>
            <div className="bg-white rounded-2xl p-8 shadow-sm border border-gray-100">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-secondary-100 rounded-xl flex items-center justify-center">
                  <Target className="text-secondary-600" size={20} />
                </div>
                <h3 className="text-xl font-bold text-gray-900">{t('ተልዕኮ', 'Mission')}</h3>
              </div>
              <p className="text-gray-600 leading-relaxed">
                {t(
                  'በዘመናዊ ዲጂታል ሥርዓቶች፣ በሰለጠነ ሠራተኛና በቀለጠፉ ሂደቶች የተቀናጁ፣ ዜጋን ያማከሉ የመንግሥት አገልግሎቶችን መስጠት፤ የአገልግሎት ጊዜን መቀነስ፣ ሙስናን ማስወገድና የጉራጌ ዞን ዜጎችን እርካታ ማሳደግ።',
                  'To provide integrated, citizen-centered government services through modern digital systems, trained staff, and streamlined processes — reducing service time, eliminating corruption, and increasing satisfaction for all citizens of Gurage Zone.'
                )}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Strategic Objectives */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-10">
            <h2 className="text-3xl font-bold text-gray-900 mb-3">{t('ስትራቴጂያዊ ዓላማዎች', 'Strategic Objectives')}</h2>
            <p className="text-gray-500">{t('በሕዝብ አገልግሎት አሰጣጥ ልህቀት ለማምጣት የያዝነው እቅድ', 'Our roadmap for excellence in public service delivery')}</p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              { titleAm: 'ዲጂታል ሽግግር', titleEn: 'Digital Transformation', descAm: 'ብቁ የሆኑ አገልግሎቶችን ለ24/7 የዜጎች ተደራሽነት ወደ ኦንላይን መድረኮች ማሸጋገር።', descEn: 'Migrate all eligible services to online platforms for 24/7 citizen access.' },
              { titleAm: 'የአገልግሎት ጥራት', titleEn: 'Service Quality', descAm: 'አማካይ የአገልግሎት ጊዜን መቀነስና ከ95% በላይ የዜጎች እርካታ ማሳካት።', descEn: 'Reduce average service time and achieve 95%+ citizen satisfaction scores.' },
              { titleAm: 'የሠራተኞች ልህቀት', titleEn: 'Staff Excellence', descAm: 'ሁሉንም ሠራተኞች በአክብሮትና በቅልጥፍና እንዲያገለግሉ ማሰልጠንና ማበረታታት።', descEn: 'Train and motivate all staff to deliver respectful, efficient services.' },
              { titleAm: 'ግልጽ አስተዳደር', titleEn: 'Transparent Governance', descAm: 'የአፈጻጸም መረጃን ማቅረብና በሁሉም ደረጃዎች ተጠያቂነትን ማረጋገጥ።', descEn: 'Publish performance data and enforce accountability at all levels.' },
              { titleAm: 'አካታች ተደራሽነት', titleEn: 'Inclusive Access', descAm: 'ተጋላጭ ቡድኖችን ጨምሮ ለሁሉም ዜጎች አገልግሎቶች ተደራሽ መሆናቸውን ማረጋገጥ።', descEn: 'Ensure services are accessible to all citizens including vulnerable groups.' },
              { titleAm: 'የክልል አመራር', titleEn: 'Regional Leadership', descAm: 'ለመካከለኛው ኢትዮጵያ ክልል ምሳሌ የሚሆን የአንድ ቤት አገልግሎት ማዕከል መሆን።', descEn: 'Become the model one-stop service center for Central Ethiopia Region.' },
            ].map((obj) => (
              <div key={obj.titleEn} className="bg-gray-50 rounded-xl p-6 border border-gray-100">
                <div className="flex items-start gap-3">
                  <CheckCircle className="text-primary-500 mt-0.5 flex-shrink-0" size={20} />
                  <div>
                    <h4 className="font-semibold text-gray-900 mb-1">{t(obj.titleAm, obj.titleEn)}</h4>
                    <p className="text-sm text-gray-600">{t(obj.descAm, obj.descEn)}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Leadership */}
      <section className="py-16 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-10">
            <h2 className="text-3xl font-bold text-gray-900 mb-3">{t('አመራር', 'Leadership')}</h2>
          </div>
          <div className="grid sm:grid-cols-3 gap-6 max-w-3xl mx-auto">
            {leadership.map((leader) => (
              <div key={leader.name} className="bg-white rounded-xl p-6 text-center shadow-sm border border-gray-100">
                <div className="w-16 h-16 bg-primary-100 rounded-full mx-auto mb-4 flex items-center justify-center">
                  <Users className="text-primary-600" size={24} />
                </div>
                <h4 className="font-bold text-gray-900">{leader.name}</h4>
                <p className="text-primary-600 text-sm mt-1">{t(leader.titleAm, leader.titleEn)}</p>
                <p className="text-gray-400 text-xs mt-1">{t(`ከ${leader.since} ጀምሮ`, `Since ${leader.since}`)}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Service Principles */}
      <section className="py-16 bg-primary-700 text-white">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <Award size={40} className="mx-auto mb-4 text-secondary-300" />
          <h2 className="text-3xl font-bold mb-8">{t('የአገልግሎት አሰጣጥ መርሆዎቻችን', 'Our Service Delivery Principles')}</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            {principles.map((p) => (
              <div key={p.en} className="flex items-center gap-3 bg-white/10 rounded-lg px-5 py-3 text-left">
                <CheckCircle size={18} className="text-secondary-300 flex-shrink-0" />
                <span>{t(p.am, p.en)}</span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
