import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  FileWarning,
  Landmark,
  Printer,
  QrCode,
  ShieldCheck,
} from 'lucide-react';
import QRCode from 'qrcode';
import { useEffect, useState } from 'react';
import { TRANSLATIONS } from '../i18n/translations.ts';
import type { LandRecordDetailResponse, Language, SourceStatus } from '../types/digibhoomi.ts';
import { GisParcelMap } from './GisParcelMap.tsx';

interface LandDetailViewProps {
  detail: LandRecordDetailResponse;
  language: Language;
  onBack: () => void;
  onOpenQrVerify: (recordCode: string) => void;
  onSignInPrompt: () => void;
}

function formatInr(value: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(value);
}

function getSourceStatusLabel(status: SourceStatus, language: Language): string {
  const labels: Record<SourceStatus, { en: string; ta: string }> = {
    OFFICIAL_SOURCE_VERIFIED: {
      en: 'Official Source Verified',
      ta: 'அதிகாரப்பூர்வ ஆதாரத்தால் சரிபார்க்கப்பட்டது',
    },
    OFFICIAL_DATA_RETRIEVED_PENDING: {
      en: 'Official Source Data Retrieved – Verification Pending',
      ta: 'அதிகாரப்பூர்வ தரவு பெறப்பட்டது – சரிபார்ப்பு நிலுவையில்',
    },
    DEMONSTRATION_DATA: {
      en: 'Demonstration Data (Prototype)',
      ta: 'மாதிரி தரவு (முன்மாதிரி)',
    },
    USER_SUBMITTED: {
      en: 'User Submitted Information',
      ta: 'பயனர் சமர்ப்பித்த தகவல்',
    },
    DATA_UNAVAILABLE: {
      en: 'Data Unavailable',
      ta: 'தரவு கிடைக்கவில்லை',
    },
    CONFLICTING_INFORMATION: {
      en: 'Conflicting Information',
      ta: 'முரண்பட்ட தகவல்',
    },
  };
  return labels[status][language];
}

export function LandDetailView({
  detail,
  language,
  onBack,
  onOpenQrVerify,
  onSignInPrompt,
}: LandDetailViewProps) {
  const t = TRANSLATIONS[language];
  const { record, valuation, ownershipHistory, dataSource, verificationHistory, privacyRedacted } = detail;
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  useEffect(() => {
    if (!record.qrActive) {
      setQrDataUrl('');
      return;
    }
    const verifyUrl = `${window.location.origin}/?verify=${encodeURIComponent(record.recordCode)}`;
    QRCode.toDataURL(verifyUrl, { width: 180, margin: 1 })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(''));
  }, [record.qrActive, record.recordCode]);

  const guidelineTotal =
    valuation && valuation.guidelineAvailable && valuation.guidelineValuePerUnit !== null
      ? valuation.guidelineUnit === 'SQ_FT'
        ? record.landAreaSqFt * valuation.guidelineValuePerUnit
        : (record.landAreaSqFt / 10.7639) * valuation.guidelineValuePerUnit
      : null;

  const marketTotal =
    valuation && valuation.estimatedMarketRatePerSqFt !== null
      ? record.landAreaSqFt * valuation.estimatedMarketRatePerSqFt
      : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 no-print">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-3 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          {language === 'ta' ? 'தேடல் முடிவுகளுக்குத் திரும்பு' : 'Back to Search Results'}
        </button>

        <div className="flex items-center gap-3">
          {record.qrActive && (
            <button
              type="button"
              onClick={() => onOpenQrVerify(record.recordCode)}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-md hover:bg-emerald-100 transition-colors whitespace-nowrap shrink-0"
            >
              <QrCode className="w-4 h-4" />
              {language === 'ta' ? 'QR சரிபார்ப்புப் பக்கம்' : 'Open QR Verification'}
            </button>
          )}
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-emerald-900 rounded-md hover:bg-emerald-800 transition-colors whitespace-nowrap shrink-0"
          >
            <Printer className="w-4 h-4" />
            {t.printRecord}
          </button>
        </div>
      </div>

      {/* Header Summary Card */}
      <section className="bg-white border border-slate-200 rounded-lg p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-slate-200">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 font-mono">
              <span>{record.recordCode}</span>
              <span aria-hidden="true">·</span>
              <span>{getSourceStatusLabel(record.sourceStatus, language)}</span>
              <span aria-hidden="true">·</span>
              <span>Updated {record.updatedAt.slice(0, 10)}</span>
            </div>
            <h1 className="mt-1.5 text-2xl font-bold text-slate-900">
              {record.village} — {t.surveyNumber} {record.surveyNumber}/{record.subdivisionNumber}
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              {record.taluk} {t.taluk}, {record.district} {t.district}, {record.state}
            </p>
          </div>

          <div className="text-right">
            <div className="text-xs text-slate-500">
              {language === 'ta' ? 'சரிபார்ப்பு நிலை' : 'Verification Status'}
            </div>
            <div className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900">
              {record.verificationStatus === 'APPROVED' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-700" />
              ) : (
                <FileWarning className="w-4 h-4 text-amber-700" />
              )}
              <span>{record.verificationStatus.replaceAll('_', ' ')}</span>
            </div>
          </div>
        </div>

        {/* Warnings */}
        {record.warnings.length > 0 && (
          <div className="mt-5 p-4 bg-amber-50 border border-amber-200 rounded-md space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-950">
              <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
              <span>{language === 'ta' ? 'முக்கிய குறிப்புகள் மற்றும் எச்சரிக்கைகள்' : 'Important Warnings & Source Notes'}</span>
            </div>
            {record.warnings.map((w, idx) => (
              <p key={idx} className="text-xs text-amber-900 leading-relaxed pl-6">
                {w}
              </p>
            ))}
          </div>
        )}

        {/* Core Metadata Grid */}
        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <div>
            <div className="text-xs text-slate-500">{t.classification}</div>
            <div className="mt-1 text-sm font-semibold text-slate-900">
              {language === 'ta' ? record.recordedClassificationLabelTa : record.recordedClassificationLabel}
            </div>
            <div className="mt-0.5 text-xs text-slate-500">{record.landType}</div>
          </div>

          <div>
            <div className="text-xs text-slate-500">{t.landArea}</div>
            <div className="mt-1 text-sm font-semibold font-mono text-slate-900">
              {record.landAreaSqFt.toLocaleString('en-IN')} sq.ft ({(record.landAreaSqFt / 435.6).toFixed(2)} cents)
            </div>
            <div className="mt-0.5 text-xs font-mono text-slate-500">
              {(record.landAreaSqFt / 10.7639).toFixed(1)} sq.m
            </div>
          </div>

          <div>
            <div className="text-xs text-slate-500">{t.ownerName}</div>
            <div className="mt-1 text-sm font-semibold text-slate-900">{record.ownerName}</div>
            {privacyRedacted ? (
              <button
                type="button"
                onClick={onSignInPrompt}
                className="mt-1 text-xs font-medium text-emerald-800 underline hover:text-emerald-950"
              >
                {language === 'ta' ? 'முழு விவரம் காண உள்நுழையவும்' : 'Sign in as owner or officer to inspect full details'}
              </button>
            ) : (
              <div className="mt-0.5 text-xs text-slate-500">
                {t.fathersName}: {record.fathersName} · {t.documentNumber}: <span className="font-mono">{record.documentNumber}</span>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Two Separate Valuation Modules */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 1. Government Guideline Value */}
        <div className="bg-white border border-slate-200 rounded-lg p-6">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
              <Landmark className="w-4 h-4 text-emerald-800" />
              {t.guidelineValueTitle}
            </h2>
            <span className="text-xs text-slate-500 font-mono">
              {valuation?.guidelineUpdatedDate ?? '-'}
            </span>
          </div>

          {valuation && valuation.guidelineAvailable && valuation.guidelineValuePerUnit !== null ? (
            <div className="mt-4 space-y-3">
              <div className="text-2xl font-bold font-mono text-emerald-950">
                {formatInr(valuation.guidelineValuePerUnit)}{' '}
                <span className="text-sm font-normal text-slate-600">
                  / {valuation.guidelineUnit === 'SQ_FT' ? 'sq.ft' : 'sq.m'}
                </span>
              </div>
              {guidelineTotal !== null && (
                <div className="text-sm text-slate-700">
                  {language === 'ta' ? 'மொத்த வழிகாட்டி மதிப்பு:' : 'Computed Guideline Total:'}{' '}
                  <span className="font-semibold font-mono text-slate-900">{formatInr(guidelineTotal)}</span>
                </div>
              )}
              <div className="text-xs text-slate-600 space-y-1 pt-2 border-t border-slate-100">
                <div>
                  <span className="font-medium text-slate-800">Classification:</span> {valuation.guidelineClassification}
                </div>
                <div>
                  <span className="font-medium text-slate-800">Source:</span> {valuation.guidelineSource}
                </div>
              </div>
            </div>
          ) : (
            <div className="mt-4 p-4 bg-slate-50 border border-slate-200 rounded-md text-sm text-slate-700">
              <div className="font-semibold text-slate-900">{t.valuationUnavailable}</div>
              <p className="mt-1 text-xs text-slate-600">
                {valuation?.valuationMethodNote ??
                  'Authorized guideline schedule data is unavailable for this parcel classification.'}
              </p>
            </div>
          )}
        </div>

        {/* 2. Estimated Market Value */}
        <div className="bg-white border border-slate-200 rounded-lg p-6">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <h2 className="text-base font-semibold text-slate-900">{t.estimatedMarketTitle}</h2>
            <span className="text-xs text-slate-500 font-mono">
              {valuation?.marketDataUpdatedDate ?? '-'}
            </span>
          </div>

          {valuation && valuation.estimatedMarketRatePerSqFt !== null && marketTotal !== null ? (
            <div className="mt-4 space-y-3">
              <div className="text-2xl font-bold font-mono text-slate-900">{formatInr(marketTotal)}</div>
              <div className="text-xs font-mono text-slate-600 bg-slate-50 p-3 border border-slate-200 rounded">
                Formula: {record.landAreaSqFt.toLocaleString('en-IN')} sq.ft &times;{' '}
                {formatInr(valuation.estimatedMarketRatePerSqFt)}/sq.ft = {formatInr(marketTotal)}
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">{valuation.valuationMethodNote}</p>
            </div>
          ) : (
            <div className="mt-4 p-4 bg-slate-50 border border-slate-200 rounded-md text-sm text-slate-700">
              <div className="font-semibold text-slate-900">{t.valuationUnavailable}</div>
              <p className="mt-1 text-xs text-slate-600">
                {valuation?.valuationMethodNote ??
                  'Reliable market valuation inputs are unavailable; DigiBhoomi will not fabricate a price.'}
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Map + QR / Source Split */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <GisParcelMap
            records={[detail]}
            selectedId={record.id}
            onSelectParcel={() => {}}
            language={language}
            heightClass="h-[340px]"
          />
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-6 flex flex-col justify-between space-y-5">
          <div>
            <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-800" />
              {language === 'ta' ? 'தரவு ஆதாரம் & QR சான்று' : 'Data Source & QR Seal'}
            </h3>
            {dataSource && (
              <div className="mt-3 text-xs text-slate-600 space-y-1.5">
                <div className="font-medium text-slate-900">{dataSource.name}</div>
                <div>{dataSource.notes}</div>
                <a
                  href={dataSource.officialPortalUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-emerald-800 font-medium underline hover:text-emerald-950 pt-1"
                >
                  {language === 'ta' ? 'தமிழ்நாடு அரசு இணையதளம்' : 'Visit Official TN Portal'}
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-slate-200">
            {record.qrActive && qrDataUrl ? (
              <div className="flex items-center gap-4">
                <img
                  src={qrDataUrl}
                  alt={`QR Code for ${record.recordCode}`}
                  className="w-24 h-24 border border-slate-200 rounded p-1 bg-white"
                />
                <div className="text-xs text-slate-600 space-y-1">
                  <div className="font-semibold text-slate-900">QR Verification Active</div>
                  <div className="font-mono">{record.recordCode}</div>
                  <button
                    type="button"
                    onClick={() => onOpenQrVerify(record.recordCode)}
                    className="text-emerald-800 font-medium underline"
                  >
                    {t.verifyNow}
                  </button>
                </div>
              </div>
            ) : (
              <div className="text-xs text-slate-500">
                {language === 'ta'
                  ? 'அதிகாரி அங்கீகாரத்திற்குப் பிறகு QR குறியீடு செயல்படுத்தப்படும்.'
                  : 'QR code is generated once an authorized Government Officer approves this record.'}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Validation Indicators + Ownership History */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-lg p-6">
          <h3 className="text-base font-semibold text-slate-900">{t.ownershipHistoryTitle}</h3>
          {privacyRedacted ? (
            <p className="mt-3 text-xs text-slate-600">
              {language === 'ta'
                ? 'தனியார் உரிமை மாற்ற வரலாறு அங்கீகரிக்கப்பட்ட பயனர்களுக்கு மட்டுமே தெரியும்.'
                : 'Historical private ownership transfers are restricted to the parcel owner and authorized officers.'}
            </p>
          ) : ownershipHistory.length === 0 ? (
            <p className="mt-3 text-xs text-slate-500">
              {language === 'ta' ? 'முந்தைய உரிமை மாற்றப் பதிவுகள் இல்லை.' : 'No prior historical ownership entries recorded.'}
            </p>
          ) : (
            <div className="mt-4 divide-y divide-slate-100">
              {ownershipHistory.map((item) => (
                <div key={item.id} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-900">{item.ownerName}</span>
                    <span className="text-xs font-mono text-slate-500">{item.eventDate}</span>
                  </div>
                  <div className="text-xs text-slate-600 mt-0.5">
                    {item.transactionType} · <span className="font-mono">{item.documentNumber}</span>
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">Source: {item.sourceName}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-6">
          <h3 className="text-base font-semibold text-slate-900">{t.verificationTimelineTitle}</h3>
          {verificationHistory.length === 0 ? (
            <p className="mt-3 text-xs text-slate-500">
              {language === 'ta' ? 'அதிகாரி சரிபார்ப்புப் பதிவுகள் இன்னும் இல்லை.' : 'Awaiting first officer verification action.'}
            </p>
          ) : (
            <div className="mt-4 divide-y divide-slate-100">
              {verificationHistory.map((v) => (
                <div key={v.id} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-900">{v.action.replaceAll('_', ' ')}</span>
                    <span className="text-xs font-mono text-slate-500">{v.timestamp.slice(0, 10)}</span>
                  </div>
                  <div className="text-xs text-slate-700 mt-0.5">{v.remarks}</div>
                  <div className="text-xs text-slate-500 mt-0.5">Officer: {v.officerName}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
