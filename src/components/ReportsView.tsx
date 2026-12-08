import { Download, FileSpreadsheet, Printer } from 'lucide-react';
import type { LandRecordDetailResponse, Language } from '../types/digibhoomi.ts';

interface ReportsViewProps {
  records: LandRecordDetailResponse[];
  language: Language;
  onInspectRecord: (detail: LandRecordDetailResponse) => void;
}

export function ReportsView({ records, language, onInspectRecord }: ReportsViewProps) {
  const statusCounts: Record<string, number> = {};
  const classificationCounts: Record<string, number> = {};
  const districtCounts: Record<string, number> = {};

  for (const item of records) {
    const r = item.record;
    statusCounts[r.verificationStatus] = (statusCounts[r.verificationStatus] ?? 0) + 1;
    classificationCounts[r.classificationCategory] = (classificationCounts[r.classificationCategory] ?? 0) + 1;
    districtCounts[r.district] = (districtCounts[r.district] ?? 0) + 1;
  }

  const maxStatus = Math.max(1, ...Object.values(statusCounts));
  const maxDistrict = Math.max(1, ...Object.values(districtCounts));

  const exportCsv = () => {
    const headers = [
      'RecordCode',
      'District',
      'Taluk',
      'Village',
      'SurveyNumber',
      'Subdivision',
      'AreaSqFt',
      'Classification',
      'VerificationStatus',
      'SourceStatus',
      'UpdatedDate',
    ];
    const rows = records.map((item) => {
      const r = item.record;
      return [
        r.recordCode,
        r.district,
        r.taluk,
        r.village,
        r.surveyNumber,
        r.subdivisionNumber,
        String(r.landAreaSqFt),
        r.recordedClassificationLabel,
        r.verificationStatus,
        r.sourceStatus,
        r.updatedAt.slice(0, 10),
      ]
        .map((cell) => `"${cell.replaceAll('"', '""')}"`)
        .join(',');
    });
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `digibhoomi-land-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-lg p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {language === 'ta' ? 'நிலப் பதிவு அறிக்கைகள் மற்றும் பகுப்பாய்வு' : 'Land Record Reports & Analytics'}
          </h1>
          <p className="mt-1 text-xs text-slate-600">
            {language === 'ta'
              ? 'நில வகைப்பாடு, மாவட்டம் மற்றும் சரிபார்ப்பு நிலை வாரியான தொகுப்பு அறிக்கைகள்.'
              : 'Summary analytics across verification statuses, districts, and recorded land classifications with CSV/PDF export.'}
          </p>
        </div>

        <div className="flex items-center gap-2.5 no-print">
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-emerald-950 bg-emerald-50 border border-emerald-200 rounded-md hover:bg-emerald-100"
          >
            <Download className="w-4 h-4" />
            {language === 'ta' ? 'CSV பதிவிறக்கு' : 'Download CSV'}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-emerald-900 rounded-md hover:bg-emerald-800"
          >
            <Printer className="w-4 h-4" />
            {language === 'ta' ? 'PDF அறிக்கை அச்சிடு' : 'Print / Save PDF Report'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-3">
          <h2 className="text-sm font-semibold text-slate-900">
            {language === 'ta' ? 'சரிபார்ப்பு நிலைப் பிரிவு' : 'Verification Status Breakdown'}
          </h2>
          {Object.entries(statusCounts).map(([status, count]) => (
            <div key={status} className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-700 font-medium">{status.replaceAll('_', ' ')}</span>
                <span className="font-mono font-semibold text-slate-900">{count}</span>
              </div>
              <div className="w-full h-2.5 bg-slate-100 rounded overflow-hidden">
                <div className="h-full bg-emerald-800 rounded" style={{ width: `${(count / maxStatus) * 100}%` }} />
              </div>
            </div>
          ))}
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-3">
          <h2 className="text-sm font-semibold text-slate-900">
            {language === 'ta' ? 'மாவட்ட வாரியான பதிவுகள்' : 'Records by District'}
          </h2>
          {Object.entries(districtCounts).map(([dist, count]) => (
            <div key={dist} className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-700 font-medium">{dist}</span>
                <span className="font-mono font-semibold text-slate-900">{count}</span>
              </div>
              <div className="w-full h-2.5 bg-slate-100 rounded overflow-hidden">
                <div className="h-full bg-emerald-700 rounded" style={{ width: `${(count / maxDistrict) * 100}%` }} />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center gap-2 text-sm font-semibold text-slate-900">
          <FileSpreadsheet className="w-4 h-4 text-emerald-800" />
          {language === 'ta' ? 'நிலப் பதிவுச் சுருக்க அட்டவணை' : 'Summary Ledger'} ({records.length})
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="px-4 py-3 font-semibold">Record ID</th>
                <th className="px-4 py-3 font-semibold">District / Village</th>
                <th className="px-4 py-3 font-semibold">Survey</th>
                <th className="px-4 py-3 font-semibold">Classification</th>
                <th className="px-4 py-3 font-semibold text-right">Area (sq.ft)</th>
                <th className="px-4 py-3 font-semibold">Verification</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {records.map((item) => {
                const r = item.record;
                return (
                  <tr
                    key={r.id}
                    onClick={() => onInspectRecord(item)}
                    className="hover:bg-slate-50 cursor-pointer"
                  >
                    <td className="px-4 py-3 font-mono font-semibold text-slate-900">{r.recordCode}</td>
                    <td className="px-4 py-3 text-slate-700">
                      {r.district} · {r.village}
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
                    <td className="px-4 py-3 font-medium text-slate-800">{r.verificationStatus.replaceAll('_', ' ')}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
