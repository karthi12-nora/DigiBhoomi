import {
  AlertTriangle,
  BarChart3,
  Bot,
  Compass,
  FileSearch,
  HelpCircle,
  LogOut,
  Map as MapIcon,
  QrCode,
  Search,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { AdminWorkspace } from './components/AdminWorkspace.tsx';
import { AuthModal } from './components/AuthModal.tsx';
import { BhoomiBotDrawer } from './components/BhoomiBotDrawer.tsx';
import { CitizenWorkspace } from './components/CitizenWorkspace.tsx';
import { DigiBhoomiLogo } from './components/DigiBhoomiLogo.tsx';
import { GisParcelMap } from './components/GisParcelMap.tsx';
import { HelpCentreView } from './components/HelpCentreView.tsx';
import { LandDetailView } from './components/LandDetailView.tsx';
import { OfficerWorkspace } from './components/OfficerWorkspace.tsx';
import { QrVerificationView } from './components/QrVerificationView.tsx';
import { ReportsView } from './components/ReportsView.tsx';
import { TutorialModal } from './components/TutorialModal.tsx';
import { TRANSLATIONS } from './i18n/translations.ts';
import { api, setAuthToken } from './lib/api.ts';
import type {
  LandRecordDetailResponse,
  Language,
  PublicUser,
} from './types/digibhoomi.ts';

type ViewName = 'HOME' | 'SEARCH' | 'MAP' | 'DETAIL' | 'QR' | 'PORTAL' | 'REPORTS' | 'HELP';

export default function App() {
  const [language, setLanguage] = useState<Language>('en');
  const [view, setView] = useState<ViewName>('HOME');
  const [simpleMode, setSimpleMode] = useState(false);
  const [largeText, setLargeText] = useState(false);
  const [user, setUser] = useState<PublicUser | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [botOpen, setBotOpen] = useState(false);
  const [tutorialOpen, setTutorialOpen] = useState(false);

  // Land search & detail state
  const [records, setRecords] = useState<LandRecordDetailResponse[]>([]);
  const [loadingRecords, setLoadingRecords] = useState(false);
  const [selectedDetail, setSelectedDetail] = useState<LandRecordDetailResponse | null>(null);
  const [selectedMapParcelId, setSelectedMapParcelId] = useState<string | null>(null);
  const [qrCodeLookup, setQrCodeLookup] = useState<string>('DBH-TN-2026-0101');

  // Search filters
  const [filterDistrict, setFilterDistrict] = useState('');
  const [filterTaluk, setFilterTaluk] = useState('');
  const [filterVillage, setFilterVillage] = useState('');
  const [filterSurvey, setFilterSurvey] = useState('');
  const [filterSubdivision, setFilterSubdivision] = useState('');
  const [filterClassification, setFilterClassification] = useState('');
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);

  const t = TRANSLATIONS[language];

  const loadParcels = useCallback(async () => {
    setLoadingRecords(true);
    try {
      const res = await api.searchParcels({
        district: filterDistrict,
        taluk: filterTaluk,
        village: filterVillage,
        surveyNumber: filterSurvey,
        subdivisionNumber: filterSubdivision,
        classification: filterClassification,
      });
      setRecords(res.records);
    } finally {
      setLoadingRecords(false);
    }
  }, [filterDistrict, filterTaluk, filterVillage, filterSurvey, filterSubdivision, filterClassification]);

  useEffect(() => {
    void loadParcels();
  }, [loadParcels]);

  // Handle direct QR verification query param (?verify=DBH-TN-...)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const verifyParam = params.get('verify');
    if (verifyParam) {
      setQrCodeLookup(verifyParam);
      setView('QR');
    }
  }, []);

  const handleOpenDetail = async (item: LandRecordDetailResponse) => {
    try {
      const fresh = await api.getParcelDetail(item.record.id);
      setSelectedDetail(fresh);
    } catch {
      setSelectedDetail(item);
    }
    setView('DETAIL');
  };

  const handleSignOut = async () => {
    try {
      await api.logout();
    } catch {
      // Ignore logout network hiccup
    }
    setAuthToken(null);
    setUser(null);
    if (view === 'PORTAL') setView('HOME');
    void loadParcels();
  };

  const resetFilters = () => {
    setFilterDistrict('');
    setFilterTaluk('');
    setFilterVillage('');
    setFilterSurvey('');
    setFilterSubdivision('');
    setFilterClassification('');
  };

  return (
    <div className={`min-h-screen flex flex-col bg-slate-50 text-slate-900 ${largeText ? 'text-scale-large' : ''}`}>
      {/* Strict 3-Zone Top Navigation Bar */}
      <header className="sticky top-0 z-40 bg-white border-b border-slate-200 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => setView('HOME')}
            className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 rounded"
          >
            <DigiBhoomiLogo />
          </button>

          {/* Zone 2: 5 concise single-line nav links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            {(
              [
                { id: 'HOME', label: t.navHome },
                { id: 'SEARCH', label: t.navSearch },
                { id: 'MAP', label: t.navMap },
                { id: 'QR', label: t.navQr },
                { id: 'HELP', label: t.navHelp },
              ] as const
            ).map((nav) => (
              <button
                key={nav.id}
                type="button"
                onClick={() => setView(nav.id)}
                className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                  view === nav.id
                    ? 'border-emerald-800 text-emerald-950 font-semibold'
                    : 'border-transparent hover:text-slate-900'
                }`}
              >
                {nav.label}
              </button>
            ))}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="shrink-0">
            {user ? (
              <button
                type="button"
                onClick={() => setView('PORTAL')}
                className="px-4 py-2 text-xs font-semibold text-white bg-emerald-900 rounded-md hover:bg-emerald-800 transition-colors whitespace-nowrap shrink-0"
              >
                {t.openPortal} ({user.role})
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="px-4 py-2 text-xs font-semibold text-white bg-emerald-900 rounded-md hover:bg-emerald-800 transition-colors whitespace-nowrap shrink-0"
              >
                {t.signIn}
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Workspace Accessibility & Language Toolbar (below top bar) */}
      <div className="bg-emerald-950 text-emerald-50 border-b border-emerald-900 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            {/* Mobile nav pills */}
            <div className="flex md:hidden items-center gap-1 mr-2">
              {(['HOME', 'SEARCH', 'MAP', 'QR', 'HELP'] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setView(v)}
                  className={`px-2 py-1 rounded text-[11px] font-medium ${
                    view === v ? 'bg-emerald-700 text-white' : 'text-emerald-200'
                  }`}
                >
                  {v === 'HOME'
                    ? t.navHome
                    : v === 'SEARCH'
                      ? t.navSearch
                      : v === 'MAP'
                        ? t.navMap
                        : v === 'QR'
                          ? t.navQr
                          : t.navHelp}
                </button>
              ))}
            </div>

            <div className="inline-flex items-center p-0.5 bg-emerald-900 rounded border border-emerald-800">
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={`px-2 py-1 rounded text-xs font-medium transition-colors ${
                  language === 'en' ? 'bg-white text-emerald-950' : 'text-emerald-100 hover:text-white'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => setLanguage('ta')}
                className={`px-2 py-1 rounded text-xs font-medium transition-colors ${
                  language === 'ta' ? 'bg-white text-emerald-950' : 'text-emerald-100 hover:text-white'
                }`}
              >
                தமிழ்
              </button>
            </div>

            <button
              type="button"
              onClick={() => setLargeText((v) => !v)}
              className={`px-2.5 py-1 rounded border transition-colors ${
                largeText
                  ? 'bg-white text-emerald-950 border-white font-semibold'
                  : 'border-emerald-800 text-emerald-100 hover:bg-emerald-900'
              }`}
            >
              {t.textSize}
            </button>

            <button
              type="button"
              onClick={() => setSimpleMode((v) => !v)}
              className={`px-2.5 py-1 rounded border transition-colors ${
                simpleMode
                  ? 'bg-white text-emerald-950 border-white font-semibold'
                  : 'border-emerald-800 text-emerald-100 hover:bg-emerald-900'
              }`}
            >
              {t.simpleMode}
            </button>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setView('REPORTS')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded border whitespace-nowrap shrink-0 transition-colors ${
                view === 'REPORTS'
                  ? 'bg-white text-emerald-950 border-white font-semibold'
                  : 'border-emerald-800 text-emerald-100 hover:bg-emerald-900'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              {language === 'ta' ? 'அறிக்கைகள்' : 'Reports'}
            </button>
            <button
              type="button"
              onClick={() => setTutorialOpen(true)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-emerald-800 text-emerald-100 hover:bg-emerald-900 whitespace-nowrap shrink-0"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              {t.tutorialBtn}
            </button>
            <button
              type="button"
              onClick={() => setBotOpen((o) => !o)}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded bg-emerald-700 hover:bg-emerald-600 text-white font-medium whitespace-nowrap shrink-0"
            >
              <Bot className="w-3.5 h-3.5" />
              {t.askBhoomiBot}
            </button>
            {user && (
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-emerald-800 text-emerald-100 hover:bg-emerald-900 whitespace-nowrap shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
                {t.signOut}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Honest Prototype Banner */}
      <div className="bg-amber-50 border-b border-amber-200 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 flex items-center gap-2 text-xs text-amber-950">
          <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
          <span>{t.prototypeBanner}</span>
        </div>
      </div>

      {/* MAIN VIEWPORT */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8">
        {/* 1. LANDING VIEW */}
        {view === 'HOME' && (
          <div className="space-y-10">
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
              <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-8 flex flex-col justify-between">
                <div>
                  <div className="text-xs font-medium text-emerald-900">
                    DigiBhoomi · {t.brandTagline}
                  </div>
                  <h1 className="mt-3 text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 text-balance leading-tight">
                    {t.heroTitle}
                  </h1>
                  <p className="mt-4 text-base text-slate-600 leading-relaxed max-w-2xl">
                    {t.heroSubtitle}
                  </p>
                </div>

                <div className="mt-8 space-y-5">
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setView('SEARCH')}
                      className="px-5 py-2.5 text-sm font-semibold text-white bg-emerald-900 rounded-md hover:bg-emerald-800 transition-colors whitespace-nowrap shrink-0"
                    >
                      {t.heroPrimaryCta}
                    </button>
                    <button
                      type="button"
                      onClick={() => (user ? setView('PORTAL') : setAuthModalOpen(true))}
                      className="px-5 py-2.5 text-sm font-semibold text-emerald-950 bg-emerald-50 border border-emerald-200 rounded-md hover:bg-emerald-100 transition-colors whitespace-nowrap shrink-0"
                    >
                      {t.heroSecondaryCta}
                    </button>
                  </div>

                  {/* Quick Survey Lookup */}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      setView('SEARCH');
                    }}
                    className="pt-5 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-4 gap-2.5"
                  >
                    <select
                      value={filterDistrict}
                      onChange={(e) => setFilterDistrict(e.target.value)}
                      className="px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-md"
                    >
                      <option value="">{t.allDistricts}</option>
                      {['Chengalpattu', 'Coimbatore', 'Madurai', 'Thanjavur', 'Tiruchirappalli'].map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={filterVillage}
                      onChange={(e) => setFilterVillage(e.target.value)}
                      placeholder={t.village}
                      className="px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-md"
                    />
                    <input
                      type="text"
                      value={filterSurvey}
                      onChange={(e) => setFilterSurvey(e.target.value)}
                      placeholder={t.surveyNumber}
                      className="px-3 py-2 text-xs font-mono bg-slate-50 border border-slate-300 rounded-md"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-md hover:bg-slate-800 whitespace-nowrap"
                    >
                      {t.searchBtn}
                    </button>
                  </form>
                </div>
              </div>

              <div className="lg:col-span-5 bg-slate-200 border border-slate-200 rounded-lg overflow-hidden relative min-h-[280px]">
                <img
                  src="/src/assets/images/hero_tamilnadu_farmland_1796750070673.jpg"
                  alt="Aerial view of surveyed agricultural parcels in Tamil Nadu"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-transparent flex items-end p-6">
                  <div className="text-white">
                    <div className="text-xs text-emerald-200 font-medium">
                      {language === 'ta' ? 'தமிழ்நாடு மாதிரி நிலத் தரவுகள்' : 'Tamil Nadu Demonstration Cadastre'}
                    </div>
                    <div className="mt-1 text-sm font-semibold">
                      {language === 'ta'
                        ? 'சர்வே எண் தேடல் · வழிகாட்டி மதிப்பு · QR சான்றிதழ்'
                        : 'Survey Lookup · Guideline & Market Estimates · Officer Review · QR Seal'}
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Capability Strip */}
            {!simpleMode && (
              <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
                {[
                  {
                    icon: FileSearch,
                    title: language === 'ta' ? '01. ஸ்மார்ட் நில அடையாளம்' : '01. Smart Land Identification',
                    body:
                      language === 'ta'
                        ? 'தனியார் பட்டா, அரசு நிலம் மற்றும் குறிப்பிட்ட புறம்போக்கு வகைகளைத் தெளிவாகக் காண்பிக்கும்.'
                        : 'Distinguishes Private/Patta, Government, and exact Poramboke sub-categories with source status.',
                    action: () => setView('SEARCH'),
                  },
                  {
                    icon: MapIcon,
                    title: language === 'ta' ? '02. GIS நில வரைபடம்' : '02. Interactive GIS Map',
                    body:
                      language === 'ta'
                        ? 'சர்வே தொகுப்புகளை வரைபடத்தில் பார்த்து நில வகைப்பாடு மற்றும் மதிப்பை அறியலாம்.'
                        : 'Inspect parcel locations on street or satellite layers with clear legal boundary disclaimers.',
                    action: () => setView('MAP'),
                  },
                  {
                    icon: UserCheck,
                    title: language === 'ta' ? '03. OCR & அதிகாரி சரிபார்ப்பு' : '03. OCR & Officer Workflow',
                    body:
                      language === 'ta'
                        ? 'ஆவணப் பிழைகள் மற்றும் நகல் சர்வே அறிகுறிகளை அதிகாரி ஆய்வுக்குக் காண்பிக்கும்.'
                        : 'Gemini OCR extracts deed fields and highlights mismatches or duplicate survey indicators.',
                    action: () => (user ? setView('PORTAL') : setAuthModalOpen(true)),
                  },
                  {
                    icon: QrCode,
                    title: language === 'ta' ? '04. QR பொது சரிபார்ப்பு' : '04. Privacy-Safe QR Verify',
                    body:
                      language === 'ta'
                        ? 'அங்கீகரிக்கப்பட்ட ஆவணங்களைத் தனிப்பட்ட விவரங்களின்றி QR மூலம் சரிபார்க்கலாம்.'
                        : 'Publicly verify approved record codes without exposing private citizen personal details.',
                    action: () => setView('QR'),
                  },
                ].map((card) => (
                  <button
                    key={card.title}
                    type="button"
                    onClick={card.action}
                    className="text-left bg-white border border-slate-200 rounded-lg p-5 hover:border-emerald-700 transition-colors flex flex-col justify-between"
                  >
                    <div>
                      <card.icon className="w-5 h-5 text-emerald-800 mb-3" />
                      <h2 className="text-sm font-bold text-slate-900">{card.title}</h2>
                      <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">{card.body}</p>
                    </div>
                    <span className="mt-4 text-xs font-semibold text-emerald-800">
                      {language === 'ta' ? 'திறக்கவும் →' : 'Open module →'}
                    </span>
                  </button>
                ))}
              </section>
            )}
          </div>
        )}

        {/* 2. LAND SEARCH VIEW */}
        {view === 'SEARCH' && (
          <div className="space-y-6">
            <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="text-2xl font-bold text-slate-900">{t.navSearch}</h1>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {language === 'ta'
                      ? 'மாவட்டம், வட்டம், கிராமம், சர்வே மற்றும் உட்பிரிவு எண் மூலம் தேடவும்.'
                      : 'Search by State, District, Taluk, Village, Survey Number, and Subdivision Number.'}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAdvancedFilters((s) => !s)}
                    className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 rounded-md hover:bg-slate-200"
                  >
                    {showAdvancedFilters ? 'Hide Advanced' : 'Advanced Filters'}
                  </button>
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="px-3 py-1.5 text-xs font-medium text-slate-600 border border-slate-300 rounded-md hover:bg-slate-50"
                  >
                    {t.resetFilters}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                <select
                  value={filterDistrict}
                  onChange={(e) => setFilterDistrict(e.target.value)}
                  className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-md"
                >
                  <option value="">{t.allDistricts}</option>
                  {['Chengalpattu', 'Chennai', 'Coimbatore', 'Madurai', 'Thanjavur', 'Tiruchirappalli'].map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={filterTaluk}
                  onChange={(e) => setFilterTaluk(e.target.value)}
                  placeholder={t.taluk}
                  className="px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
                <input
                  type="text"
                  value={filterVillage}
                  onChange={(e) => setFilterVillage(e.target.value)}
                  placeholder={t.village}
                  className="px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
                <input
                  type="text"
                  value={filterSurvey}
                  onChange={(e) => setFilterSurvey(e.target.value)}
                  placeholder={t.surveyNumber}
                  className="px-3 py-2 text-sm font-mono border border-slate-300 rounded-md"
                />
                <input
                  type="text"
                  value={filterSubdivision}
                  onChange={(e) => setFilterSubdivision(e.target.value)}
                  placeholder={t.subdivisionNumber}
                  className="px-3 py-2 text-sm font-mono border border-slate-300 rounded-md"
                />
              </div>

              {showAdvancedFilters && (
                <div className="pt-2 grid grid-cols-1 sm:grid-cols-3 gap-3 border-t border-slate-100">
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">State</label>
                    <input
                      type="text"
                      readOnly
                      value="Tamil Nadu"
                      className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-md text-slate-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">{t.classification}</label>
                    <select
                      value={filterClassification}
                      onChange={(e) => setFilterClassification(e.target.value)}
                      className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md"
                    >
                      <option value="">{t.allClassifications}</option>
                      <option value="PRIVATE_PATTA">Private / Patta Land</option>
                      <option value="GOVERNMENT_LAND">Government Land</option>
                      <option value="PORAMBOKE_LAND">Poramboke Land</option>
                      <option value="VERIFICATION_REQUIRED">Verification Required</option>
                    </select>
                  </div>
                </div>
              )}
            </div>

            {/* Results Table */}
            <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between text-xs text-slate-600">
                <span className="font-semibold text-slate-900">
                  {loadingRecords ? 'Searching...' : `${records.length} Parcel Record(s) Found`}
                </span>
                <span>Click any parcel row to inspect valuation, ownership & source status</span>
              </div>

              {records.length === 0 && !loadingRecords ? (
                <div className="p-8 text-center text-sm text-slate-500">
                  No land records match your current search filters.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                      <tr>
                        <th className="px-4 py-3 font-semibold">Record ID</th>
                        <th className="px-4 py-3 font-semibold">Location</th>
                        <th className="px-4 py-3 font-semibold">Survey / Sub</th>
                        <th className="px-4 py-3 font-semibold">Recorded Classification</th>
                        <th className="px-4 py-3 font-semibold text-right">Area (sq.ft)</th>
                        <th className="px-4 py-3 font-semibold">Status</th>
                        <th className="px-4 py-3 font-semibold text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {records.map((item) => {
                        const r = item.record;
                        return (
                          <tr
                            key={r.id}
                            onClick={() => void handleOpenDetail(item)}
                            className="hover:bg-slate-50 cursor-pointer transition-colors"
                          >
                            <td className="px-4 py-3 font-mono font-semibold text-slate-900">{r.recordCode}</td>
                            <td className="px-4 py-3">
                              <div className="font-medium text-slate-900">{r.village}</div>
                              <div className="text-slate-500">
                                {r.taluk}, {r.district}
                              </div>
                            </td>
                            <td className="px-4 py-3 font-mono text-slate-900">
                              {r.surveyNumber}/{r.subdivisionNumber}
                            </td>
                            <td className="px-4 py-3 text-slate-700">
                              {language === 'ta' ? r.recordedClassificationLabelTa : r.recordedClassificationLabel}
                            </td>
                            <td className="px-4 py-3 font-mono text-right text-slate-900">
                              {r.landAreaSqFt.toLocaleString('en-IN')}
                            </td>
                            <td className="px-4 py-3 text-slate-700">
                              <div className="font-medium">{r.verificationStatus.replaceAll('_', ' ')}</div>
                              <div className="text-[11px] text-slate-500">{r.sourceStatus.replaceAll('_', ' ')}</div>
                            </td>
                            <td className="px-4 py-3 text-right">
                              <span className="font-semibold text-emerald-800 hover:underline">Inspect →</span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* 3. GIS MAP VIEW */}
        {view === 'MAP' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
                  <Compass className="w-5 h-5 text-emerald-800" />
                  {t.navMap}
                </h1>
                <p className="text-xs text-slate-600 mt-0.5">
                  Select a parcel boundary on the map or choose from the list to view recorded classification and valuation.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Search className="w-4 h-4 text-slate-400" />
                <select
                  value={filterDistrict}
                  onChange={(e) => {
                    setFilterDistrict(e.target.value);
                    setSelectedMapParcelId(null);
                  }}
                  className="px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                >
                  <option value="">{t.allDistricts}</option>
                  {['Chengalpattu', 'Coimbatore', 'Madurai', 'Thanjavur', 'Tiruchirappalli'].map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2">
                <GisParcelMap
                  records={records}
                  selectedId={selectedMapParcelId}
                  onSelectParcel={(id) => setSelectedMapParcelId(id)}
                  language={language}
                  heightClass="h-[520px]"
                />
              </div>

              <div className="bg-white border border-slate-200 rounded-lg overflow-hidden flex flex-col">
                <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700">
                  Mapped Parcels ({records.length})
                </div>
                <div className="divide-y divide-slate-100 overflow-y-auto max-h-[500px] flex-1">
                  {records.map((item) => {
                    const r = item.record;
                    const active = r.id === selectedMapParcelId;
                    return (
                      <div
                        key={r.id}
                        className={`p-4 space-y-2 transition-colors ${active ? 'bg-emerald-50/70' : 'hover:bg-slate-50'}`}
                      >
                        <div className="flex items-center justify-between text-xs font-mono text-slate-500">
                          <span>{r.recordCode}</span>
                          <span>Survey {r.surveyNumber}/{r.subdivisionNumber}</span>
                        </div>
                        <div className="text-sm font-semibold text-slate-900">
                          {r.village}, {r.district}
                        </div>
                        <div className="text-xs text-slate-600">{r.recordedClassificationLabel}</div>
                        <div className="flex items-center gap-3 pt-1">
                          <button
                            type="button"
                            onClick={() => setSelectedMapParcelId(r.id)}
                            className="text-xs font-medium text-slate-700 underline"
                          >
                            Focus on Map
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleOpenDetail(item)}
                            className="text-xs font-semibold text-emerald-800 underline"
                          >
                            Open Land Details →
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 4. LAND DETAIL & VALUATION VIEW */}
        {view === 'DETAIL' && selectedDetail && (
          <LandDetailView
            detail={selectedDetail}
            language={language}
            onBack={() => setView('SEARCH')}
            onOpenQrVerify={(code) => {
              setQrCodeLookup(code);
              setView('QR');
            }}
            onSignInPrompt={() => setAuthModalOpen(true)}
          />
        )}

        {/* 5. QR VERIFICATION VIEW */}
        {view === 'QR' && <QrVerificationView initialRecordCode={qrCodeLookup} language={language} />}

        {/* 6. ROLE-BASED PORTALS */}
        {view === 'PORTAL' && (
          <>
            {!user ? (
              <div className="bg-white border border-slate-200 rounded-lg p-10 text-center space-y-4">
                <ShieldCheck className="w-10 h-10 text-emerald-800 mx-auto" />
                <h2 className="text-lg font-bold text-slate-900">Sign in to access your DigiBhoomi Portal</h2>
                <p className="text-xs text-slate-600 max-w-md mx-auto">
                  Citizens can register parcels and run OCR checks; Officers review verification queues; Administrators manage roles and audit logs.
                </p>
                <button
                  type="button"
                  onClick={() => setAuthModalOpen(true)}
                  className="px-5 py-2 text-sm font-semibold text-white bg-emerald-900 rounded-md hover:bg-emerald-800"
                >
                  Open Sign In
                </button>
              </div>
            ) : user.role === 'CITIZEN' ? (
              <CitizenWorkspace
                user={user}
                language={language}
                simpleMode={simpleMode}
                onInspectRecord={(d) => void handleOpenDetail(d)}
                onOpenQr={(code) => {
                  setQrCodeLookup(code);
                  setView('QR');
                }}
              />
            ) : user.role === 'OFFICER' ? (
              <OfficerWorkspace
                user={user}
                language={language}
                onInspectRecord={(d) => void handleOpenDetail(d)}
              />
            ) : (
              <AdminWorkspace user={user} language={language} />
            )}
          </>
        )}

        {/* 7. REPORTS VIEW */}
        {view === 'REPORTS' && (
          <ReportsView
            records={records}
            language={language}
            onInspectRecord={(d) => void handleOpenDetail(d)}
          />
        )}

        {/* 8. HELP CENTRE */}
        {view === 'HELP' && (
          <HelpCentreView
            language={language}
            onReplayTutorial={() => setTutorialOpen(true)}
            onOpenBot={() => setBotOpen(true)}
          />
        )}
      </main>

      {/* Quiet Footer */}
      <footer className="bg-white border-t border-slate-200 mt-12 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <div>
            <span className="font-semibold text-slate-800">DigiBhoomi</span> — {t.brandTagline}
          </div>
          <div className="flex items-center gap-4">
            <button type="button" onClick={() => setView('REPORTS')} className="hover:text-slate-900">
              {language === 'ta' ? 'அறிக்கைகள்' : 'Reports'}
            </button>
            <button type="button" onClick={() => setView('HELP')} className="hover:text-slate-900">
              {t.navHelp}
            </button>
            <button type="button" onClick={() => setView('QR')} className="hover:text-slate-900">
              {t.navQr}
            </button>
            <button type="button" onClick={() => setTutorialOpen(true)} className="hover:text-slate-900">
              {t.tutorialBtn}
            </button>
          </div>
        </div>
      </footer>

      {/* Modals & Drawers */}
      <AuthModal
        open={authModalOpen}
        language={language}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={(authenticatedUser) => {
          setUser(authenticatedUser);
          setView('PORTAL');
          void loadParcels();
        }}
      />

      <TutorialModal open={tutorialOpen} language={language} onClose={() => setTutorialOpen(false)} />

      <BhoomiBotDrawer open={botOpen} language={language} onClose={() => setBotOpen(false)} />
    </div>
  );
}
