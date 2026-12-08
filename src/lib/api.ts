import type {
  LandDocument,
  LandRecordDetailResponse,
  Language,
  NotificationItem,
  OcrExtractionResult,
  PublicQrVerificationResult,
  PublicUser,
  UserRole,
  ValidationReport,
} from '../types/digibhoomi.ts';

// Kept strictly in memory (never localStorage/sessionStorage) per security best practices
let authToken: string | null = null;

export function setAuthToken(token: string | null): void {
  authToken = token;
}

export function getAuthToken(): string | null {
  return authToken;
}

async function apiFetch<T>(url: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (!headers.has('Content-Type') && init.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (authToken) {
    headers.set('Authorization', `Bearer ${authToken}`);
  }
  const res = await fetch(url, { ...init, headers });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error ?? `Request failed (${res.status})`);
  }
  return data;
}

export const api = {
  getAdminStatus: () => apiFetch<{ needsClaim: boolean; usingEnvPasscode: boolean }>('/api/auth/admin-status'),
  claimAdmin: (fullName: string, password: string) =>
    apiFetch<{ token: string; user: PublicUser }>('/api/auth/claim-admin', {
      method: 'POST',
      body: JSON.stringify({ fullName, password }),
    }),
  adminLogin: (password: string) =>
    apiFetch<{ token: string; user: PublicUser }>('/api/auth/admin-login', {
      method: 'POST',
      body: JSON.stringify({ password }),
    }),
  registerCitizen: (payload: {
    fullName: string;
    email: string;
    phone: string;
    district: string;
    password: string;
  }) =>
    apiFetch<{ token: string; user: PublicUser }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  login: (email: string, password: string) =>
    apiFetch<{ token: string; user: PublicUser }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  logout: () => apiFetch<{ ok: boolean }>('/api/auth/logout', { method: 'POST' }),

  searchParcels: (params: Record<string, string>) => {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (v) qs.set(k, v);
    }
    return apiFetch<{
      records: LandRecordDetailResponse[];
      dataSources: Array<{
        id: string;
        name: string;
        authority: string;
        integrationMode: string;
        officialPortalUrl: string;
        lastSyncedAt: string;
        notes: string;
      }>;
    }>(`/api/parcels/search?${qs.toString()}`);
  },

  getParcelDetail: (id: string) => apiFetch<LandRecordDetailResponse>(`/api/parcels/${encodeURIComponent(id)}`),

  verifyQrCode: (recordCode: string) =>
    apiFetch<PublicQrVerificationResult>(`/api/verify/${encodeURIComponent(recordCode)}`),

  submitLandRecord: (payload: Record<string, unknown>) =>
    apiFetch<LandRecordDetailResponse>('/api/records', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  uploadDocument: (
    recordId: string,
    payload: {
      fileName: string;
      mimeType: string;
      fileSizeBytes: number;
      documentType: LandDocument['documentType'];
      base64Data?: string;
      documentText?: string;
    }
  ) =>
    apiFetch<{
      document: LandDocument;
      validationReport: ValidationReport | null;
      ocrError: string | null;
    }>(`/api/records/${encodeURIComponent(recordId)}/documents`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  extractOcrOnly: (payload: {
    fileName: string;
    mimeType: string;
    base64Data?: string;
    documentText?: string;
  }) =>
    apiFetch<{ ocrResult: OcrExtractionResult }>('/api/ocr/extract', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getOfficerQueue: () => apiFetch<{ items: LandRecordDetailResponse[] }>('/api/officer/queue'),

  submitOfficerDecision: (recordId: string, action: string, remarks: string) =>
    apiFetch<LandRecordDetailResponse>(`/api/officer/records/${encodeURIComponent(recordId)}/decision`, {
      method: 'POST',
      body: JSON.stringify({ action, remarks }),
    }),

  getAdminOverview: () =>
    apiFetch<{
      stats: {
        totalRecords: number;
        totalUsers: number;
        totalDocuments: number;
        approvedQrCount: number;
      };
      byStatus: Record<string, number>;
      byClassification: Record<string, number>;
      byDistrict: Record<string, number>;
      users: PublicUser[];
      auditLogs: Array<{
        id: string;
        actorEmail: string;
        actorRole: string;
        action: string;
        targetType: string;
        targetId: string;
        details: string;
        timestamp: string;
      }>;
      dataSources: Array<{
        id: string;
        name: string;
        authority: string;
        integrationMode: string;
        officialPortalUrl: string;
        lastSyncedAt: string;
        notes: string;
      }>;
    }>('/api/admin/overview'),

  updateUserRole: (userId: string, role: UserRole) =>
    apiFetch<{ user: PublicUser }>(`/api/admin/users/${encodeURIComponent(userId)}/role`, {
      method: 'POST',
      body: JSON.stringify({ role }),
    }),

  updateUserStatus: (userId: string, active: boolean) =>
    apiFetch<{ user: PublicUser }>(`/api/admin/users/${encodeURIComponent(userId)}/status`, {
      method: 'POST',
      body: JSON.stringify({ active }),
    }),

  getNotifications: () => apiFetch<{ notifications: NotificationItem[] }>('/api/notifications'),
  markNotificationRead: (id: string) =>
    apiFetch<{ ok: boolean }>(`/api/notifications/${encodeURIComponent(id)}/read`, { method: 'POST' }),

  chatBhoomiBot: (payload: {
    message: string;
    language: Language;
    history: Array<{ role: 'user' | 'assistant'; text: string }>;
  }) =>
    apiFetch<{ reply: string }>('/api/chat', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};
