import type { Language } from '../types/digibhoomi.ts';

export const TRANSLATIONS: Record<
  Language,
  {
    brandTagline: string;
    navHome: string;
    navSearch: string;
    navMap: string;
    navQr: string;
    navHelp: string;
    signIn: string;
    openPortal: string;
    signOut: string;
    simpleMode: string;
    textSize: string;
    tutorialBtn: string;
    askBhoomiBot: string;
    prototypeBanner: string;
    heroTitle: string;
    heroSubtitle: string;
    heroPrimaryCta: string;
    heroSecondaryCta: string;
    quickSearchTitle: string;
    searchPlaceholder: string;
    searchBtn: string;
    district: string;
    taluk: string;
    village: string;
    surveyNumber: string;
    subdivisionNumber: string;
    classification: string;
    allDistricts: string;
    allClassifications: string;
    resetFilters: string;
    landArea: string;
    ownerName: string;
    fathersName: string;
    documentNumber: string;
    registrationDate: string;
    guidelineValueTitle: string;
    estimatedMarketTitle: string;
    valuationUnavailable: string;
    ownershipHistoryTitle: string;
    validationTitle: string;
    verificationTimelineTitle: string;
    gisDisclaimer: string;
    qrTitle: string;
    qrSubtitle: string;
    verifyNow: string;
    downloadQr: string;
    printRecord: string;
    citizenPortal: string;
    officerPortal: string;
    adminPortal: string;
    registerLandTitle: string;
    uploadDocumentTitle: string;
    tutorialSteps: Array<{ title: string; body: string }>;
  }
> = {
  en: {
    brandTagline: 'Transforming Land Records into Digital Trust',
    navHome: 'Home',
    navSearch: 'Land Search',
    navMap: 'GIS Map',
    navQr: 'QR Verify',
    navHelp: 'Help',
    signIn: 'Sign In',
    openPortal: 'My Portal',
    signOut: 'Sign Out',
    simpleMode: 'Simple Mode',
    textSize: 'Large Text',
    tutorialBtn: 'Tutorial',
    askBhoomiBot: 'BhoomiBot AI',
    prototypeBanner:
      'Prototype Demonstration Mode — Official government databases (TN e-Services / TNREGINET) are not directly connected. Sample records and estimates are shown for workflow demonstration.',
    heroTitle: 'Transparent Digital Land Identification, Validation & Verification',
    heroSubtitle:
      'Search Tamil Nadu demonstration parcels by survey number, inspect GIS boundaries, compare government guideline vs. estimated market values, and validate records with OCR and QR verification.',
    heroPrimaryCta: 'Search Land Records',
    heroSecondaryCta: 'Open Citizen Registration',
    quickSearchTitle: 'Instant Survey Lookup',
    searchPlaceholder: 'Filter by village or district...',
    searchBtn: 'Search Parcels',
    district: 'District',
    taluk: 'Taluk',
    village: 'Village',
    surveyNumber: 'Survey No.',
    subdivisionNumber: 'Subdivision',
    classification: 'Classification',
    allDistricts: 'All Districts',
    allClassifications: 'All Classifications',
    resetFilters: 'Reset',
    landArea: 'Land Area',
    ownerName: 'Recorded Owner',
    fathersName: "Father's / Guardian Name",
    documentNumber: 'Document No.',
    registrationDate: 'Registration Date',
    guidelineValueTitle: '1. Government Guideline Value',
    estimatedMarketTitle: '2. Estimated Market Value (Indicative)',
    valuationUnavailable: 'Valuation Data Not Available',
    ownershipHistoryTitle: 'Recorded Ownership History',
    validationTitle: 'Intelligent Validation & Risk Indicators',
    verificationTimelineTitle: 'Application & Officer Verification History',
    gisDisclaimer:
      'Map boundaries and coordinates are indicative demonstration layers only. A selected map point is never proof of legal ownership or an exact FMB survey boundary.',
    qrTitle: 'QR Code Record Verification',
    qrSubtitle:
      'Verify the authenticity and current approval status of a DigiBhoomi record. Public pages omit private personal details for citizen privacy.',
    verifyNow: 'Verify Record',
    downloadQr: 'Download QR PNG',
    printRecord: 'Print / Save PDF',
    citizenPortal: 'Citizen Workspace',
    officerPortal: 'Officer Review Desk',
    adminPortal: 'Administrator Console',
    registerLandTitle: 'Step-by-Step Land Record Registration',
    uploadDocumentTitle: 'Upload Document & Run Gemini OCR Check',
    tutorialSteps: [
      {
        title: '1. Welcome to DigiBhoomi',
        body: 'DigiBhoomi helps citizens, revenue officers, and administrators digitize land records, verify survey details, and review valuation data transparently.',
      },
      {
        title: '2. Role-Based Dashboards',
        body: 'Citizens submit and track applications; Government Officers examine OCR alerts and verify parcels; Administrators monitor system analytics and audit logs.',
      },
      {
        title: '3. Searching for Land',
        body: 'Use Land Search or the GIS Map to filter by District, Taluk, Village, Survey Number, and Subdivision Number.',
      },
      {
        title: '4. Registering Land Records',
        body: 'Sign in as a Citizen and follow the guided registration form with the document checklist to submit your parcel details.',
      },
      {
        title: '5. Uploading Land Documents',
        body: 'Attach Patta, Chitta, Sale Deed, or FMB images. Our server-side OCR extracts text and checks image clarity.',
      },
      {
        title: '6. Intelligent Validation Results',
        body: 'DigiBhoomi highlights mismatches between typed fields and OCR text, plus potential duplicate survey indicators for officer review.',
      },
      {
        title: '7. Tracking Applications',
        body: 'Follow your application status in real time from Submitted to Under Review, Clarification Required, or Approved.',
      },
      {
        title: '8. QR Code Verification',
        body: 'Approved records receive a unique QR code that anyone can scan to verify record status without exposing private personal data.',
      },
      {
        title: '9. Meet BhoomiBot AI',
        body: 'Click BhoomiBot anytime for bilingual English and Tamil explanations of Patta, Chitta, Poramboke, or registration steps.',
      },
    ],
  },
  ta: {
    brandTagline: 'நில ஆவணங்களை டிஜிட்டல் நம்பிக்கையாக மாற்றுதல்',
    navHome: 'முகப்பு',
    navSearch: 'நிலத் தேடல்',
    navMap: 'GIS வரைபடம்',
    navQr: 'QR சரிபார்ப்பு',
    navHelp: 'உதவி',
    signIn: 'உள்நுழைக',
    openPortal: 'என் பகுதி',
    signOut: 'வெளியேறு',
    simpleMode: 'எளிய முறை',
    textSize: 'பெரிய எழுத்து',
    tutorialBtn: 'பயிற்சி',
    askBhoomiBot: 'பூமிபாட் AI',
    prototypeBanner:
      'முன்மாதிரி விளக்க முறை — அரசு தரவுத்தளங்கள் (தமிழ்நாடு e-Services / TNREGINET) நேரடியாக இணைக்கப்படவில்லை. மாதிரி தரவுகள் மட்டுமே காண்பிக்கப்படுகின்றன.',
    heroTitle: 'வெளிப்படையான டிஜிட்டல் நில அடையாளம், மதிப்பீடு மற்றும் சரிபார்ப்பு',
    heroSubtitle:
      'சர்வே எண் மூலம் தமிழ்நாடு மாதிரி நிலப் பதிவுகளைத் தேடுங்கள், GIS வரைபடத்தைப் பாருங்கள், அரசு வழிகாட்டி மதிப்பை அறியுங்கள், மற்றும் OCR / QR மூலம் சரிபார்க்கவும்.',
    heroPrimaryCta: 'நிலப் பதிவுகளைத் தேடு',
    heroSecondaryCta: 'குடிமகன் பதிவு தொடங்கு',
    quickSearchTitle: 'விரைவு சர்வே தேடல்',
    searchPlaceholder: 'கிராமம் அல்லது மாவட்டம்...',
    searchBtn: 'தேடுக',
    district: 'மாவட்டம்',
    taluk: 'வட்டம் (தாலுகா)',
    village: 'கிராமம்',
    surveyNumber: 'சர்வே எண்',
    subdivisionNumber: 'உட்பிரிவு எண்',
    classification: 'நில வகைப்பாடு',
    allDistricts: 'அனைத்து மாவட்டங்கள்',
    allClassifications: 'அனைத்து வகைகளும்',
    resetFilters: 'மீட்டமை',
    landArea: 'நிலப் பரப்பளவு',
    ownerName: 'பதிவு செய்யப்பட்ட உரிமையாளர்',
    fathersName: 'தந்தை / பாதுகாவலர் பெயர்',
    documentNumber: 'ஆவண எண்',
    registrationDate: 'பதிவு தேதி',
    guidelineValueTitle: '1. அரசு வழிகாட்டி மதிப்பு',
    estimatedMarketTitle: '2. மதிப்பிடப்பட்ட சந்தை மதிப்பு (தோராயம்)',
    valuationUnavailable: 'மதிப்பீட்டுத் தரவு கிடைக்கவில்லை',
    ownershipHistoryTitle: 'உரிமை மாற்ற வரலாறு',
    validationTitle: 'நுண்ணறிவு சரிபார்ப்பு மற்றும் எச்சரிக்கைகள்',
    verificationTimelineTitle: 'விண்ணப்பம் மற்றும் அதிகாரி சரிபார்ப்பு வரலாறு',
    gisDisclaimer:
      'வரைபட எல்லைகள் மற்றும் இடங்கள் மாதிரி காட்சிக்காக மட்டுமே. இது சட்டப்பூர்வ நில உரிமை அல்லது துல்லியமான FMB எல்லையாகக் கருதப்படக் கூடாது.',
    qrTitle: 'QR குறியீடு ஆவண சரிபார்ப்பு',
    qrSubtitle:
      'டிஜிபூமி ஆவணத்தின் நம்பகத்தன்மையையும் தற்போதைய நிலையையும் சரிபார்க்கவும். தனியுரிமைக்காக தனிப்பட்ட தகவல்கள் மறைக்கப்படும்.',
    verifyNow: 'சரிபார்க்கவும்',
    downloadQr: 'QR பதிவிறக்கு',
    printRecord: 'அச்சிடு / PDF சேமி',
    citizenPortal: 'குடிமகன் பணியிடம்',
    officerPortal: 'அதிகாரி சரிபார்ப்பு மேசை',
    adminPortal: 'நிர்வாகி கட்டுப்பாட்டகம்',
    registerLandTitle: 'படிப்படியான நில ஆவணப் பதிவு',
    uploadDocumentTitle: 'ஆவணம் பதிவேற்றி Gemini OCR பரிசோதனை செய்க',
    tutorialSteps: [
      {
        title: '1. டிஜிபூமிக்கு நல்வரவு',
        body: 'நில ஆவணங்களை டிஜிட்டல் மயமாக்கவும், சர்வே விவரங்களைச் சரிபார்க்கவும், மதிப்பீடுகளை அறியவும் டிஜிபூமி உதவுகிறது.',
      },
      {
        title: '2. பங்கு அடிப்படையிலான முகப்புகள்',
        body: 'குடிமக்கள் விண்ணப்பிக்கலாம்; அரசு அதிகாரிகள் OCR முடிவுகளை ஆய்வு செய்து அங்கீகரிக்கலாம்; நிர்வாகிகள் அமைப்பைக் கண்காணிக்கலாம்.',
      },
      {
        title: '3. நிலம் தேடுதல்',
        body: 'மாவட்டம், வட்டம், கிராமம், சர்வே மற்றும் உட்பிரிவு எண்கள் மூலம் நிலப் பதிவுகளையும் GIS வரைபடத்தையும் தேடுங்கள்.',
      },
      {
        title: '4. நிலப் பதிவு செய்தல்',
        body: 'குடிமகனாக உள்நுழைந்து, ஆவண சரிபார்ப்புப் பட்டியலுடன் கூடிய எளிய படிவத்தில் உங்கள் நில விவரங்களைச் சமர்ப்பிக்கவும்.',
      },
      {
        title: '5. ஆவணங்களைப் பதிவேற்றுதல்',
        body: 'பட்டா, சிட்டா, கிரயப் பத்திரம் அல்லது FMB படங்களைப் பதிவேற்றவும். OCR தானாக எழுத்துகளைப் பிரித்தெடுத்து தரத்தைச் சரிபார்க்கும்.',
      },
      {
        title: '6. நுண்ணறிவு சரிபார்ப்பு முடிவுகள்',
        body: 'படிவத் தகவலுக்கும் OCR வாசிப்பிற்கும் உள்ள வேறுபாடுகள் மற்றும் நகல் சர்வே அறிகுறிகள் அதிகாரி பார்வைக்குக் காண்பிக்கப்படும்.',
      },
      {
        title: '7. விண்ணப்ப நிலையைப் பின்தொடர்தல்',
        body: 'உங்கள் விண்ணப்பம் சமர்ப்பிக்கப்பட்டதிலிருந்து பரிசீலனை மற்றும் அங்கீகாரம் வரை எந்த நிலையில் உள்ளது என்பதைக் காணலாம்.',
      },
      {
        title: '8. QR குறியீடு சரிபார்ப்பு',
        body: 'அங்கீகரிக்கப்பட்ட ஆவணங்களுக்குத் தனித்துவமான QR குறியீடு வழங்கப்படும். தனிப்பட்ட விவரங்கள் இன்றி பொது சரிபார்ப்பு செய்யலாம்.',
      },
      {
        title: '9. பூமிபாட் AI உதவியாளர்',
        body: 'பட்டா, சிட்டா, புறம்போக்கு மற்றும் பதிவு படிகளைப் பற்றி தமிழ் அல்லது ஆங்கிலத்தில் கேட்க பூமிபாட்-ஐப் பயன்படுத்தவும்.',
      },
    ],
  },
};
