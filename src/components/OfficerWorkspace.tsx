import { AlertTriangle, CheckCircle2, FileCheck2, Search, XCircle } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { TRANSLATIONS } from '../i18n/translations.ts';
import { api } from '../lib/api.ts';
import type { LandRecordDetailResponse, Language, PublicUser } from '../types/digibhoomi.ts';

interface OfficerWorkspaceProps {
  user: PublicUser;
  language: Language;
  onInspectRecord: (detail: LandRecordDetailResponse) => void;
}

export function OfficerWorkspace({ user, language, onInspectRecord }: OfficerWorkspaceProps) {
  const t = TRANSLATIONS[language];
  const [queue, setQueue] = useState<LandRecordDetailResponse[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState<string>('ALL');
  const [remarks, setRemarks] = useState('');
  const [actionMsg, setActionMsg] = useState('');
  const [actionError, setActionError] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const loadQueue = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getOfficerQueue();
      setQueue(res.items);
      if (res.items.length > 0 && !selectedId) {
        setSelectedId(res.items[0].record.id);
      }
    } finally {
      setLoading(false);
    }
  }, [selectedId]);

  useEffect(() => {
    void loadQueue();
  }, [loadQueue]);

  const filtered = queue.filter((item) =>
    filterStatus === 'ALL' ? true : item.record.verificationStatus === filterStatus
  );
  const selected = queue.find((item) => item.record.id === selectedId) ?? filtered[0] ?? null;

  const handleDecision = async (action: 'UNDER_REVIEW' | 'CLARIFICATION_REQUIRED' | 'APPROVED' | 'REJECTED') => {
    if (!selected) return;
    setActionError('');
    setActionMsg('');
    if (!remarks.trim()) {
      setActionError('Please enter official verification remarks before recording a decision.');
      return;
    }
    setSubmitting(true);
    try {
      await api.submitOfficerDecision(selected.record.id, action, remarks.trim());
      setRemarks('');
      setActionMsg(`Decision "${action.replaceAll('_', ' ')}" saved for ${selected.record.recordCode}.`);
      await loadQueue();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Decision submission failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-lg p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs text-slate-500">
            {t.officerPortal} · {user.district}
          </div>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">{user.fullName}</h1>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg text-xs">
          {['ALL', 'SUBMITTED', 'UNDER_REVIEW', 'CLARIFICATION_REQUIRED', 'APPROVED', 'REJECTED'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setFilterStatus(st)}
              className={`px-2.5 py-1.5 font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                filterStatus === st ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              {st === 'ALL' ? 'All' : st.replaceAll('_', ' ')}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Queue List */}
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 flex items-center justify-between">
            <span>Applications Queue ({filtered.length})</span>
            <Search className="w-3.5 h-3.5 text-slate-400" />
          </div>
          <div className="divide-y divide-slate-100 max-h-[560px] overflow-y-auto">
            {loading ? (
              <div className="p-4 text-xs text-slate-500">Loading applications...</div>
            ) : (
              filtered.map((item) => {
                const isSelected = selected?.record.id === item.record.id;
                return (
                  <button
                    key={item.record.id}
                    type="button"
                    onClick={() => {
                      setSelectedId(item.record.id);
                      setActionMsg('');
                      setActionError('');
                    }}
                    className={`w-full text-left p-4 transition-colors ${
                      isSelected ? 'bg-emerald-50/70' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs font-mono text-slate-500">
                      <span>{item.record.recordCode}</span>
                      <span>{item.record.verificationStatus.replaceAll('_', ' ')}</span>
                    </div>
                    <div className="mt-1 text-sm font-semibold text-slate-900">
                      {item.record.village} · Survey {item.record.surveyNumber}/{item.record.subdivisionNumber}
                    </div>
                    <div className="mt-0.5 text-xs text-slate-600">{item.record.ownerName}</div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Selected Application Inspector */}
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-lg p-6 space-y-6">
          {!selected ? (
            <div className="text-sm text-slate-500">Select a record from the queue to inspect documents and validation indicators.</div>
          ) : (
            <>
              <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-200">
                <div>
                  <div className="text-xs font-mono text-slate-500">{selected.record.recordCode}</div>
                  <h2 className="mt-1 text-xl font-bold text-slate-900">
                    {selected.record.ownerName} — Survey {selected.record.surveyNumber}/{selected.record.subdivisionNumber}
                  </h2>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {selected.record.village}, {selected.record.taluk}, {selected.record.district} · Area:{' '}
                    <span className="font-mono">{selected.record.landAreaSqFt} sq.ft</span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onInspectRecord(selected)}
                  className="px-3 py-1.5 text-xs font-medium text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-md hover:bg-emerald-100"
                >
                  Open Full Valuation Page
                </button>
              </div>

              {/* Automated Validation Findings */}
              <div className="space-y-2">
                <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-700" />
                  OCR & Duplicate Risk Indicators
                </h3>
                {selected.record.validationReport && selected.record.validationReport.indicators.length > 0 ? (
                  <div className="space-y-2">
                    {selected.record.validationReport.indicators.map((ind) => (
                      <div key={ind.id} className="p-3 bg-amber-50/70 border border-amber-200 rounded-md text-xs text-amber-950">
                        <div className="font-semibold">
                          [{ind.severity}] {ind.category.replaceAll('_', ' ')} — {ind.field}
                        </div>
                        <div className="mt-0.5">{ind.messageEn}</div>
                        <div className="mt-1 font-mono text-slate-700">
                          Entered: {ind.enteredValue} | Compared: {ind.comparedValue}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-500">No automated mismatch or duplicate indicators flagged.</p>
                )}
              </div>

              {/* Uploaded Documents & OCR Result */}
              <div className="space-y-2">
                <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                  <FileCheck2 className="w-4 h-4 text-emerald-800" />
                  Uploaded Documents ({selected.documents.length})
                </h3>
                {selected.documents.length === 0 ? (
                  <p className="text-xs text-slate-500">No documents uploaded for this record yet.</p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {selected.documents.map((doc) => (
                      <div key={doc.id} className="p-3 border border-slate-200 rounded-md bg-slate-50 space-y-2 text-xs">
                        <div className="font-semibold text-slate-900">
                          {doc.documentType} · {doc.fileName}
                        </div>
                        {doc.previewDataUrl && (
                          <img
                            src={doc.previewDataUrl}
                            alt={doc.fileName}
                            referrerPolicy="no-referrer"
                            className="w-full h-36 object-cover rounded border border-slate-200"
                          />
                        )}
                        {doc.ocrResult && (
                          <div className="font-mono text-[11px] text-slate-700 space-y-0.5 bg-white p-2 rounded border border-slate-200">
                            <div>Quality: {doc.ocrResult.documentQuality}</div>
                            <div>OCR Owner: {doc.ocrResult.ownerName || '-'}</div>
                            <div>OCR Survey: {doc.ocrResult.surveyNumber || '-'}/{doc.ocrResult.subdivisionNumber || '-'}</div>
                            <div>OCR Doc No: {doc.ocrResult.documentNumber || '-'}</div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Officer Decision Form */}
              <div className="pt-4 border-t border-slate-200 space-y-3">
                <label className="block text-xs font-semibold text-slate-900">
                  Officer Verification Remarks (Required)
                </label>
                {actionMsg && (
                  <div className="p-3 text-xs text-emerald-950 bg-emerald-50 border border-emerald-200 rounded-md">
                    {actionMsg}
                  </div>
                )}
                {actionError && (
                  <div className="p-3 text-xs text-red-900 bg-red-50 border border-red-200 rounded-md">
                    {actionError}
                  </div>
                )}
                <textarea
                  rows={2}
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="Enter findings after cross-checking Patta, A-Register, FMB, and OCR indicators..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-700"
                />
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => void handleDecision('APPROVED')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-900 rounded-md hover:bg-emerald-800 disabled:opacity-60"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    Approve & Issue QR
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => void handleDecision('CLARIFICATION_REQUIRED')}
                    className="px-3.5 py-2 text-xs font-semibold text-amber-950 bg-amber-100 border border-amber-300 rounded-md hover:bg-amber-200 disabled:opacity-60"
                  >
                    Request Clarification
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => void handleDecision('UNDER_REVIEW')}
                    className="px-3.5 py-2 text-xs font-medium text-slate-800 bg-slate-100 border border-slate-300 rounded-md hover:bg-slate-200 disabled:opacity-60"
                  >
                    Mark Under Review
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => void handleDecision('REJECTED')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-red-900 bg-red-50 border border-red-200 rounded-md hover:bg-red-100 disabled:opacity-60"
                  >
                    <XCircle className="w-4 h-4" />
                    Reject
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
