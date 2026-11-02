export interface CatalogImportEntry {
  code: string;
  slug: string;
  nameAm: string;
  nameEn: string;
  institutionSlug: string;
  categorySlug: string;
  processingTimeAm?: string;
  processingTimeEn?: string;
}

export const catalogCategories = [
  { slug: 'banking-payments', nameAm: 'ባንክና ዲጂታል ክፍያ', nameEn: 'Banking & Digital Payments', iconName: 'landmark', colorHex: '#0F766E', displayOrder: 9 },
  { slug: 'city-construction', nameAm: 'የከተማ ግንባታና ፈቃዶች', nameEn: 'City Construction & Permits', iconName: 'building', colorHex: '#B45309', displayOrder: 10 },
  { slug: 'identity-services', nameAm: 'የመታወቂያ አገልግሎቶች', nameEn: 'Identity Services', iconName: 'id-card', colorHex: '#0369A1', displayOrder: 11 },
  { slug: 'employment', nameAm: 'የሥራ ስምሪት', nameEn: 'Employment', iconName: 'briefcase-business', colorHex: '#4D7C0F', displayOrder: 12 },
  { slug: 'public-utilities', nameAm: 'የመገልገያና ፖስታ አገልግሎቶች', nameEn: 'Utilities & Postal Services', iconName: 'plug', colorHex: '#C2410C', displayOrder: 13 },
];

export const catalogInstitutions = [
  { slug: 'wolkite-document-services', nameAm: 'የውልና ማስረጃ አገልግሎት', nameEn: 'Wolkite Contract and Document Services', description: 'Provider assignment and service details require confirmation against the source draft.', displayOrder: 6 },
  { slug: 'commercial-bank-ethiopia-wolkite', nameAm: 'የኢትዮጵያ ንግድ ባንክ - ወልቂጤ', nameEn: 'Commercial Bank of Ethiopia - Wolkite', description: 'Provider details require confirmation against the source draft.', displayOrder: 7 },
  { slug: 'wolkite-city-revenue', nameAm: 'የወልቂጤ ከተማ ገቢዎች ጽሕፈት ቤት', nameEn: 'Wolkite City Revenue Office', description: 'Provider details require confirmation against the source draft.', displayOrder: 8 },
  { slug: 'wolkite-city-land', nameAm: 'የወልቂጤ ከተማ የመሬት አስተዳደር ቢሮ', nameEn: 'Wolkite City Land Administration Office', description: 'Provider details require confirmation against the source draft.', displayOrder: 9 },
  { slug: 'wolkite-city-building', nameAm: 'የወልቂጤ ከተማ ግንባታና ቁጥጥር ቢሮ', nameEn: 'Wolkite City Construction and Control Office', description: 'Provider details require confirmation against the source draft.', displayOrder: 10 },
  { slug: 'ethio-telecom-wolkite', nameAm: 'ኢትዮ ቴሌኮም - ወልቂጤ', nameEn: 'Ethio Telecom - Wolkite', description: 'Provider details require confirmation against the source draft.', displayOrder: 11 },
  { slug: 'fayda-registration-desk', nameAm: 'የፋይዳ ምዝገባ አገልግሎት ዴስክ', nameEn: 'Fayda Registration Service Desk', description: 'Listing does not imply an active integration or authorization.', displayOrder: 12 },
  { slug: 'wolkite-employment-office', nameAm: 'የወልቂጤ ሥራ ስምሪት ጽሕፈት ቤት', nameEn: 'Wolkite Employment Office', description: 'Provider details require confirmation against the source draft.', displayOrder: 13 },
  { slug: 'wolkite-mesob-business-office', nameAm: 'የወልቂጤ መሶብ ንግድና ገበያ ልማት ጽሕፈት ቤት', nameEn: 'Wolkite MESOB Trade and Market Development Office', description: 'Provider details require confirmation against the source draft.', displayOrder: 14 },
  { slug: 'ethiopian-electric-utility-wolkite', nameAm: 'የኢትዮጵያ ኤሌክትሪክ አገልግሎት - ወልቂጤ', nameEn: 'Ethiopian Electric Utility - Wolkite', description: 'Provider details require confirmation against the source draft.', displayOrder: 15 },
  { slug: 'ethiopost-wolkite', nameAm: 'ኢትዮ ፖስታ - ወልቂጤ', nameEn: 'Ethiopost - Wolkite', description: 'Provider details require confirmation against the source draft.', displayOrder: 16 },
  { slug: 'ethiopian-road-fund-wolkite', nameAm: 'የኢትዮጵያ የመንገድ ፈንድ አገልግሎት', nameEn: 'Ethiopian Road Fund Service', description: 'Provider details require confirmation against the source draft.', displayOrder: 17 },
];

const landServices = [
  ['001', 'debt-and-encumbrance-clearance-information', 'እዳና እገዳ ነጻ መረጃ የመስጠት አገልግሎት', 'Debt and Encumbrance Clearance Information', '1 ሰዓት 10 ደቂቃ', '1 hour 10 minutes'],
  ['002', 'register-encumbrance', 'እግድ የማገድ አገልግሎት', 'Encumbrance Registration', '43 ደቂቃ', '43 minutes'],
  ['003', 'release-encumbrance', 'እግድ የማንሳት አገልግሎት', 'Encumbrance Release', '1 ሰዓት', '1 hour'],
  ['004', 'respond-to-court-order', 'የፍርድ ቤት ትዕዛዝ ምላሽ የመስጠት አገልግሎት', 'Court Order Response', '1 ቀን 16 ሰዓት 20 ደቂቃ', '1 day 16 hours 20 minutes'],
  ['005', 'provide-cadaster-information', 'ለካዳስተር መረጃ የመስጠት አገልግሎት', 'Cadastre Information', '1 ሰዓት', '1 hour'],
  ['006', 'verify-no-property-registered', 'በስማቸው ቤት አለመኖሩን የማጣራት አገልግሎት', 'No-Property Record Verification', '1 ሰዓት 25 ደቂቃ', '1 hour 25 minutes'],
  ['007', 'respond-to-inquiries-1', 'ለጥያቄዎች ምላሽ የመስጠት አገልግሎት (1)', 'Inquiry Response (1)', '1 ሰዓት 15 ደቂቃ', '1 hour 15 minutes'],
  ['008', 'respond-to-inquiries-2', 'ለጥያቄዎች ምላሽ የመስጠት አገልግሎት (2)', 'Inquiry Response (2)', '1 ሰዓት 25 ደቂቃ', '1 hour 25 minutes'],
  ['009', 'publish-lost-title-notice', 'የጠፋ የይዞታ ካርታ በጋዜጣ ማሳወጅ', 'Publish Notice for a Lost Title Map', '3 ሰዓት 15 ደቂቃ', '3 hours 15 minutes'],
  ['010', 'request-file-review', 'ፋይል ይጣራልኝ ጥያቄ', 'Request a Property File Review', '1 ሰዓት 25 ደቂቃ', '1 hour 25 minutes'],
  ['011', 'issue-title-confirmation-map', 'የይዞታ ማረጋገጫ ካርታ የመስጠት አገልግሎት', 'Issue a Title Confirmation Map', '2 ሰዓት 35 ደቂቃ', '2 hours 35 minutes'],
  ['012', 'property-tax-payment', 'ግብር ክፍያ አገልግሎት', 'Property Tax Payment', '1 ሰዓት 20 ደቂቃ', '1 hour 20 minutes'],
  ['013', 'lease-payment', 'ሊዝ ክፍያ አገልግሎት', 'Lease Payment', '1 ሰዓት 30 ደቂቃ', '1 hour 30 minutes'],
  ['014', 'investment-service', 'ኢንቨስትመንት', 'Investment Service', '3 ሰዓት', '3 hours'],
  ['015', 'property-valuation', 'የንብረት ግምት የመስጠት አገልግሎት', 'Property Valuation', '5 ሰዓት 30 ደቂቃ', '5 hours 30 minutes'],
  ['016', 'redevelopment-service', 'የመልሶ ማልማት አገልግሎት', 'Redevelopment Service', '11 ሰዓት 20 ደቂቃ', '11 hours 20 minutes'],
  ['017', 'property-name-transfer', 'የስም ዝውውር አገልግሎት', 'Property Title Transfer', '1 ቀን 8 ሰዓት 55 ደቂቃ', '1 day 8 hours 55 minutes'],
  ['018', 'permanent-transfer-service', 'ቋሚ ሸኚ', 'Permanent Transfer Service', '2 ቀን 18 ሰዓት 40 ደቂቃ', '2 days 18 hours 40 minutes'],
  ['019', 'replacement-plot-allocation', 'ምትክ ቦታ መስጠት', 'Replacement Plot Allocation', '2 ሰዓት', '2 hours'],
  ['020', 'correct-title-map', 'የይዞታ ካርታ ይስተካከልልኝ ጥያቄ', 'Correct a Title Map', '30 ደቂቃ', '30 minutes'],
  ['021', 'prepare-new-land', 'አዲስ መሬት ዝግጅት ሥራ', 'Prepare New Land Parcel', '8 ሰዓት', '8 hours'],
  ['022', 'prepare-replacement-land-change', 'የምትክ መሬት ለውጥ ዝግጅት', 'Prepare Replacement Land Change', '3 ቀን 8 ሰዓት', '3 days 8 hours'],
  ['023', 'document-free-issuance-1', 'ሰነድ አልባ የመስጠት አገልግሎት (1)', 'Document-Free Issuance (1)', '0 ሰከንድ (በምንጩ እንደተጻፈ)', '0 seconds (as stated in source)'],
  ['024', 'document-free-issuance-2', 'ሰነድ አልባ የመስጠት አገልግሎት (2)', 'Document-Free Issuance (2)', '70 ቀን 23 ሰዓት 20 ደቂቃ', '70 days 23 hours 20 minutes'],
  ['025', 'demarcate-property-boundary', 'የይዞታ ወሰን ይከለልልኝ ጥያቄ', 'Property Boundary Demarcation', '3 ሰዓት 9 ደቂቃ', '3 hours 9 minutes'],
  ['026', 'merge-property-parcels', 'ይዞታ የመቀላቀል አገልግሎት', 'Merge Property Parcels', '2 ሰዓት 55 ደቂቃ', '2 hours 55 minutes'],
  ['027', 'prepare-lease-agreement', 'የሊዝ ውል ማዋዋል አገልግሎት', 'Prepare a Lease Agreement', '1 ሰዓት 20 ደቂቃ', '1 hour 20 minutes'],
  ['028', 'subdivide-property', 'ይዞታ የመክፈል አገልግሎት', 'Subdivide a Property Parcel', '3 ሰዓት 15 ደቂቃ', '3 hours 15 minutes'],
  ['029', 'compensation-and-replacement', 'የካሳና ምትክ የመስጠት አገልግሎት', 'Compensation and Replacement', '1 ሰዓት 55 ደቂቃ', '1 hour 55 minutes'],
  ['030', 'resolve-boundary-dispute', 'የድንበር ክርክር መፍታት አገልግሎት', 'Resolve a Boundary Dispute', '6 ሰዓት 35 ደቂቃ', '6 hours 35 minutes'],
  ['031', 'replacement-map-copy', 'ምትክ ካርታ/ደብተር ኮፒ የመስጠት አገልግሎት', 'Issue a Replacement Map or Ledger Copy', 'አልተገለጸም', 'Not stated in source'],
] as const;

const otherServices = [
  ['WKM-DOC-001', 'authenticate-power-of-attorney', 'የውክልና ሰነድ ማረጋገጥ', 'Power of Attorney Authentication', 'wolkite-document-services', 'justice-legal'],
  ['WKM-DOC-002', 'authenticate-loan-agreement', 'የብድር ውል ማረጋገጥ', 'Loan Agreement Authentication', 'wolkite-document-services', 'justice-legal'],
  ['WKM-DOC-003', 'authenticate-property-sale-contract', 'የንብረት ሽያጭ ውል ማረጋገጥ', 'Property Sale Contract Authentication', 'wolkite-document-services', 'justice-legal'],
  ['WKM-DOC-004', 'authenticate-rental-contract', 'የኪራይ ውል ማረጋገጥ', 'Rental Contract Authentication', 'wolkite-document-services', 'justice-legal'],
  ['WKM-DOC-005', 'authenticate-property-gift-contract', 'የንብረት ስጦታ ውል ማረጋገጥ', 'Property Gift Contract Authentication', 'wolkite-document-services', 'justice-legal'],
  ['WKM-DOC-006', 'register-foreign-documents', 'የውጭ ሀገር ሰነዶች ምዝገባ', 'Foreign Document Registration', 'wolkite-document-services', 'justice-legal'],
  ['WKM-DOC-007', 'revoke-power-of-attorney', 'የውክልና ስልጣን መሻር', 'Revoke a Power of Attorney', 'wolkite-document-services', 'justice-legal'],
  ['WKM-DOC-008', 'amend-contract', 'የተለያዩ ውሎችን ማሻሻል', 'Contract Amendment', 'wolkite-document-services', 'justice-legal'],
  ['WKM-DOC-009', 'terminate-contract', 'የውል ቀሪ ማድረግ', 'Contract Termination', 'wolkite-document-services', 'justice-legal'],
  ['WKM-DOC-010', 'declaration-of-consent', 'የፈቃደኝነት መግለጫ', 'Declaration of Consent', 'wolkite-document-services', 'justice-legal'],
  ['WKM-DOC-011', 'register-translated-documents', 'የትርጉም ሰነዶች ማረጋገጥና መመዝገብ', 'Authenticate and Register Translated Documents', 'wolkite-document-services', 'justice-legal'],
  ['WKM-DOC-012', 'register-memorandum-of-association', 'የመመስረቻ ጽሑፍ ማረጋገጥና መመዝገብ', 'Memorandum of Association Authentication and Registration', 'wolkite-document-services', 'justice-legal'],
  ['WKM-DOC-013', 'register-affidavit', 'የቃለ መሃላ ሰነድ ማረጋገጥና መመዝገብ', 'Affidavit Authentication and Registration', 'wolkite-document-services', 'justice-legal'],
  ['WKM-DOC-014', 'certify-true-copy', 'የሰነዶች እውነተኛ ኮፒ ማመሳከሪያ', 'True Copy Certification', 'wolkite-document-services', 'justice-legal'],
  ['WKM-DOC-015', 'register-meeting-minutes-resolution', 'የቃለ ጉባኤ/የውሳኔ ሰነድ ማረጋገጥና መመዝገብ', 'Meeting Minutes or Resolution Authentication and Registration', 'wolkite-document-services', 'justice-legal'],
  ['WKM-DOC-016', 'employment-contract', 'የሥራ ውል', 'Employment Contract', 'wolkite-document-services', 'justice-legal'],
  ['WKM-DOC-017', 'partnership-agreement', 'በጋራ አብሮ የመሥራት ወይም የሽርክና ውል', 'Joint Work or Partnership Agreement', 'wolkite-document-services', 'justice-legal'],
  ['WKM-DOC-018', 'release-inheritance-share', 'የውርስ መብት ድርሻ መልቀቅ ውል', 'Inheritance Share Release Agreement', 'wolkite-document-services', 'justice-legal'],
  ['WKM-DOC-019', 'premarital-property-agreement', 'ከጋብቻ በፊት የሚደረግ የግል ንብረትን ማግለል ውል', 'Premarital Separate Property Agreement', 'wolkite-document-services', 'justice-legal'],
  ['WKM-DOC-020', 'intellectual-property-agreement', 'የአእምሮአዊ ንብረት ሽያጭ/ስጦታ/የኪራይ ውል', 'Intellectual Property Sale, Gift, or Rental Agreement', 'wolkite-document-services', 'justice-legal'],
  ['WKM-DOC-021', 'technology-transfer-agreement', 'የቴክኖሎጂ ሽግግር ስምምነት ውል', 'Technology Transfer Agreement', 'wolkite-document-services', 'justice-legal'],
  ['WKM-DOC-022', 'foreign-trade-cooperation-agreement', 'የውጭ ንግድ የትብብር ስምምነት ውል', 'Foreign Trade Cooperation Agreement', 'wolkite-document-services', 'justice-legal'],
  ['WKM-DOC-023', 'transfer-investment-project-agreement', 'በትግበራ ላይ ያለ የኢንቨስትመንት ፕሮጀክት ማስተላለፍ ውል', 'Transfer an Active Investment Project Agreement', 'wolkite-document-services', 'justice-legal'],
  ['WKM-DOC-024', 'franchise-agreement', 'የፍራንቻይዚንግ ስምምነት ውል', 'Franchise Agreement', 'wolkite-document-services', 'justice-legal'],
  ['WKM-DOC-025', 'divide-jointly-owned-property', 'በጋራ ስም የተመዘገበ የማይንቀሳቀስ ንብረት የመካፈል ውል', 'Jointly Owned Property Division Agreement', 'wolkite-document-services', 'justice-legal'],
  ['WKM-DOC-026', 'property-sharing-agreement', 'የንብረት ማጋራት ውል', 'Property Sharing Agreement', 'wolkite-document-services', 'justice-legal'],
  ['WKM-DOC-027', 'will-registration', 'ኑዛዜ', 'Will Registration', 'wolkite-document-services', 'justice-legal'],
  ['WKM-DOC-028', 'usufruct-agreement', 'የአላባ ጥቅም ውል', 'Usufruct Agreement', 'wolkite-document-services', 'justice-legal'],
  ['WKM-DOC-029', 'direct-trade-linkage-agreement', 'የቀጥታ ግብይት ትስስር ውል', 'Direct Trade Linkage Agreement', 'wolkite-document-services', 'justice-legal'],
  ['WKM-DOC-030', 'guarantee-agreement', 'የዋስትና ውል', 'Guarantee Agreement', 'wolkite-document-services', 'justice-legal'],

  ['WKM-CBE-001', 'bank-account-opening', 'የአካውንት መክፈቻ', 'Bank Account Opening', 'commercial-bank-ethiopia-wolkite', 'banking-payments'],
  ['WKM-CBE-002', 'digital-payment-service', 'ዲጅታል የክፍያ አገልግሎት', 'Digital Payment Service', 'commercial-bank-ethiopia-wolkite', 'banking-payments'],
  ['WKM-TAX-001', 'taxpayer-tin-issuance', 'የግብር ከፋይ ቲን መስጠት', 'Taxpayer TIN Issuance', 'wolkite-city-revenue', 'tax-revenue'],
  ['WKM-TAX-002', 'e-filing-e-payment-password', 'የኢ-ፋይሊንግና ኢ-ፔይመንት ይለፍ ቃል መስጠት', 'E-filing and E-payment Password', 'wolkite-city-revenue', 'tax-revenue'],
  ['WKM-TAX-003', 'level-two-taxpayer-registration', 'የደረጃ ሁለት ግብር ከፋዮች ምዝገባ', 'Level Two Taxpayer Registration', 'wolkite-city-revenue', 'tax-revenue'],

  ['WKM-CL-001', 'register-property-security', 'የቋሚ ንብረት እዳ መያዣ/ዋስትና ምዝገባ', 'Register a Property Security Interest', 'wolkite-city-land', 'land-property'],
  ['WKM-CL-002', 'cancel-real-estate-security', 'የጋራ ሕንጻ ንብረት እዳ ስረዛ ምዝገባ', 'Cancel Real Estate Security Registration', 'wolkite-city-land', 'land-property'],
  ['WKM-CL-003', 'register-court-attachment', 'የፍርድ ቤት ዕግድ ምዝገባ', 'Register a Court Attachment', 'wolkite-city-land', 'land-property'],
  ['WKM-CL-004', 'release-court-attachment', 'የፍርድ ቤት ዕግድ ስረዛ ምዝገባ', 'Release a Court Attachment', 'wolkite-city-land', 'land-property'],
  ['WKM-CL-005', 'renew-property-security-registration', 'የቋሚ ንብረት እዳ ምዝገባ ዕድሳት', 'Renew Property Security Registration', 'wolkite-city-land', 'land-property'],
  ['WKM-CL-006', 'issue-separate-property-map', 'የተናጠል ሰርተፍኬት/ካርታ አገልግሎት', 'Issue a Separate Property Certificate or Map', 'wolkite-city-land', 'land-property'],
  ['WKM-CL-007', 'verify-condominium-master-title', 'የጋራ ሕንጻ የእናት ማህደር ይዞታ ማረጋገጫ', 'Verify Condominium Master Title Record', 'wolkite-city-land', 'land-property'],
  ['WKM-CL-008', 'mixed-use-condominium-map', 'የግል አልሚ የጋራ ሕንጻ (Mixed Use)', 'Mixed-Use Condominium Mapping', 'wolkite-city-land', 'land-property'],
  ['WKM-CL-009', 'transfer-condominium-property-title', 'የጋራ ሕንጻ የስመ-ንብረት ዝውውር', 'Condominium Property Title Transfer', 'wolkite-city-land', 'land-property'],
  ['WKM-CL-010', 'transfer-real-estate-property-title', 'የሪል እስቴት የስመ-ንብረት ዝውውር', 'Real Estate Property Title Transfer', 'wolkite-city-land', 'land-property'],

  ['WKM-CB-001', 'plan-conformity-information', 'ፕላን ስምምነት መረጃ መስጠት', 'Provide Plan Conformity Information', 'wolkite-city-building', 'city-construction'],
  ['WKM-CB-002', 'new-construction-permit', 'አዲስ ግንባታ ፈቃድ መስጠት', 'New Construction Permit', 'wolkite-city-building', 'city-construction'],
  ['WKM-CB-003', 'building-modification-permit', 'የህንፃ የማሻሻያ ፈቃድ መስጠት', 'Building Modification Permit', 'wolkite-city-building', 'city-construction'],
  ['WKM-CB-004', 'building-name-or-use-change-permit', 'የስም እና አገልግሎት ለውጥ ፈቃድ መስጠት', 'Building Name or Use Change Permit', 'wolkite-city-building', 'city-construction'],
  ['WKM-CB-005', 'as-built-permit', 'አስቢውልት ፈቃድ መስጠት', 'As-Built Permit (Title to Confirm)', 'wolkite-city-building', 'city-construction'],
  ['WKM-CB-006', 'building-occupancy-permit', 'የህንፃ መጠቀሚያ ፈቃድ', 'Building Occupancy Permit', 'wolkite-city-building', 'city-construction'],
  ['WKM-CB-007', 'digital-advertising-permit', 'ዲጂታል ማስታወቂያ ፈቃድ', 'Digital Advertising Permit', 'wolkite-city-building', 'city-construction'],

  ['WKM-ET-001', 'ethio-telecom-service', 'የኢትዮጵያ ቴሌኮሚኒኬሽን አገልግሎት', 'Ethio Telecom Service', 'ethio-telecom-wolkite', 'public-utilities'],
  ['WKM-ET-002', 'telebirr-service', 'ቴሌብር አገልግሎት', 'Telebirr Service', 'ethio-telecom-wolkite', 'banking-payments'],
  ['WKM-ET-003', 'telebirr-account-opening', 'ቴሌብር አካውንት መክፈቻ', 'Telebirr Account Opening', 'ethio-telecom-wolkite', 'banking-payments'],
  ['WKM-FAY-001', 'fayda-registration', 'ፋይዳ ምዝገባ', 'Fayda Registration', 'fayda-registration-desk', 'identity-services'],
  ['WKM-FAY-002', 'fayda-demographic-biometric-update', 'የፋይዳ ስነህዝብና ባዮሜትሪክ መረጃ ለውጥ/እድሳት', 'Fayda Demographic or Biometric Update', 'fayda-registration-desk', 'identity-services'],
  ['WKM-FAY-003', 'fayda-identity-complaint', 'የፋይዳ ብሔራዊ ዲጂታል መታወቂያ ቅሬታ አቀራረብና አፈታት', 'Fayda Digital ID Complaint and Resolution', 'fayda-registration-desk', 'identity-services'],
  ['WKM-EMP-001', 'job-seeker-registration', 'የሥራ ፈላጊዎች ምዝገባ', 'Job Seeker Registration', 'wolkite-employment-office', 'employment'],

  ['WKM-TR-001', 'cancel-business-name-certificate', 'የንግድ ስም ምስክር ወረቀት መሰረዝ', 'Cancel a Business Name Certificate', 'wolkite-mesob-business-office', 'business-registration'],
  ['WKM-TR-002', 'amend-business-name-certificate', 'የንግድ ስም ምስክር ወረቀት ማሻሻል', 'Amend a Business Name Certificate', 'wolkite-mesob-business-office', 'business-registration'],
  ['WKM-TR-003', 'replacement-business-name-certificate', 'ምትክ የንግድ ስም ምስክር ወረቀት መስጠት', 'Replacement Business Name Certificate', 'wolkite-mesob-business-office', 'business-registration'],
  ['WKM-TR-004', 'issue-business-name-registration-certificate', 'የንግድ ስም ምዝገባ ምስክር ወረቀት ማውጣት', 'Issue a Business Name Registration Certificate', 'wolkite-mesob-business-office', 'business-registration'],
  ['WKM-TR-005', 'cancel-business-license-certificate', 'የንግድ ሥራ ፈቃድ ምስክር ወረቀት መሰረዝ', 'Cancel a Business License Certificate', 'wolkite-mesob-business-office', 'business-registration'],
  ['WKM-TR-006', 'replacement-business-license-certificate', 'ምትክ የንግድ ሥራ ፈቃድ ምስክር ወረቀት መስጠት', 'Replacement Business License Certificate', 'wolkite-mesob-business-office', 'business-registration'],
  ['WKM-TR-007', 'renew-business-license', 'የንግድ ሥራ ፈቃድ ማደስ', 'Renew a Business License', 'wolkite-mesob-business-office', 'business-registration'],
  ['WKM-TR-008', 'issue-business-license', 'የግለሰብ ነጋዴና የንግድ ማህበራት የንግድ ሥራ ፈቃድ መስጠት', 'Issue a Business License to an Individual Trader or Business Association', 'wolkite-mesob-business-office', 'business-registration'],
  ['WKM-TR-009', 'cancel-commercial-registration', 'የንግድ ምዝገባ ስረዛ', 'Cancel a Commercial Registration', 'wolkite-mesob-business-office', 'business-registration'],
  ['WKM-TR-010', 'replacement-commercial-registration-certificate', 'ምትክ የንግድ ምዝገባ ምስክር ወረቀት', 'Replacement Commercial Registration Certificate', 'wolkite-mesob-business-office', 'business-registration'],
  ['WKM-TR-011', 'amend-commercial-registration-certificate', 'የንግድ ምዝገባ ምስክር ወረቀት ማሻሻል', 'Amend a Commercial Registration Certificate', 'wolkite-mesob-business-office', 'business-registration'],
  ['WKM-TR-012', 'issue-commercial-registration-certificate', 'የግለሰብ ነጋዴና የንግድ ማህበራት የንግድ ምዝገባ ምስክር ወረቀት መስጠት', 'Issue a Commercial Registration Certificate', 'wolkite-mesob-business-office', 'business-registration'],
  ['WKM-TR-013', 'amend-business-entity-name', 'የንግድ ማህበራት የንግድ ድርጅት ስም ማሻሻል', 'Amend a Business Entity Name', 'wolkite-mesob-business-office', 'business-registration'],
  ['WKM-TR-014', 'register-business-entity-name', 'የንግድ ማህበራት የንግድ ድርጅት ስም ማስመዝገብ', 'Register a Business Entity Name', 'wolkite-mesob-business-office', 'business-registration'],
  ['WKM-TR-015', 'individual-preliminary-account-approval', 'የግለሰብ ቅድመ አካውንት ማጽደቅ', 'Approve an Individual Preliminary Account', 'wolkite-mesob-business-office', 'business-registration'],
  ['WKM-TR-016', 'association-preliminary-account-approval', 'የማህበራት ቅድመ አካውንት ማጽደቅ', 'Approve an Association Preliminary Account', 'wolkite-mesob-business-office', 'business-registration'],

  ['WKM-EEU-001', 'prepaid-electricity-card-top-up', 'የኤሌክትሪክ ካርድ መሙላት አገልግሎት', 'Prepaid Electricity Card Top-up', 'ethiopian-electric-utility-wolkite', 'public-utilities'],
  ['WKM-POST-001', 'ems-express-post', 'EP-01 — EMS ፈጣን ፖስታ', 'EMS Express Post', 'ethiopost-wolkite', 'public-utilities'],
  ['WKM-FAY-004', 'national-id-card-printing-and-delivery', 'የብሔራዊ መታወቂያ ህትመትና ማድረስ', 'National ID Card Printing and Delivery', 'fayda-registration-desk', 'identity-services'],
  ['WKM-RF-001', 'road-fund-service', 'የመንገድ ፈንድ አገልግሎት', 'Road Fund Service', 'ethiopian-road-fund-wolkite', 'public-utilities'],
] as const;

export const documentCatalogServices: CatalogImportEntry[] = [
  ...landServices.map(([number, slug, nameAm, nameEn, processingTimeAm, processingTimeEn]) => ({
    code: `WKM-LA-${number}`,
    slug: `land-${slug}`,
    nameAm,
    nameEn,
    institutionSlug: 'gurage-zone-land',
    categorySlug: 'land-property',
    processingTimeAm,
    processingTimeEn,
  })),
  ...otherServices.map(([code, slug, nameAm, nameEn, institutionSlug, categorySlug]) => ({
    code,
    slug: `catalog-${slug}`,
    nameAm,
    nameEn,
    institutionSlug,
    categorySlug,
  })),
];

export const catalogFeeNoteAm = 'የክፍያ መጠኑ በረቂቅ ሰነዱ ውስጥ ስላልተረጋገጠ ከኃላፊው ተቋም ያረጋግጡ።';
export const catalogFeeNoteEn = 'Fee information has not been verified; confirm the current amount with the responsible office.';
export const catalogReviewNoteAm = 'ከረቂቅ ሰነድ የተወሰደ መረጃ ነው። ስሞችን፣ መስፈርቶችን፣ ክፍያዎችንና የሂደት ጊዜዎችን ከኃላፊው ተቋም ያረጋግጡ።';
export const catalogReviewNoteEn = 'This catalog is based on a draft source. Confirm service names, requirements, fees, and processing times with the responsible office.';
