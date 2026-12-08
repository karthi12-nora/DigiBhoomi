import { BarChart3, Database, ShieldCheck, Users } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { TRANSLATIONS } from '../i18n/translations.ts';
import { api } from '../lib/api.ts';
import type { Language, PublicUser, UserRole } from '../types/digibhoomi.ts';

interface AdminWorkspaceProps {
  user: PublicUser;
  language: Language;
}

export function AdminWorkspace({ user, language }: AdminWorkspaceProps) {
  const t = TRANSLATIONS[language];
  const [data, setData] = useState<Awaited<ReturnType<typeof api.getAdminOverview>> | null>(null);
  const [tab, setTab] = useState<'ANALYTICS' | 'USERS' | 'AUDIT' | 'SCHEMA'>('ANALYTICS');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getAdminOverview();
      setData(res);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading || !data) {
    return (
      <div className="bg-white border border-slate-200 rounded-lg p-8 text-sm text-slate-500">
        Loading Administrator Console...
      </div>
    );
  }

  const maxStatusCount = Math.max(1, ...Object.values(data.byStatus));
  const maxClassCount = Math.max(1, ...Object.values(data.byClassification));

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-lg p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs text-slate-500">
            {t.adminPortal} · {user.email}
          </div>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">System Governance & Analytics</h1>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg text-xs">
          {[
            { id: 'ANALYTICS', label: 'Analytics & Sources' },
            { id: 'USERS', label: 'Users & Roles' },
            { id: 'AUDIT', label: 'Audit Logs' },
            { id: 'SCHEMA', label: 'MySQL & Spring Architecture' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id as typeof tab)}
              className={`px-3 py-1.5 font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                tab === item.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Land Records', val: data.stats.totalRecords },
          { label: 'Registered Users', val: data.stats.totalUsers },
          { label: 'Uploaded Documents', val: data.stats.totalDocuments },
          { label: 'Active QR Records', val: data.stats.approvedQrCount },
        ].map((kpi) => (
          <div key={kpi.label} className="bg-white border border-slate-200 rounded-lg p-5">
            <div className="text-xs text-slate-500">{kpi.label}</div>
            <div className="mt-2 text-2xl font-bold font-mono text-slate-900">{kpi.val}</div>
          </div>
        ))}
      </div>

      {tab === 'ANALYTICS' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-slate-200 rounded-lg p-6">
            <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2 mb-4">
              <BarChart3 className="w-4 h-4 text-emerald-800" />
              Records by Verification Status
            </h2>
            <div className="space-y-3">
              {Object.entries(data.byStatus).map(([status, count]) => (
                <div key={status} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-700 font-medium">{status.replaceAll('_', ' ')}</span>
                    <span className="font-mono text-slate-900 font-semibold">{count}</span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-100 rounded overflow-hidden">
                    <div
                      className="h-full bg-emerald-800 rounded"
                      style={{ width: `${(count / maxStatusCount) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-6">
            <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2 mb-4">
              <Database className="w-4 h-4 text-emerald-800" />
              Records by Land Classification
            </h2>
            <div className="space-y-3">
              {Object.entries(data.byClassification).map(([cls, count]) => (
                <div key={cls} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-700 font-medium">{cls.replaceAll('_', ' ')}</span>
                    <span className="font-mono text-slate-900 font-semibold">{count}</span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-100 rounded overflow-hidden">
                    <div
                      className="h-full bg-emerald-700 rounded"
                      style={{ width: `${(count / maxClassCount) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-2 bg-white border border-slate-200 rounded-lg p-6">
            <h2 className="text-sm font-semibold text-slate-900 mb-3">Configured Land Data Sources</h2>
            <div className="divide-y divide-slate-100 text-xs">
              {data.dataSources.map((src) => (
                <div key={src.id} className="py-3 flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="font-semibold text-slate-900">{src.name}</div>
                    <div className="text-slate-600 mt-0.5">{src.notes}</div>
                  </div>
                  <span className="font-mono text-slate-500 shrink-0">{src.integrationMode}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'USERS' && (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center gap-2 text-sm font-semibold text-slate-900">
            <Users className="w-4 h-4 text-emerald-800" />
            User & Role Management
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="px-4 py-3 font-semibold">Name</th>
                  <th className="px-4 py-3 font-semibold">Email</th>
                  <th className="px-4 py-3 font-semibold">District</th>
                  <th className="px-4 py-3 font-semibold">Role</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium text-slate-900">{u.fullName}</td>
                    <td className="px-4 py-3 font-mono text-slate-600">{u.email}</td>
                    <td className="px-4 py-3 text-slate-700">{u.district}</td>
                    <td className="px-4 py-3">
                      <select
                        value={u.role}
                        onChange={(e) => {
                          void api.updateUserRole(u.id, e.target.value as UserRole).then(load);
                        }}
                        className="px-2 py-1 border border-slate-300 rounded bg-white text-xs"
                      >
                        <option value="CITIZEN">CITIZEN</option>
                        <option value="OFFICER">OFFICER</option>
                        <option value="ADMIN">ADMIN</option>
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        disabled={u.id === user.id}
                        onClick={() => {
                          void api.updateUserStatus(u.id, !u.active).then(load);
                        }}
                        className={`px-2.5 py-1 rounded text-xs font-medium border ${
                          u.active
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                            : 'bg-red-50 border-red-200 text-red-900'
                        } disabled:opacity-50`}
                      >
                        {u.active ? 'Active' : 'Disabled'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'AUDIT' && (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center gap-2 text-sm font-semibold text-slate-900">
            <ShieldCheck className="w-4 h-4 text-emerald-800" />
            Immutable Audit History
          </div>
          <div className="divide-y divide-slate-100 text-xs">
            {data.auditLogs.map((log) => (
              <div key={log.id} className="px-6 py-3 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="font-mono font-semibold text-slate-900">{log.action}</span>
                  <span className="text-slate-500"> · {log.actorEmail} ({log.actorRole})</span>
                  <div className="text-slate-600 mt-0.5">{log.details}</div>
                </div>
                <span className="font-mono text-slate-500">{log.timestamp.slice(0, 19).replace('T', ' ')}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'SCHEMA' && (
        <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-4 text-xs text-slate-700">
          <h2 className="text-base font-bold text-slate-900">Relational Schema (12 Core Tables)</h2>
          <p>
            DigiBhoomi models the 12 core relational entities specified in the system blueprint, ready to port 1:1 to MySQL 8 / Spring Data JPA:
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 font-mono">
            {[
              'users (PK id, email UNIQUE, role, password_hash)',
              'land_records (PK id, record_code UNIQUE, survey_no, subdivision_no, status)',
              'land_documents (PK id, FK land_record_id, mime_type, ocr_json)',
              'verification_requests (PK id, FK land_record_id, FK citizen_id, FK officer_id)',
              'verification_history (PK id, FK land_record_id, FK officer_id, action)',
              'ownership_history (PK id, FK land_record_id, owner_name, source_status)',
              'land_classifications (PK code, label_en, label_ta)',
              'land_valuations (PK id, FK land_record_id, guideline_rate, market_rate)',
              'land_data_sources (PK id, integration_mode, portal_url)',
              'notifications (PK id, FK user_id, read_flag)',
              'audit_logs (PK id, actor_user_id, action, target_id)',
              'chatbot_conversations (PK id, user_id, language, message_count)',
            ].map((tbl) => (
              <div key={tbl} className="p-3 bg-slate-50 border border-slate-200 rounded">
                {tbl}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
