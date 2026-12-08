import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  FileUp,
  Plus,
  QrCode,
  Sparkles,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { TRANSLATIONS } from '../i18n/translations.ts';
import { api } from '../lib/api.ts';
import type {
  LandClassificationCategory,
  LandDocument,
  LandRecordDetailResponse,
  Language,
  NotificationItem,
  PublicUser,
} from '../types/digibhoomi.ts';

interface CitizenWorkspaceProps {
  user: PublicUser;
  language: Language;
  simpleMode: boolean;
  onInspectRecord: (detail: LandRecordDetailResponse) => void;
  onOpenQr: (recordCode: string) => void;
}

export function CitizenWorkspace({
  user,
  language,
  simpleMode,
  onInspectRecord,
  onOpenQr,
}: CitizenWorkspaceProps) {
  const t = TRANSLATIONS[language];
  const [myRecords, setMyRecords] = useState<LandRecordDetailResponse[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [activeTab, setActiveTab] = useState<'APPLICATIONS' | 'REGISTER' | 'UPLOAD'>('APPLICATIONS');
  const [loading, setLoading] = useState(true);

  // Step-by-step Registration state
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [ownerName, setOwnerName] = useState(user.fullName);
  const [fathersName, setFathersName] = useState('');
  const [district, setDistrict] = useState(user.district || 'Chengalpattu');
  const [taluk, setTaluk] = useState('Tambaram');
  const [village, setVillage] = useState('');
  const [surveyNumber, setSurveyNumber] = useState('');
  const [subdivisionNumber, setSubdivisionNumber] = useState('');
  const [landAreaSqFt, setLandAreaSqFt] = useState('2400');
  const [landType, setLandType] = useState<'Residential (Natham / Urban)' | 'Wet (Nanjai)' | 'Dry (Punjai)' | 'Commercial'>('Residential (Natham / Urban)');
  const [classificationCategory, setClassificationCategory] = useState<LandClassificationCategory>('PRIVATE_PATTA');
  const [documentNumber, setDocumentNumber] = useState('');
  const [registrationDate, setRegistrationDate] = useState('2023-05-15');
  const [submitting, setSubmitting] = useState(false);
  const [submitMessage, setSubmitMessage] = useState('');
  const [submitError, setSubmitError] = useState('');

  // Document Upload & OCR state
  const [selectedRecordId, setSelectedRecordId] = useState('');
  const [docType, setDocType] = useState<LandDocument['documentType']>('PATTA');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [docTextInput, setDocTextInput] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState('');
  const [uploadError, setUploadError] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [recRes, notifRes] = await Promise.all([
        api.searchParcels({ mine: 'true' }),
        api.getNotifications(),
      ]);
      setMyRecords(recRes.records);
      setNotifications(notifRes.notifications);
      if (recRes.records.length > 0 && !selectedRecordId) {
        setSelectedRecordId(recRes.records[0].record.id);
      }
    } finally {
      setLoading(false);
    }
  }, [selectedRecordId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setSubmitError('');
    setSubmitMessage('');
    try {
      const created = await api.submitLandRecord({
        ownerName,
        fathersName,
        district,
        taluk,
        village,
        surveyNumber,
        subdivisionNumber,
        landAreaSqFt: Number(landAreaSqFt),
        landType,
        classificationCategory,
        documentNumber,
        registrationDate,
      });
      setSubmitMessage(
        `Application ${created.record.recordCode} submitted. Proceed to Document Upload to run OCR checks.`
      );
      setSelectedRecordId(created.record.id);
      await loadData();
      setActiveTab('UPLOAD');
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Submission failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDocumentUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRecordId) {
      setUploadError('Please select a land record first.');
      return;
    }
    if (!selectedFile && !docTextInput.trim()) {
      setUploadError('Choose a document image/PDF or paste sample document text for OCR.');
      return;
    }

    setUploading(true);
    setUploadError('');
    setUploadStatus('');
    try {
      let base64Data: string | undefined;
      let mimeType = 'text/plain';
      let fileName = 'pasted-document-excerpt.txt';
      let fileSizeBytes = docTextInput.length;

      if (selectedFile) {
        fileName = selectedFile.name;
        mimeType = selectedFile.type || 'image/jpeg';
        fileSizeBytes = selectedFile.size;
        const buffer = await selectedFile.arrayBuffer();
        const bytes = new Uint8Array(buffer);
        let binary = '';
        for (let i = 0; i < bytes.byteLength; i++) {
          binary += String.fromCharCode(bytes[i]);
        }
        base64Data = btoa(binary);
      }

      const res = await api.uploadDocument(selectedRecordId, {
        fileName,
        mimeType,
        fileSizeBytes,
        documentType: docType,
        base64Data,
        documentText: docTextInput.trim() || undefined,
      });

      if (res.ocrError) {
        setUploadStatus(`Document saved, but OCR returned a notice: ${res.ocrError}`);
      } else {
        setUploadStatus(
          'Document uploaded, Gemini OCR extracted fields, and Intelligent Validation completed.'
        );
      }
      setSelectedFile(null);
      setDocTextInput('');
      await loadData();
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Document upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleLoadSampleDeedImage = async () => {
    setUploadError('');
    try {
      const resp = await fetch('/src/assets/images/sample_land_deed_1796750073981.jpg');
      const blob = await resp.blob();
      const file = new File([blob], 'sample_land_deed.jpg', { type: blob.type || 'image/jpeg' });
      setSelectedFile(file);
      setUploadStatus(
        language === 'ta'
          ? 'மாதிரி நிலப் பத்திரப் படம் ஏற்றப்பட்டது. OCR பரிசோதனையை இயக்க "Upload Document & Run OCR Check" அழுத்தவும்.'
          : 'Sample land deed image loaded. Click "Upload Document & Run OCR Check" to run Gemini image OCR.'
      );
    } catch {
      setUploadError('Could not load sample deed image.');
    }
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="space-y-6">
      {/* Citizen Header */}
      <div className="bg-white border border-slate-200 rounded-lg p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs text-slate-500">
            {t.citizenPortal} · {user.district}
          </div>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">{user.fullName}</h1>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
          <button
            type="button"
            onClick={() => setActiveTab('APPLICATIONS')}
            className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'APPLICATIONS' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            {language === 'ta' ? `என் பதிவுகள் (${myRecords.length})` : `My Records (${myRecords.length})`}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('REGISTER')}
            className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 ${
              activeTab === 'REGISTER' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            <Plus className="w-3.5 h-3.5" />
            {language === 'ta' ? 'புதிய பதிவு' : 'Register Land'}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('UPLOAD')}
            className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 ${
              activeTab === 'UPLOAD' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            <FileUp className="w-3.5 h-3.5" />
            {language === 'ta' ? 'ஆவணம் & OCR' : 'Document & OCR'}
          </button>
        </div>
      </div>

      {/* Notifications Strip */}
      {!simpleMode && notifications.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
              <Bell className="w-4 h-4 text-emerald-800" />
              {language === 'ta' ? 'அறிவிப்புகள்' : 'Notifications'} ({unreadCount} unread)
            </h2>
          </div>
          <div className="divide-y divide-slate-100">
            {notifications.slice(0, 3).map((n) => (
              <div key={n.id} className="py-2.5 flex items-start justify-between gap-4">
                <div>
                  <div className="text-xs font-semibold text-slate-900">
                    {language === 'ta' ? n.titleTa : n.titleEn}
                  </div>
                  <div className="text-xs text-slate-600 mt-0.5">
                    {language === 'ta' ? n.messageTa : n.messageEn}
                  </div>
                </div>
                {!n.read && (
                  <button
                    type="button"
                    onClick={() => {
                      void api.markNotificationRead(n.id).then(loadData);
                    }}
                    className="text-xs font-medium text-emerald-800 hover:underline shrink-0"
                  >
                    Mark read
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 1: APPLICATIONS & TIMELINE */}
      {activeTab === 'APPLICATIONS' && (
        <div className="space-y-4">
          {loading ? (
            <div className="bg-white border border-slate-200 rounded-lg p-8 text-sm text-slate-500">
              Loading your land records...
            </div>
          ) : myRecords.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-lg p-8 text-center">
              <p className="text-sm text-slate-600">No land applications submitted under this account yet.</p>
              <button
                type="button"
                onClick={() => setActiveTab('REGISTER')}
                className="mt-4 px-4 py-2 text-sm font-medium text-white bg-emerald-900 rounded-md hover:bg-emerald-800"
              >
                Submit First Land Record
              </button>
            </div>
          ) : (
            myRecords.map((item) => {
              const r = item.record;
              const stepsDone =
                r.verificationStatus === 'APPROVED'
                  ? 4
                  : r.verificationStatus === 'UNDER_REVIEW' || r.verificationStatus === 'CLARIFICATION_REQUIRED'
                    ? 3
                    : item.documents.length > 0
                      ? 2
                      : 1;

              return (
                <div key={r.id} className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <div className="text-xs font-mono text-slate-500">
                        {r.recordCode} · {r.district} / {r.taluk} / {r.village}
                      </div>
                      <h3 className="mt-1 text-lg font-bold text-slate-900">
                        Survey {r.surveyNumber}/{r.subdivisionNumber} · {r.landAreaSqFt.toLocaleString('en-IN')} sq.ft
                      </h3>
                      <div className="mt-1 text-xs text-slate-600">
                        Status: <span className="font-semibold text-slate-900">{r.verificationStatus.replaceAll('_', ' ')}</span>
                        {' · '}
                        Documents: <span className="font-mono">{item.documents.length}</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedRecordId(r.id);
                          setActiveTab('UPLOAD');
                        }}
                        className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors"
                      >
                        Upload Doc / OCR
                      </button>
                      {r.qrActive && (
                        <button
                          type="button"
                          onClick={() => onOpenQr(r.recordCode)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-md hover:bg-emerald-100"
                        >
                          <QrCode className="w-3.5 h-3.5" />
                          QR Seal
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onInspectRecord(item)}
                        className="px-3.5 py-1.5 text-xs font-medium text-white bg-emerald-900 rounded-md hover:bg-emerald-800 transition-colors"
                      >
                        View Full Details
                      </button>
                    </div>
                  </div>

                  {/* Application Progress Timeline */}
                  <div className="grid grid-cols-4 gap-2 pt-3 border-t border-slate-100 text-xs">
                    {['1. Submitted', '2. Docs & OCR', '3. Officer Review', '4. Approved / QR'].map((label, idx) => {
                      const active = idx + 1 <= stepsDone;
                      return (
                        <div
                          key={label}
                          className={`p-2 rounded border ${
                            active
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-950 font-medium'
                              : 'bg-slate-50 border-slate-200 text-slate-500'
                          }`}
                        >
                          {label}
                        </div>
                      );
                    })}
                  </div>

                  {/* Validation Report Indicators */}
                  {r.validationReport && r.validationReport.indicators.length > 0 && (
                    <div className="p-4 bg-slate-50 border border-slate-200 rounded-md space-y-2">
                      <div className="flex items-center justify-between text-xs font-semibold text-slate-900">
                        <span className="flex items-center gap-1.5">
                          <AlertTriangle className="w-4 h-4 text-amber-700" />
                          {t.validationTitle} ({r.validationReport.overallIndicator.replaceAll('_', ' ')})
                        </span>
                        <span className="font-mono text-slate-500">
                          Duplicates: {r.validationReport.duplicateCount} · Mismatches: {r.validationReport.mismatchCount}
                        </span>
                      </div>
                      {r.validationReport.indicators.map((ind) => (
                        <div key={ind.id} className="text-xs text-slate-700 flex items-start gap-2">
                          <span className="font-mono font-semibold text-amber-800 shrink-0">[{ind.severity}]</span>
                          <span>{language === 'ta' ? ind.messageTa : ind.messageEn}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* TAB 2: STEP-BY-STEP LAND REGISTRATION */}
      {activeTab === 'REGISTER' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form onSubmit={handleRegisterSubmit} className="lg:col-span-2 bg-white border border-slate-200 rounded-lg p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <h2 className="text-lg font-bold text-slate-900">{t.registerLandTitle}</h2>
              <span className="text-xs font-mono text-slate-500">Step {step} of 3</span>
            </div>

            {submitError && (
              <div className="p-3 text-xs text-red-900 bg-red-50 border border-red-200 rounded-md">{submitError}</div>
            )}

            {step === 1 && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">{t.ownerName}</label>
                    <input
                      type="text"
                      required
                      value={ownerName}
                      onChange={(e) => setOwnerName(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">{t.fathersName}</label>
                    <input
                      type="text"
                      value={fathersName}
                      onChange={(e) => setFathersName(e.target.value)}
                      placeholder="e.g. Sundaram Pillai"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">{t.district}</label>
                    <select
                      value={district}
                      onChange={(e) => setDistrict(e.target.value)}
                      className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md"
                    >
                      {['Chengalpattu', 'Chennai', 'Coimbatore', 'Madurai', 'Thanjavur', 'Tiruchirappalli', 'Salem', 'Tirunelveli'].map(
                        (d) => (
                          <option key={d} value={d}>
                            {d}
                          </option>
                        )
                      )}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">{t.taluk}</label>
                    <input
                      type="text"
                      required
                      value={taluk}
                      onChange={(e) => setTaluk(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">{t.village}</label>
                    <input
                      type="text"
                      required
                      value={village}
                      onChange={(e) => setVillage(e.target.value)}
                      placeholder="e.g. Selaiyur"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                    />
                  </div>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">{t.surveyNumber}</label>
                    <input
                      type="text"
                      required
                      value={surveyNumber}
                      onChange={(e) => setSurveyNumber(e.target.value)}
                      placeholder="e.g. 142"
                      className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">{t.subdivisionNumber}</label>
                    <input
                      type="text"
                      value={subdivisionNumber}
                      onChange={(e) => setSubdivisionNumber(e.target.value)}
                      placeholder="e.g. 2A"
                      className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Area (sq.ft)</label>
                    <input
                      type="number"
                      required
                      min="1"
                      value={landAreaSqFt}
                      onChange={(e) => setLandAreaSqFt(e.target.value)}
                      className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Land Type</label>
                    <select
                      value={landType}
                      onChange={(e) => setLandType(e.target.value as typeof landType)}
                      className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md"
                    >
                      <option value="Residential (Natham / Urban)">Residential (Natham / Urban)</option>
                      <option value="Wet (Nanjai)">Wet (Nanjai)</option>
                      <option value="Dry (Punjai)">Dry (Punjai)</option>
                      <option value="Commercial">Commercial</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Claimed Classification</label>
                    <select
                      value={classificationCategory}
                      onChange={(e) => setClassificationCategory(e.target.value as LandClassificationCategory)}
                      className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md"
                    >
                      <option value="PRIVATE_PATTA">Private / Patta Land</option>
                      <option value="VERIFICATION_REQUIRED">Verification Required</option>
                      <option value="OTHER_RECORDED">Other Recorded Classification</option>
                    </select>
                  </div>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">{t.documentNumber}</label>
                    <input
                      type="text"
                      value={documentNumber}
                      onChange={(e) => setDocumentNumber(e.target.value)}
                      placeholder="e.g. DOC-4419/2021"
                      className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">{t.registrationDate}</label>
                    <input
                      type="date"
                      value={registrationDate}
                      onChange={(e) => setRegistrationDate(e.target.value)}
                      className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md"
                    />
                  </div>
                </div>

                <div className="p-4 bg-slate-50 border border-slate-200 rounded-md text-xs text-slate-700 space-y-1">
                  <div className="font-semibold text-slate-900">Review Summary</div>
                  <div>Owner: {ownerName} ({fathersName || 'Guardian N/A'})</div>
                  <div>Location: {village}, {taluk}, {district} · Survey {surveyNumber}/{subdivisionNumber || '-'}</div>
                  <div>Area: {landAreaSqFt} sq.ft · {landType}</div>
                </div>
              </div>
            )}

            <div className="flex items-center justify-between pt-4 border-t border-slate-200">
              {step > 1 ? (
                <button
                  type="button"
                  onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
                >
                  Previous
                </button>
              ) : (
                <div />
              )}

              {step < 3 ? (
                <button
                  type="button"
                  onClick={() => setStep((s) => (s === 1 ? 2 : 3))}
                  className="px-4 py-2 text-sm font-medium text-white bg-emerald-900 rounded-md hover:bg-emerald-800"
                >
                  Next Step
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 text-sm font-semibold text-white bg-emerald-900 rounded-md hover:bg-emerald-800 disabled:opacity-60"
                >
                  {submitting ? 'Submitting...' : 'Submit Land Record'}
                </button>
              )}
            </div>
          </form>

          {/* Document Checklist */}
          <aside className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
            <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
              <ClipboardCheck className="w-4 h-4 text-emerald-800" />
              {language === 'ta' ? 'தேவையான ஆவணப் பட்டியல்' : 'Document Checklist'}
            </h3>
            <ul className="space-y-2.5 text-xs text-slate-700">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                <span>Patta / Chitta Extract (பட்டா / சிட்டா நகல்)</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                <span>Registered Sale / Settlement Deed (பத்திர நகல்)</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                <span>FMB Sketch (புல வரைபடம் — if subdivided)</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                <span>Encumbrance Certificate (வில்லங்கச் சான்று — EC)</span>
              </li>
            </ul>
            <p className="text-xs text-slate-500 pt-2 border-t border-slate-100">
              Maximum file size: 5 MB (PNG, JPG, WEBP, PDF, TXT).
            </p>
          </aside>
        </div>
      )}

      {/* TAB 3: DOCUMENT UPLOAD & GEMINI OCR */}
      {activeTab === 'UPLOAD' && (
        <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-5">
          <div>
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-emerald-800" />
              {t.uploadDocumentTitle}
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              Upload a scanned deed or paste document text to extract Owner Name, Survey No., Area, and Document Quality using server-side Gemini OCR, then automatically compare against your application.
            </p>
          </div>

          {submitMessage && (
            <div className="p-3 text-xs text-emerald-950 bg-emerald-50 border border-emerald-200 rounded-md">
              {submitMessage}
            </div>
          )}
          {uploadStatus && (
            <div className="p-3 text-xs text-emerald-950 bg-emerald-50 border border-emerald-200 rounded-md">
              {uploadStatus}
            </div>
          )}
          {uploadError && (
            <div className="p-3 text-xs text-red-900 bg-red-50 border border-red-200 rounded-md">
              {uploadError}
            </div>
          )}

          <form onSubmit={handleDocumentUpload} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Target Land Record</label>
                <select
                  value={selectedRecordId}
                  onChange={(e) => setSelectedRecordId(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md"
                >
                  {myRecords.map((item) => (
                    <option key={item.record.id} value={item.record.id}>
                      {item.record.recordCode} — {item.record.village} (Survey {item.record.surveyNumber}/{item.record.subdivisionNumber})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Document Type</label>
                <select
                  value={docType}
                  onChange={(e) => setDocType(e.target.value as LandDocument['documentType'])}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md"
                >
                  <option value="PATTA">Patta / Chitta</option>
                  <option value="SALE_DEED">Registered Sale Deed</option>
                  <option value="FMB_SKETCH">FMB Sketch</option>
                  <option value="ENCUMBRANCE_CERT">Encumbrance Certificate (EC)</option>
                  <option value="OTHER">Other Supporting Document</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-medium text-slate-700">
                    {language === 'ta'
                      ? 'படம் பதிவேற்றவும் (PNG / JPG / WEBP, அதிகபட்சம் 5 MB)'
                      : 'Upload Image (PNG / JPG / WEBP, max 5 MB)'}
                  </label>
                  <button
                    type="button"
                    onClick={() => void handleLoadSampleDeedImage()}
                    className="text-xs font-medium text-emerald-800 hover:underline"
                  >
                    {language === 'ta' ? 'மாதிரிப் படம் ஏற்று' : 'Use Sample Deed Image'}
                  </button>
                </div>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,application/pdf,text/plain"
                  onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
                  className="w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-3 file:rounded-md file:border file:border-slate-300 file:bg-slate-50 file:text-xs file:font-medium hover:file:bg-slate-100"
                />
                {selectedFile && (
                  <div className="mt-1.5 text-[11px] font-mono text-emerald-900">
                    Selected: {selectedFile.name} ({Math.round(selectedFile.size / 1024)} KB)
                  </div>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-medium text-slate-700">
                    Or Paste Document Excerpt Text (for quick OCR test)
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setDocTextInput(
                        'TAMIL NADU REVENUE DEPARTMENT - PATTA EXTRACT\nOwner: Aravindhan Sundaram S/O Sundaram Pillai\nDistrict: Chengalpattu, Taluk: Tambaram, Village: Selaiyur\nSurvey No: 142, Subdivision: 2A, Area: 2400 sq.ft\nDocument No: DOC-4419/2021, Reg Date: 2021-06-14'
                      )
                    }
                    className="text-xs font-medium text-emerald-800 hover:underline"
                  >
                    Insert Sample Text
                  </button>
                </div>
                <textarea
                  rows={3}
                  value={docTextInput}
                  onChange={(e) => setDocTextInput(e.target.value)}
                  placeholder="Paste deed or Patta text..."
                  className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-md"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={uploading || myRecords.length === 0}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-emerald-900 rounded-md hover:bg-emerald-800 disabled:opacity-60 inline-flex items-center gap-2"
            >
              <FileText className="w-4 h-4" />
              {uploading ? 'Running OCR & Validation...' : 'Upload Document & Run OCR Check'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
