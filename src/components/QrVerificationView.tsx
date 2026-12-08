import jsQR from 'jsqr';
import { AlertCircle, Camera, CheckCircle2, Download, QrCode, Search, Upload } from 'lucide-react';
import QRCode from 'qrcode';
import { useEffect, useRef, useState } from 'react';
import { TRANSLATIONS } from '../i18n/translations.ts';
import { api } from '../lib/api.ts';
import type { Language, PublicQrVerificationResult } from '../types/digibhoomi.ts';

interface QrVerificationViewProps {
  initialRecordCode?: string;
  language: Language;
}

function extractRecordCodeFromQrPayload(raw: string): string {
  const trimmed = raw.trim();
  try {
    const parsed = new URL(trimmed);
    const param = parsed.searchParams.get('verify');
    if (param) return param.trim();
  } catch {
    // Raw string is not a full URL; treat as direct record code
  }
  return trimmed;
}

export function QrVerificationView({ initialRecordCode = 'DBH-TN-2026-0101', language }: QrVerificationViewProps) {
  const t = TRANSLATIONS[language];
  const [recordCode, setRecordCode] = useState(initialRecordCode);
  const [result, setResult] = useState<PublicQrVerificationResult | null>(null);
  const [qrPngUrl, setQrPngUrl] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [scanFeedback, setScanFeedback] = useState('');
  const [cameraActive, setCameraActive] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);

  const runVerify = async (codeToVerify: string) => {
    const trimmed = codeToVerify.trim();
    if (!trimmed) return;
    setLoading(true);
    try {
      const res = await api.verifyQrCode(trimmed);
      setResult(res);
      const url = `${window.location.origin}/?verify=${encodeURIComponent(res.recordCode)}`;
      const png = await QRCode.toDataURL(url, { width: 220, margin: 2 });
      setQrPngUrl(png);
    } catch {
      setResult({
        valid: false,
        statusMessageEn: `Invalid or Unrecognized Record ID "${trimmed}".`,
        statusMessageTa: `"${trimmed}" என்பது தவறான அல்லது அங்கீகரிக்கப்படாத பதிவு எண்.`,
        recordCode: trimmed,
        surveyNumber: '-',
        subdivisionNumber: '-',
        locationSummary: '-',
        recordedClassification: '-',
        verificationStatus: 'DRAFT',
        sourceStatus: 'DATA_UNAVAILABLE',
        verifiedAt: null,
        lastUpdatedAt: '-',
        disclaimerEn:
          'QR verification confirms the authenticity and current status of a DigiBhoomi record within the application. It does not independently establish legal ownership.',
        disclaimerTa:
          'QR சரிபார்ப்பு இந்தச் செயலியில் உள்ள பதிவின் நிலையை மட்டுமே உறுதிப்படுத்துகிறது; சட்டப்பூர்வ உரிமையை நிலைநாட்டாது.',
      });
      setQrPngUrl('');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialRecordCode) {
      setRecordCode(initialRecordCode);
      void runVerify(initialRecordCode);
    }
  }, [initialRecordCode]);

  const stopCamera = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  const handleScanImageFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setScanFeedback('');
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const decoded = jsQR(imageData.data, imageData.width, imageData.height);
        if (decoded && decoded.data) {
          const code = extractRecordCodeFromQrPayload(decoded.data);
          setRecordCode(code);
          setScanFeedback(
            language === 'ta'
              ? `QR குறியீடு படிக்கப்பட்டது: ${code}`
              : `Scanned QR Payload: ${code}`
          );
          void runVerify(code);
        } else {
          setScanFeedback(
            language === 'ta'
              ? 'இந்தப் படத்தில் தெளிவான QR குறியீடு கண்டறியப்படவில்லை.'
              : 'No readable QR code was detected in the selected image.'
          );
        }
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
    };
    img.src = objectUrl;
  };

  const startCameraScan = async () => {
    setScanFeedback('');
    if (!navigator.mediaDevices?.getUserMedia) {
      setScanFeedback('Camera access is not supported in this browser. Upload a QR image instead.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      streamRef.current = stream;
      setCameraActive(true);
      setTimeout(() => {
        if (!videoRef.current) return;
        videoRef.current.srcObject = stream;
        void videoRef.current.play();

        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        const tick = () => {
          if (!videoRef.current || !ctx || !streamRef.current) return;
          if (videoRef.current.readyState === videoRef.current.HAVE_ENOUGH_DATA) {
            canvas.width = videoRef.current.videoWidth;
            canvas.height = videoRef.current.videoHeight;
            ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
            const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const decoded = jsQR(imageData.data, imageData.width, imageData.height);
            if (decoded && decoded.data) {
              const code = extractRecordCodeFromQrPayload(decoded.data);
              setRecordCode(code);
              setScanFeedback(`Camera scanned QR: ${code}`);
              stopCamera();
              void runVerify(code);
              return;
            }
          }
          rafRef.current = requestAnimationFrame(tick);
        };
        rafRef.current = requestAnimationFrame(tick);
      }, 100);
    } catch {
      setScanFeedback(
        language === 'ta'
          ? 'கேமரா அனுமதி கிடைக்கவில்லை. அதற்குப் பதிலாக QR படத்தைப் பதிவேற்றவும்.'
          : 'Camera permission unavailable. Use "Scan QR Image" to upload a downloaded QR code.'
      );
      stopCamera();
    }
  };

  const handleDownloadQr = () => {
    if (!qrPngUrl || !result) return;
    const link = document.createElement('a');
    link.href = qrPngUrl;
    link.download = `${result.recordCode}-qr.png`;
    link.click();
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-lg p-6">
        <h1 className="text-2xl font-bold text-slate-900">{t.qrTitle}</h1>
        <p className="mt-1.5 text-sm text-slate-600 max-w-3xl">{t.qrSubtitle}</p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void runVerify(recordCode);
          }}
          className="mt-5 flex flex-wrap items-center gap-3"
        >
          <div className="relative flex-1 min-w-[240px] max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={recordCode}
              onChange={(e) => setRecordCode(e.target.value)}
              placeholder="e.g. DBH-TN-2026-0101"
              className="w-full pl-9 pr-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-700"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="px-4 py-2 text-sm font-medium text-white bg-emerald-900 rounded-md hover:bg-emerald-800 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
          >
            {loading ? (language === 'ta' ? 'சரிபார்க்கிறது...' : 'Checking...') : t.verifyNow}
          </button>

          <label className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-emerald-950 bg-emerald-50 border border-emerald-200 rounded-md hover:bg-emerald-100 cursor-pointer whitespace-nowrap shrink-0">
            <Upload className="w-4 h-4" />
            {language === 'ta' ? 'QR படம் ஸ்கேன் செய்க' : 'Scan QR Image'}
            <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handleScanImageFile} className="hidden" />
          </label>

          {!cameraActive ? (
            <button
              type="button"
              onClick={() => void startCameraScan()}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-800 bg-slate-100 border border-slate-300 rounded-md hover:bg-slate-200 whitespace-nowrap shrink-0"
            >
              <Camera className="w-4 h-4" />
              {language === 'ta' ? 'கேமரா ஸ்கேன்' : 'Camera Scan'}
            </button>
          ) : (
            <button
              type="button"
              onClick={stopCamera}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-red-900 bg-red-50 border border-red-200 rounded-md hover:bg-red-100 whitespace-nowrap shrink-0"
            >
              {language === 'ta' ? 'கேமரா நிறுத்து' : 'Stop Camera'}
            </button>
          )}
        </form>

        {scanFeedback && (
          <div className="mt-3 p-2.5 text-xs bg-slate-50 border border-slate-200 rounded text-slate-800 font-mono">
            {scanFeedback}
          </div>
        )}

        {cameraActive && (
          <div className="mt-4 max-w-sm border border-slate-300 rounded-lg overflow-hidden bg-slate-950">
            <video ref={videoRef} muted playsInline className="w-full h-56 object-cover" />
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-slate-600">
          <span>{language === 'ta' ? 'மாதிரி சோதனைகள்:' : 'Quick Test IDs:'}</span>
          {['DBH-TN-2026-0101', 'DBH-TN-2026-0103', 'DBH-TN-2026-0102', 'INVALID-999'].map((sample) => (
            <button
              key={sample}
              type="button"
              onClick={() => {
                setRecordCode(sample);
                void runVerify(sample);
              }}
              className="px-2.5 py-1 font-mono bg-slate-100 hover:bg-slate-200 text-slate-800 rounded transition-colors"
            >
              {sample}
            </button>
          ))}
        </div>
      </div>

      {result && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white border border-slate-200 rounded-lg p-6">
            <div
              className={`p-4 rounded-md border flex items-start gap-3 ${
                result.valid
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                  : 'bg-red-50 border-red-200 text-red-950'
              }`}
            >
              {result.valid ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-5 h-5 text-red-700 shrink-0 mt-0.5" />
              )}
              <div>
                <div className="text-sm font-semibold">
                  {result.valid
                    ? language === 'ta'
                      ? 'செல்லுபடியாகும் பதிவு'
                      : 'Verified Active DigiBhoomi Record'
                    : language === 'ta'
                      ? 'சரிபார்ப்பு உறுதிப்படுத்தப்படவில்லை'
                      : 'Record Not Approved / Invalid'}
                </div>
                <p className="mt-1 text-xs leading-relaxed">
                  {language === 'ta' ? result.statusMessageTa : result.statusMessageEn}
                </p>
              </div>
            </div>

            <dl className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div className="pb-3 border-b border-slate-100">
                <dt className="text-xs text-slate-500">DigiBhoomi Record ID</dt>
                <dd className="mt-1 font-mono font-semibold text-slate-900">{result.recordCode}</dd>
              </div>
              <div className="pb-3 border-b border-slate-100">
                <dt className="text-xs text-slate-500">{t.surveyNumber}</dt>
                <dd className="mt-1 font-mono font-semibold text-slate-900">
                  {result.surveyNumber} / {result.subdivisionNumber}
                </dd>
              </div>
              <div className="pb-3 border-b border-slate-100">
                <dt className="text-xs text-slate-500">{language === 'ta' ? 'இடம்' : 'Location'}</dt>
                <dd className="mt-1 font-medium text-slate-900">{result.locationSummary}</dd>
              </div>
              <div className="pb-3 border-b border-slate-100">
                <dt className="text-xs text-slate-500">{t.classification}</dt>
                <dd className="mt-1 font-medium text-slate-900">{result.recordedClassification}</dd>
              </div>
              <div className="pb-3 border-b border-slate-100">
                <dt className="text-xs text-slate-500">{language === 'ta' ? 'சரிபார்ப்பு தேதி' : 'Date of Verification'}</dt>
                <dd className="mt-1 font-mono text-slate-900">
                  {result.verifiedAt ? result.verifiedAt.slice(0, 10) : 'Not Verified'}
                </dd>
              </div>
              <div className="pb-3 border-b border-slate-100">
                <dt className="text-xs text-slate-500">{language === 'ta' ? 'கடைசி புதுப்பிப்பு' : 'Last Updated Date'}</dt>
                <dd className="mt-1 font-mono text-slate-900">
                  {result.lastUpdatedAt !== '-' ? result.lastUpdatedAt.slice(0, 10) : '-'}
                </dd>
              </div>
            </dl>

            <p className="mt-5 text-xs text-slate-500 leading-relaxed">
              {language === 'ta' ? result.disclaimerTa : result.disclaimerEn}
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-6 flex flex-col items-center justify-center text-center">
            {qrPngUrl && result.valid ? (
              <>
                <img
                  src={qrPngUrl}
                  alt={`Verification QR for ${result.recordCode}`}
                  className="w-48 h-48 border border-slate-200 rounded-md p-2 bg-white"
                />
                <div className="mt-3 font-mono text-xs text-slate-700">{result.recordCode}</div>
                <button
                  type="button"
                  onClick={handleDownloadQr}
                  className="mt-4 inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-emerald-900 rounded-md hover:bg-emerald-800 transition-colors"
                >
                  <Download className="w-4 h-4" />
                  {t.downloadQr}
                </button>
              </>
            ) : (
              <div className="py-8 text-slate-400 flex flex-col items-center">
                <QrCode className="w-14 h-14 mb-3 opacity-40" />
                <p className="text-xs text-slate-500 max-w-[200px]">
                  {language === 'ta'
                    ? 'அங்கீகரிக்கப்பட்ட பதிவுகளுக்கு மட்டுமே QR பதிவிறக்கம் கிடைக்கும்.'
                    : 'QR downloads are issued only for approved DigiBhoomi records.'}
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
