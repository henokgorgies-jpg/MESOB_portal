import { ContentStatus, PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import {
  catalogCategories,
  catalogFeeNoteAm,
  catalogFeeNoteEn,
  catalogInstitutions,
  documentCatalogServices,
} from '../apps/api/src/prisma/catalog-data';

const prisma = new PrismaClient();

async function main() {
  const adminPassword = process.env.ADMIN_PASSWORD;
  const citizenPassword = process.env.CITIZEN_PASSWORD;
  if (!adminPassword || adminPassword.length < 24 || !citizenPassword || citizenPassword.length < 24) {
    throw new Error('Set unique ADMIN_PASSWORD and CITIZEN_PASSWORD values of at least 24 characters before seeding.');
  }

  console.log('🌱 Seeding MESOB Portal database...');

  // ===== ROLES =====
  const roles = [
    { name: 'super_admin', displayName: 'Super Administrator', isSystem: true },
    { name: 'mesob_admin', displayName: 'MESOB Center Administrator', isSystem: true },
    { name: 'mesob_manager', displayName: 'MESOB Manager', isSystem: true },
    { name: 'institution_admin', displayName: 'Institution Administrator', isSystem: true },
    { name: 'service_officer', displayName: 'Service Officer', isSystem: true },
    { name: 'reception_officer', displayName: 'Reception Officer', isSystem: true },
    { name: 'queue_officer', displayName: 'Queue and Counter Officer', isSystem: true },
    { name: 'citizen', displayName: 'Citizen', isSystem: true },
    { name: 'content_editor', displayName: 'Content Editor', isSystem: true },
    { name: 'auditor', displayName: 'Auditor', isSystem: true },
  ];

  for (const role of roles) {
    await prisma.role.upsert({
      where: { name: role.name },
      update: {},
      create: role,
    });
  }
  console.log('✅ Roles seeded');

  // ===== SUPER ADMIN USER =====
  const adminHash = await bcrypt.hash(adminPassword, 12);
  const superAdminRole = await prisma.role.findUnique({ where: { name: 'super_admin' } });
  if (!superAdminRole) {
    throw new Error('Required super_admin role was not seeded.');
  }

  const admin = await prisma.user.upsert({
    where: { email: 'admin@mesob.et' },
    update: {},
    create: {
      email: 'admin@mesob.et',
      phone: '+251910000000',
      passwordHash: adminHash,
      firstName: 'Super',
      lastName: 'Admin',
      status: 'ACTIVE',
      emailVerified: true,
      phoneVerified: true,
      userRoles: { create: { roleId: superAdminRole.id } },
    },
  });
  console.log('✅ Super admin user seeded (admin@mesob.et)');

  // ===== TEST CITIZEN =====
  const citizenHash = await bcrypt.hash(citizenPassword, 12);
  const citizenRole = await prisma.role.findUnique({ where: { name: 'citizen' } });
  if (!citizenRole) {
    throw new Error('Required citizen role was not seeded.');
  }
  const citizen = await prisma.user.upsert({
    where: { email: 'citizen@test.et' },
    update: {},
    create: {
      email: 'citizen@test.et',
      phone: '+251911111111',
      passwordHash: citizenHash,
      firstName: 'Abebe',
      lastName: 'Kebede',
      status: 'ACTIVE',
      emailVerified: true,
      phoneVerified: true,
      userRoles: { create: { roleId: citizenRole.id } },
    },
  });
  await prisma.citizenProfile.upsert({
    where: { userId: citizen.id },
    update: {},
    create: { userId: citizen.id, city: 'Wolkite', zone: 'Gurage', region: 'Central Ethiopia' },
  });
  console.log('✅ Test citizen seeded (citizen@test.et)');

  // ===== SERVICE CATEGORIES =====
  const categories = [
    { slug: 'business-registration', nameAm: 'የንግድ ምዝገባ', nameEn: 'Business Registration', iconName: 'briefcase', colorHex: '#2563EB', displayOrder: 1 },
    { slug: 'land-property', nameAm: 'የመሬት እና ንብረት', nameEn: 'Land & Property', iconName: 'home', colorHex: '#16A34A', displayOrder: 2 },
    { slug: 'civil-status', nameAm: 'የሲቪል ሁኔታ', nameEn: 'Civil Status', iconName: 'users', colorHex: '#9333EA', displayOrder: 3 },
    { slug: 'tax-revenue', nameAm: 'ግብር እና ገቢ', nameEn: 'Tax & Revenue', iconName: 'banknote', colorHex: '#EA580C', displayOrder: 4 },
    { slug: 'education', nameAm: 'ትምህርት', nameEn: 'Education', iconName: 'graduation-cap', colorHex: '#0891B2', displayOrder: 5 },
    { slug: 'health', nameAm: 'ጤና', nameEn: 'Health', iconName: 'heart-pulse', colorHex: '#DC2626', displayOrder: 6 },
    { slug: 'justice-legal', nameAm: 'ፍትህ እና ህጋዊ', nameEn: 'Justice & Legal', iconName: 'scale', colorHex: '#4F46E5', displayOrder: 7 },
    { slug: 'social-affairs', nameAm: 'ማህበራዊ ጉዳይ', nameEn: 'Social Affairs', iconName: 'heart-handshake', colorHex: '#BE185D', displayOrder: 8 },
    ...catalogCategories,
  ];
  for (const cat of categories) {
    await prisma.serviceCategory.upsert({
      where: { slug: cat.slug },
      update: {},
      create: { ...cat, isActive: true },
    });
  }
  console.log('✅ Service categories seeded');

  // ===== INSTITUTIONS =====
  const institutions = [
    {
      slug: 'gurage-zone-trade',
      nameAm: 'የጉራጌ ዞን ንግድ ቢሮ',
      nameEn: 'Gurage Zone Trade & Industry Office',
      acronym: 'GZTIO',
      description: 'Responsible for business registration, licensing, and trade regulation in Gurage Zone.',
      phone: '+251112345671',
      email: 'trade@guragezone.gov.et',
      displayOrder: 1,
    },
    {
      slug: 'gurage-zone-land',
      nameAm: 'የጉራጌ ዞን የመሬት ጉዳዮች ቢሮ',
      nameEn: 'Gurage Zone Land Administration Office',
      acronym: 'GZLAO',
      description: 'Handles land registration, titling, surveying, and property transfers.',
      phone: '+251112345672',
      email: 'land@guragezone.gov.et',
      displayOrder: 2,
    },
    {
      slug: 'wolkite-city-admin',
      nameAm: 'ወልቂጤ ከተማ አስተዳደር',
      nameEn: 'Wolkite City Administration',
      acronym: 'WCA',
      description: 'Provides civil registration, municipal permits, and city administration services.',
      phone: '+251112345673',
      email: 'admin@wolkite.gov.et',
      displayOrder: 3,
    },
    {
      slug: 'gurage-zone-revenue',
      nameAm: 'የጉራጌ ዞን ገቢዎች ቢሮ',
      nameEn: 'Gurage Zone Revenue Authority',
      acronym: 'GZRA',
      description: 'Tax registration, payment, and compliance services.',
      phone: '+251112345674',
      email: 'revenue@guragezone.gov.et',
      displayOrder: 4,
    },
    {
      slug: 'gurage-zone-justice',
      nameAm: 'የጉራጌ ዞን ፍትህ ቢሮ',
      nameEn: 'Gurage Zone Justice Office',
      acronym: 'GZJO',
      description: 'Legal aid, notary, and justice services.',
      phone: '+251112345675',
      email: 'justice@guragezone.gov.et',
      displayOrder: 5,
    },
    ...catalogInstitutions,
  ];

  for (const inst of institutions) {
    await prisma.institution.upsert({
      where: { slug: inst.slug },
      update: {},
      create: { ...inst, status: 'ACTIVE' },
    });
  }
  console.log('✅ Institutions seeded');

  // ===== SERVICES =====
  const tradeInst = await prisma.institution.findUnique({ where: { slug: 'gurage-zone-trade' } });
  const landInst = await prisma.institution.findUnique({ where: { slug: 'gurage-zone-land' } });
  const cityInst = await prisma.institution.findUnique({ where: { slug: 'wolkite-city-admin' } });
  const revInst = await prisma.institution.findUnique({ where: { slug: 'gurage-zone-revenue' } });
  const justiceInst = await prisma.institution.findUnique({ where: { slug: 'gurage-zone-justice' } });

  const bizCat = await prisma.serviceCategory.findUnique({ where: { slug: 'business-registration' } });
  const landCat = await prisma.serviceCategory.findUnique({ where: { slug: 'land-property' } });
  const civilCat = await prisma.serviceCategory.findUnique({ where: { slug: 'civil-status' } });
  const taxCat = await prisma.serviceCategory.findUnique({ where: { slug: 'tax-revenue' } });
  const justCat = await prisma.serviceCategory.findUnique({ where: { slug: 'justice-legal' } });

  if (!tradeInst || !landInst || !cityInst || !revInst || !justiceInst ||
      !bizCat || !landCat || !civilCat || !taxCat || !justCat) {
    throw new Error('Required service institutions or categories are missing.');
  }

  const services = [
    {
      code: 'SVC-001',
      slug: 'new-business-registration',
      nameAm: 'አዲስ የንግድ ምዝገባ',
      nameEn: 'New Business Registration',
      descriptionEn: 'Register a new business entity in Gurage Zone. Applicable for sole proprietorships, partnerships, and private limited companies.',
      eligibility: 'Ethiopian nationals aged 18+, or legally registered entities.',
      fees: 250.00,
      feeDescription: 'ETB 250 registration fee payable at CBE or via Telebirr.',
      processingDays: 5,
      institutionId: tradeInst.id,
      categoryId: bizCat.id,
      isOnlineAvailable: true,
      deliveryMode: 'BOTH',
      displayOrder: 1,
    },
    {
      code: 'SVC-002',
      slug: 'business-license-renewal',
      nameAm: 'የንግድ ፈቃድ ምርሻ',
      nameEn: 'Business License Renewal',
      descriptionEn: 'Annual renewal of existing business license.',
      eligibility: 'Existing registered businesses with valid tax compliance.',
      fees: 150.00,
      processingDays: 3,
      institutionId: tradeInst.id,
      categoryId: bizCat.id,
      isOnlineAvailable: true,
      deliveryMode: 'BOTH',
      displayOrder: 2,
    },
    {
      code: 'SVC-003',
      slug: 'land-title-registration',
      nameAm: 'የመሬት ርስት ምዝገባ',
      nameEn: 'Land Title Registration',
      descriptionEn: 'Official registration and issuance of land title certificates.',
      eligibility: 'Landowners with documented ownership.',
      fees: 500.00,
      processingDays: 14,
      institutionId: landInst.id,
      categoryId: landCat.id,
      isOnlineAvailable: false,
      deliveryMode: 'IN_PERSON',
      displayOrder: 1,
    },
    {
      code: 'SVC-004',
      slug: 'birth-certificate',
      nameAm: 'የልደት የምስክር ወረቀት',
      nameEn: 'Birth Certificate',
      descriptionEn: 'Issuance of official birth certificate for individuals registered in Wolkite.',
      fees: 50.00,
      processingDays: 2,
      institutionId: cityInst.id,
      categoryId: civilCat.id,
      isOnlineAvailable: false,
      deliveryMode: 'IN_PERSON',
      displayOrder: 1,
    },
    {
      code: 'SVC-005',
      slug: 'tax-identification-number',
      nameAm: 'የታክስ መለያ ቁጥር',
      nameEn: 'Tax Identification Number (TIN)',
      descriptionEn: 'Registration and issuance of Tax Identification Number for individuals and businesses.',
      fees: 0,
      processingDays: 3,
      institutionId: revInst.id,
      categoryId: taxCat.id,
      isOnlineAvailable: true,
      deliveryMode: 'BOTH',
      displayOrder: 1,
    },
    {
      code: 'SVC-006',
      slug: 'notary-services',
      nameAm: 'ኖተሪ አገልግሎቶች',
      nameEn: 'Notary Services',
      descriptionEn: 'Authentication and notarization of legal documents.',
      fees: 100.00,
      processingDays: 1,
      institutionId: justiceInst.id,
      categoryId: justCat.id,
      isOnlineAvailable: false,
      deliveryMode: 'IN_PERSON',
      displayOrder: 1,
    },
  ];

  for (const svc of services) {
    await prisma.service.upsert({
      where: { code: svc.code },
      update: {},
      create: { ...svc as any, status: 'ACTIVE' },
    });
  }
  console.log('✅ Services seeded');

  for (const svc of documentCatalogServices) {
    const institution = await prisma.institution.findUnique({ where: { slug: svc.institutionSlug } });
    const category = await prisma.serviceCategory.findUnique({ where: { slug: svc.categorySlug } });
    if (!institution || !category) {
      throw new Error(`Missing catalog relation for ${svc.code}`);
    }

    await prisma.service.upsert({
      where: { code: svc.code },
      update: {
        slug: svc.slug,
        nameAm: svc.nameAm,
        nameEn: svc.nameEn,
        institutionId: institution.id,
        categoryId: category.id,
        fees: null,
        feeDescriptionAm: catalogFeeNoteAm,
        feeDescription: catalogFeeNoteEn,
        processingDays: null,
        processingTimeAm: svc.processingTimeAm,
        processingTimeEn: svc.processingTimeEn,
        deliveryMode: 'IN_PERSON',
        isOnlineAvailable: false,
        status: 'ACTIVE',
        deletedAt: null,
      },
      create: {
        code: svc.code,
        slug: svc.slug,
        nameAm: svc.nameAm,
        nameEn: svc.nameEn,
        institutionId: institution.id,
        categoryId: category.id,
        fees: null,
        feeDescriptionAm: catalogFeeNoteAm,
        feeDescription: catalogFeeNoteEn,
        processingTimeAm: svc.processingTimeAm,
        processingTimeEn: svc.processingTimeEn,
        deliveryMode: 'IN_PERSON',
        isOnlineAvailable: false,
        status: 'ACTIVE',
      },
    });
  }
  console.log(`✅ Standardized catalog seeded (${documentCatalogServices.length} entries)`);

  // ===== SERVICE COUNTERS =====
  const counters = [
    {
      id: 'mesob-counter-01',
      number: 'Counter 01',
      nameAm: 'መስኮት 01 (መሬትና ንብረት)',
      nameEn: 'Counter 01 (Land & Property)',
      institutionId: landInst.id,
    },
    {
      id: 'mesob-counter-02',
      number: 'Counter 02',
      nameAm: 'መስኮት 02 (ንግድና ኢንዱስትሪ)',
      nameEn: 'Counter 02 (Trade & Industry)',
      institutionId: tradeInst.id,
    },
    {
      id: 'mesob-counter-03',
      number: 'Counter 03',
      nameAm: 'መስኮት 03 (የሲቪል ሁኔታ)',
      nameEn: 'Counter 03 (Civil Status)',
      institutionId: cityInst.id,
    },
    {
      id: 'mesob-counter-04',
      number: 'Counter 04',
      nameAm: 'መስኮት 04 (ግብርና ገቢ)',
      nameEn: 'Counter 04 (Tax & Revenue)',
      institutionId: revInst.id,
    },
    {
      id: 'mesob-counter-05',
      number: 'Counter 05',
      nameAm: 'መስኮት 05 (ፍትሕና ሕግ)',
      nameEn: 'Counter 05 (Justice & Legal)',
      institutionId: justiceInst.id,
    },
  ];
  for (const counter of counters) {
    await prisma.serviceCounter.upsert({
      where: { id: counter.id },
      update: {
        number: counter.number,
        nameAm: counter.nameAm,
        nameEn: counter.nameEn,
        institutionId: counter.institutionId,
        isActive: true,
        status: 'ACTIVE',
      },
      create: {
        ...counter,
        isActive: true,
        status: 'ACTIVE',
      },
    });
  }
  console.log(`✅ Service counters seeded (${counters.length} counters)`);

  // ===== BANNERS =====
  const banners = [
    {
      titleAm: 'እንኳን ወደ ወልቂጤ MESOB አንድ ቤት አገልግሎት ማዕከል ደህና መጡ',
      titleEn: 'Welcome to Wolkite MESOB One-Stop Service Center',
      subtitleEn: 'Efficient, transparent, and citizen-centered government services',
      imageUrl: '/images/banner-1.jpg',
      displayOrder: 1,
      isActive: true,
    },
    {
      titleAm: 'ፈጣን እና ቀልጣፋ አገልግሎት',
      titleEn: 'Fast & Efficient Public Services',
      subtitleEn: 'All government services in one place — saving your time and effort',
      imageUrl: '/images/banner-2.jpg',
      displayOrder: 2,
      isActive: true,
    },
  ];
  for (const banner of banners) {
    await prisma.banner.create({ data: banner }).catch(() => {});
  }
  console.log('✅ Banners seeded');

  // ===== FAQs =====
  const faqs = [
    {
      questionEn: 'What is MESOB One-Stop Service Center?',
      questionAm: 'MESOB አንድ ቤት አገልግሎት ማዕከል ምንድን ነው?',
      answerEn: 'MESOB One-Stop Service Center is a government facility in Wolkite that brings multiple government services under one roof, making it easier for citizens to access services without visiting multiple offices.',
      answerAm: 'MESOB አንድ ቤት አገልግሎት ማዕከል በወልቂጤ የሚገኝ የመንግሥት ተቋም ሲሆን ዜጎች ወደ ብዙ ቢሮዎች ሳይሄዱ ከአንድ ቦታ አገልግሎቶችን ማግኘት እንዲችሉ ያደርጋል።',
      displayOrder: 1,
    },
    {
      questionEn: 'What documents should I bring for service?',
      questionAm: 'ለአገልግሎት ምን ሰነዶች ማምጣት አለብኝ?',
      answerEn: 'Required documents vary by service. Please check the specific service page for detailed requirements. Generally, you should bring your original ID, recent photos, and any relevant supporting documents.',
      answerAm: 'የሚያስፈልጉ ሰነዶች እንደ አገልግሎቱ ይለያያሉ። ዝርዝር መስፈርቶች ለማወቅ የተወሰነ የአገልግሎት ገጹን ያረጋግጡ።',
      displayOrder: 2,
    },
    {
      questionEn: 'How do I track my application?',
      questionAm: 'ማመልከቻዬን እንዴት እከታተላለሁ?',
      answerEn: 'You can track your application online using your reference number. Log in to your citizen account and go to "My Applications" to see the current status.',
      answerAm: 'ማመልከቻዎን በማጣቀሻ ቁጥርዎ ኦንላይን መከታተል ይችላሉ። ወደ ዜጎች መለያዎ ይግቡ እና "የኔ ማመልከቻዎች" ወደሚለው ይሂዱ።',
      displayOrder: 3,
    },
    {
      questionEn: 'What are the working hours?',
      questionAm: 'የሥራ ሰዓቶቹ ምንድን ናቸው?',
      answerEn: 'The center is open Monday to Friday from 8:30 AM to 5:30 PM, and Saturday from 8:30 AM to 12:30 PM. The center is closed on Sundays and public holidays.',
      answerAm: 'ማዕከሉ ከሰኞ እስከ አርብ ከ8:30 - 5:30 እና ቅዳሜ ከ8:30 - 12:30 ድረስ ክፍት ነው። እሁድ እና ሕዝባዊ በዓላት ዝጋ ይሆናሉ።',
      displayOrder: 4,
    },
  ];
  for (const faq of faqs) {
    await prisma.faq.create({ data: { ...faq, isActive: true } }).catch(() => {});
  }
  console.log('✅ FAQs seeded');

  // ===== SYSTEM SETTINGS =====
  const settings = [
    { key: 'center_name_en', value: 'Wolkite MESOB One-Stop Service Center', group: 'general', isPublic: true },
    { key: 'center_name_am', value: 'ወልቂጤ MESOB አንድ ቤት አገልግሎት ማዕከል', group: 'general', isPublic: true },
    { key: 'center_phone', value: '+251112345670', group: 'contact', isPublic: true },
    { key: 'center_email', value: 'info@mesob.et', group: 'contact', isPublic: true },
    { key: 'center_address', value: 'Wolkite Town, Gurage Zone, Central Ethiopia', group: 'contact', isPublic: true },
    { key: 'working_hours', value: 'Mon-Fri: 8:30am-5:30pm, Sat: 8:30am-12:30pm', group: 'general', isPublic: true },
    { key: 'latitude', value: '8.2883', group: 'location', isPublic: true },
    { key: 'longitude', value: '37.7730', group: 'location', isPublic: true },
    { key: 'maintenance_mode', value: 'false', group: 'system', isPublic: false },
  ];
  for (const setting of settings) {
    await prisma.systemSetting.upsert({
      where: { key: setting.key },
      update: {},
      create: setting,
    });
  }
  console.log('✅ System settings seeded');

  // ===== NEWS =====
  const news = [
    {
      slug: 'mesob-center-opens-2024',
      titleEn: 'Wolkite MESOB Center Officially Opens to the Public',
      titleAm: 'ወልቂጤ MESOB ማዕከል ለሕዝብ ይፋ ተከፈተ',
      summaryEn: 'The Wolkite MESOB One-Stop Service Center has officially opened its doors, bringing 15+ government services under one roof.',
      contentEn: '<p>The Wolkite MESOB One-Stop Service Center has officially opened its doors to citizens of Gurage Zone. The center, located in Wolkite town, brings together more than 15 government agencies to provide seamless, efficient, and transparent services to the public.</p><p>Citizens can now access services ranging from business registration and land administration to civil status and tax services — all in one convenient location.</p>',
      isFeatured: true,
      status: ContentStatus.PUBLISHED,
      publishedAt: new Date('2024-01-15'),
    },
    {
      slug: 'online-services-launched',
      titleEn: 'MESOB Portal Launches Online Service Applications',
      titleAm: 'MESOB ፖርታል ኦንላይን አገልግሎት ማመልከቻ ጀመረ',
      summaryEn: 'Citizens can now apply for selected government services online through the MESOB digital portal.',
      contentEn: '<p>In a significant step towards digital governance, the Wolkite MESOB Center has launched online service applications. Citizens can now apply for business registration, TIN registration, and other selected services from the comfort of their homes.</p>',
      isFeatured: false,
      status: ContentStatus.PUBLISHED,
      publishedAt: new Date('2024-03-01'),
    },
  ];
  for (const item of news) {
    await prisma.news.upsert({
      where: { slug: item.slug },
      update: {},
      create: item,
    });
  }
  console.log('✅ News seeded');

  await prisma.page.upsert({
    where: { slug: 'about' },
    update: {},
    create: {
      slug: 'about',
      titleAm: 'ስለ ወልቂጤ MESOB ማዕከል',
      titleEn: 'About Wolkite MESOB Center',
      contentAm: [
        'የወልቂጤ MESOB አንድ ቤት አገልግሎት ማዕከል በብሔራዊው MESOB ኢኒሼቲቭ ስር በጉራጌ ዞን የሕዝብ አገልግሎት አሰጣጥን ለማዘመን ተቋቋመ። ማዕከሉ በርካታ የመንግሥት ተቋማትን በአንድ ቦታ በማሰባሰብ ዜጎች አገልግሎትን በቀላሉ እንዲያገኙ ያደርጋል።',
        'ራዕይ',
        'ለእያንዳንዱ የጉራጌ ዞን ዜጋ ጥራት ያለውን የሕዝብ አገልግሎት በክብር፣ በግልጽነትና በቅልጥፍና ማቅረብ።',
        'ተልዕኮ',
        'በዘመናዊ ዲጂታል ሥርዓቶችና በተቀናጁ ሂደቶች ዜጋን ያማከሉ የመንግሥት አገልግሎቶችን መስጠት፤ የአገልግሎት ጊዜን መቀነስና የዜጎችን እርካታ ማሳደግ።',
      ].join('\n\n'),
      contentEn: [
        'The Wolkite MESOB One-Stop Service Center was established under the National MESOB Initiative to modernize public service delivery in Gurage Zone. It brings government institutions together so citizens can access services more easily.',
        'Vision',
        'Provide every citizen in Gurage Zone with quality public services delivered with dignity, transparency, and efficiency.',
        'Mission',
        'Deliver integrated, citizen-centered government services through modern digital systems and streamlined processes, reducing service time and improving citizen satisfaction.',
      ].join('\n\n'),
      status: ContentStatus.PUBLISHED,
      publishedAt: new Date(),
    },
  });
  console.log('✅ About page seeded');

  console.log('\n🎉 Database seeding completed successfully!');
  console.log('\n📋 Test Credentials:');
  console.log('   Super Admin: admin@mesob.et (password from ADMIN_PASSWORD)');
  console.log('   Test Citizen: citizen@test.et (password from CITIZEN_PASSWORD)');
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
