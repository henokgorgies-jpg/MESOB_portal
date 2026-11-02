import { Metadata } from 'next';
import { Building2, Target, Eye, Users, Award, CheckCircle } from 'lucide-react';

export const metadata: Metadata = {
  title: 'About Us',
  description: 'Learn about the Wolkite MESOB One-Stop Service Center',
};

const leadership = [
  { name: 'Ato Demeke Bekele', title: 'Center Director', since: '2023' },
  { name: 'W/ro Mekdes Haile', title: 'Deputy Director, Operations', since: '2023' },
  { name: 'Ato Girma Tadesse', title: 'Deputy Director, Digital Services', since: '2024' },
];

const principles = [
  'Citizen-centered service delivery',
  'Transparency and accountability',
  'Efficiency and timeliness',
  'Equal access for all citizens',
  'Continuous improvement',
  'Digital inclusion and accessibility',
];

export default function AboutPage() {
  return (
    <div className="min-h-screen">
      {/* Hero */}
      <div className="hero-gradient text-white py-16">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <h1 className="text-3xl md:text-4xl font-bold mb-4 font-amharic">
            ስለ ወልቂጤ MESOB ማዕከል
          </h1>
          <p className="text-xl text-blue-200">About Wolkite MESOB One-Stop Service Center</p>
        </div>
      </div>

      {/* Background */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <Building2 className="text-primary-600" />
                <span className="text-primary-600 font-semibold uppercase text-sm tracking-wide">Background</span>
              </div>
              <h2 className="text-3xl font-bold text-gray-900 mb-6">
                Established to Serve Citizens Better
              </h2>
              <div className="space-y-4 text-gray-600 leading-relaxed">
                <p>
                  The Wolkite MESOB One-Stop Service Center was established under the National MESOB Initiative 
                  to modernize public service delivery in Gurage Zone, Central Ethiopia Regional State. 
                  The center was inaugurated to bring multiple government agencies under a single roof, 
                  eliminating the need for citizens to visit multiple offices.
                </p>
                <p>
                  Located in Wolkite town, the center serves as the primary government service delivery point 
                  for citizens across Gurage Zone. With more than 15 government institutions providing services, 
                  the center handles thousands of service requests daily.
                </p>
                <p>
                  The center operates under the guidance of the Central Ethiopia Regional State and aligns 
                  with the national MESOB framework while adapting to the specific needs of Gurage Zone citizens.
                </p>
              </div>
            </div>
            <div className="bg-primary-50 rounded-2xl p-8">
              <div className="grid grid-cols-2 gap-6">
                {[
                  { num: '15+', label: 'Partner Institutions' },
                  { num: '50+', label: 'Government Services' },
                  { num: '500+', label: 'Daily Visitors' },
                  { num: '98%', label: 'Satisfaction Rate' },
                ].map((stat) => (
                  <div key={stat.label} className="text-center bg-white rounded-xl p-4 shadow-sm">
                    <p className="text-3xl font-bold text-primary-700">{stat.num}</p>
                    <p className="text-gray-600 text-sm mt-1">{stat.label}</p>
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
                <h3 className="text-xl font-bold text-gray-900">Vision</h3>
              </div>
              <p className="text-gray-600 leading-relaxed">
                To be the most accessible, efficient, and trusted government service center in Ethiopia, 
                where every citizen of Gurage Zone can access quality public services with dignity, 
                transparency, and without unnecessary burden.
              </p>
            </div>
            <div className="bg-white rounded-2xl p-8 shadow-sm border border-gray-100">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-secondary-100 rounded-xl flex items-center justify-center">
                  <Target className="text-secondary-600" size={20} />
                </div>
                <h3 className="text-xl font-bold text-gray-900">Mission</h3>
              </div>
              <p className="text-gray-600 leading-relaxed">
                To provide integrated, citizen-centered government services through modern digital systems, 
                trained staff, and streamlined processes — reducing service time, eliminating corruption, 
                and increasing satisfaction for all citizens of Gurage Zone.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Strategic Objectives */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-10">
            <h2 className="text-3xl font-bold text-gray-900 mb-3">Strategic Objectives</h2>
            <p className="text-gray-500">Our roadmap for excellence in public service delivery</p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              { title: 'Digital Transformation', desc: 'Migrate all eligible services to online platforms for 24/7 citizen access.' },
              { title: 'Service Quality', desc: 'Reduce average service time and achieve 95%+ citizen satisfaction scores.' },
              { title: 'Staff Excellence', desc: 'Train and motivate all staff to deliver respectful, efficient services.' },
              { title: 'Transparent Governance', desc: 'Publish performance data and enforce accountability at all levels.' },
              { title: 'Inclusive Access', desc: 'Ensure services are accessible to all citizens including vulnerable groups.' },
              { title: 'Regional Leadership', desc: 'Become the model one-stop service center for Central Ethiopia Region.' },
            ].map((obj) => (
              <div key={obj.title} className="bg-gray-50 rounded-xl p-6 border border-gray-100">
                <div className="flex items-start gap-3">
                  <CheckCircle className="text-primary-500 mt-0.5 flex-shrink-0" size={20} />
                  <div>
                    <h4 className="font-semibold text-gray-900 mb-1">{obj.title}</h4>
                    <p className="text-sm text-gray-600">{obj.desc}</p>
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
            <h2 className="text-3xl font-bold text-gray-900 mb-3">Leadership</h2>
          </div>
          <div className="grid sm:grid-cols-3 gap-6 max-w-3xl mx-auto">
            {leadership.map((leader) => (
              <div key={leader.name} className="bg-white rounded-xl p-6 text-center shadow-sm border border-gray-100">
                <div className="w-16 h-16 bg-primary-100 rounded-full mx-auto mb-4 flex items-center justify-center">
                  <Users className="text-primary-600" size={24} />
                </div>
                <h4 className="font-bold text-gray-900">{leader.name}</h4>
                <p className="text-primary-600 text-sm mt-1">{leader.title}</p>
                <p className="text-gray-400 text-xs mt-1">Since {leader.since}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Service Principles */}
      <section className="py-16 bg-primary-700 text-white">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <Award size={40} className="mx-auto mb-4 text-secondary-300" />
          <h2 className="text-3xl font-bold mb-8">Our Service Delivery Principles</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            {principles.map((p) => (
              <div key={p} className="flex items-center gap-3 bg-white/10 rounded-lg px-5 py-3 text-left">
                <CheckCircle size={18} className="text-secondary-300 flex-shrink-0" />
                <span>{p}</span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
