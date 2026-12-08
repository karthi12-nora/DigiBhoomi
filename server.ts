import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import { createServer as createViteServer } from 'vite';
import { chatWithBhoomiBot, extractDocumentWithGemini } from './src/server/gemini.ts';
import {
  appendAuditLog,
  getDb,
  hashPassword,
  saveDb,
  toPublicUser,
  verifyPassword,
} from './src/server/store.ts';
import { runIntelligentValidation } from './src/server/validation.ts';
import type {
  LandDocument,
  LandRecord,
  LandRecordDetailResponse,
  PublicQrVerificationResult,
  PublicUser,
  UserRole,
} from './src/types/digibhoomi.ts';

dotenv.config();

interface SessionEntry {
  token: string;
  user: PublicUser;
  expiresAt: number;
}

const sessions = new Map<string, SessionEntry>();

function createSession(user: PublicUser): string {
  const token = crypto.randomBytes(32).toString('hex');
  sessions.set(token, {
    token,
    user,
    expiresAt: Date.now() + 1000 * 60 * 60 * 12,
  });
  return token;
}

function getAuthenticatedUser(req: Request): PublicUser | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  const entry = sessions.get(token);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    sessions.delete(token);
    return null;
  }
  return entry.user;
}

function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const user = getAuthenticatedUser(req);
  if (!user) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }
  (req as Request & { user: PublicUser }).user = user;
  next();
}

function requireRole(roles: UserRole[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const user = (req as Request & { user?: PublicUser }).user;
    if (!user || !roles.includes(user.role)) {
      res.status(403).json({ error: 'Insufficient permissions for this action.' });
      return;
    }
    next();
  };
}

function getDistrictCoords(district: string): [number, number] {
  const map: Record<string, [number, number]> = {
    Chengalpattu: [12.6921, 79.976],
    Chennai: [13.0827, 80.2707],
    Coimbatore: [11.0168, 76.9558],
    Madurai: [9.9252, 78.1198],
    Thanjavur: [10.787, 79.1378],
    Tiruchirappalli: [10.7905, 78.7047],
    Salem: [11.6643, 78.146],
    Tirunelveli: [8.7139, 77.7567],
  };
  return map[district] ?? [11.1271, 78.6569];
}

function buildRecordDetail(record: LandRecord, viewer: PublicUser | null): LandRecordDetailResponse {
  const db = getDb();
  const dataSource = db.land_data_sources.find((s) => s.id === record.dataSourceId) ?? null;
  const valuation = db.land_valuations.find((v) => v.landRecordId === record.id) ?? null;
  const ownershipHistory = db.ownership_history.filter((o) => o.landRecordId === record.id);
  const verificationHistory = db.verification_history.filter((v) => v.landRecordId === record.id);

  const isPrivileged =
    viewer !== null &&
    (viewer.role === 'OFFICER' || viewer.role === 'ADMIN' || viewer.id === record.submittedByUserId);

  const isPublicGovtOrPoramboke =
    record.classificationCategory === 'GOVERNMENT_LAND' ||
    record.classificationCategory === 'PORAMBOKE_LAND';

  const privacyRedacted = !isPrivileged && !isPublicGovtOrPoramboke;

  const safeRecord: LandRecord = privacyRedacted
    ? {
        ...record,
        ownerName: 'Protected — Sign in as Owner or Authorized Officer',
        fathersName: 'Protected',
        documentNumber: 'Protected',
        validationReport: undefined,
      }
    : record;

  const documents = isPrivileged
    ? db.land_documents.filter((d) => d.landRecordId === record.id)
    : [];

  return {
    record: safeRecord,
    dataSource,
    valuation,
    ownershipHistory: privacyRedacted ? [] : ownershipHistory,
    documents,
    verificationHistory,
    privacyRedacted,
  };
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '8mb' }));

  // --- AUTHENTICATION ROUTES ---
  app.get('/api/auth/admin-status', (_req, res) => {
    const db = getDb();
    const envPasscode = (process.env.ADMIN_PASSCODE ?? '').trim();
    const hasConfiguredEnv = envPasscode.length > 0 && envPasscode !== '""';
    const hasClaimed = Boolean(db.adminClaimedHash && db.adminClaimedSalt);
    res.json({
      needsClaim: !hasConfiguredEnv && !hasClaimed,
      usingEnvPasscode: hasConfiguredEnv,
    });
  });

  app.post('/api/auth/claim-admin', (req, res) => {
    const db = getDb();
    const envPasscode = (process.env.ADMIN_PASSCODE ?? '').trim();
    if (envPasscode.length > 0) {
      res.status(409).json({ error: 'Administrator passcode is managed via server environment.' });
      return;
    }
    if (db.adminClaimedHash) {
      res.status(409).json({ error: 'Administrator account has already been initialized.' });
      return;
    }
    const password = String(req.body?.password ?? '');
    const fullName = String(req.body?.fullName ?? 'State System Administrator').trim() || 'State System Administrator';
    if (password.length < 8) {
      res.status(400).json({ error: 'Administrator password must be at least 8 characters.' });
      return;
    }
    const { hash, salt } = hashPassword(password);
    db.adminClaimedHash = hash;
    db.adminClaimedSalt = salt;

    const adminUser: PublicUser = {
      id: 'usr-admin-1',
      fullName,
      email: 'admin@digibhoomi.gov.in',
      phone: '+91 44 2567 0001',
      role: 'ADMIN',
      district: 'Chennai',
      active: true,
      createdAt: new Date().toISOString(),
    };
    const existingIdx = db.users.findIndex((u) => u.id === 'usr-admin-1');
    if (existingIdx === -1) {
      db.users.push({ ...adminUser, passwordHash: hash, passwordSalt: salt });
    } else {
      db.users[existingIdx] = { ...adminUser, passwordHash: hash, passwordSalt: salt };
    }
    saveDb();
    appendAuditLog({
      actorUserId: adminUser.id,
      actorEmail: adminUser.email,
      actorRole: 'ADMIN',
      action: 'ADMIN_BOOTSTRAP_CLAIMED',
      targetType: 'users',
      targetId: adminUser.id,
      details: 'First-run Administrator account initialized.',
    });
    const token = createSession(adminUser);
    res.json({ token, user: adminUser });
  });

  app.post('/api/auth/admin-login', (req, res) => {
    const db = getDb();
    const password = String(req.body?.password ?? '');
    const envPasscode = (process.env.ADMIN_PASSCODE ?? '').trim();

    let verified = false;
    if (envPasscode.length > 0) {
      const a = Buffer.from(password);
      const b = Buffer.from(envPasscode);
      verified = a.length === b.length && crypto.timingSafeEqual(a, b);
    } else if (db.adminClaimedHash && db.adminClaimedSalt) {
      verified = verifyPassword(password, db.adminClaimedHash, db.adminClaimedSalt);
    } else {
      res.status(400).json({ error: 'Administrator password not initialized yet. Complete first-run setup.' });
      return;
    }

    if (!verified) {
      res.status(401).json({ error: 'Invalid administrator credentials.' });
      return;
    }

    let adminStored = db.users.find((u) => u.role === 'ADMIN');
    if (!adminStored) {
      const placeholder = hashPassword(crypto.randomBytes(16).toString('hex'));
      adminStored = {
        id: 'usr-admin-1',
        fullName: 'DigiBhoomi Administrator',
        email: 'admin@digibhoomi.gov.in',
        phone: '+91 44 2567 0001',
        role: 'ADMIN',
        district: 'Chennai',
        active: true,
        createdAt: new Date().toISOString(),
        passwordHash: placeholder.hash,
        passwordSalt: placeholder.salt,
      };
      db.users.push(adminStored);
      saveDb();
    }

    const user = toPublicUser(adminStored);
    const token = createSession(user);
    appendAuditLog({
      actorUserId: user.id,
      actorEmail: user.email,
      actorRole: 'ADMIN',
      action: 'ADMIN_LOGIN',
      targetType: 'auth',
      targetId: user.id,
      details: 'Administrator signed in.',
    });
    res.json({ token, user });
  });

  app.post('/api/auth/register', (req, res) => {
    const fullName = String(req.body?.fullName ?? '').trim();
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const phone = String(req.body?.phone ?? '').trim();
    const district = String(req.body?.district ?? 'Chennai').trim();
    const password = String(req.body?.password ?? '');

    if (!fullName || !email || !email.includes('@') || password.length < 6) {
      res.status(400).json({ error: 'Valid name, email, and password (6+ characters) are required.' });
      return;
    }

    const db = getDb();
    if (db.users.some((u) => u.email.toLowerCase() === email)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const { hash, salt } = hashPassword(password);
    const newUser = {
      id: `usr-${crypto.randomUUID().slice(0, 8)}`,
      fullName,
      email,
      phone: phone || 'Not provided',
      role: 'CITIZEN' as const,
      district,
      active: true,
      createdAt: new Date().toISOString(),
      passwordHash: hash,
      passwordSalt: salt,
    };

    db.users.push(newUser);
    saveDb();
    const publicUser = toPublicUser(newUser);
    const token = createSession(publicUser);
    appendAuditLog({
      actorUserId: publicUser.id,
      actorEmail: publicUser.email,
      actorRole: 'CITIZEN',
      action: 'CITIZEN_REGISTERED',
      targetType: 'users',
      targetId: publicUser.id,
      details: `Registered new citizen account in ${district}.`,
    });
    res.status(201).json({ token, user: publicUser });
  });

  app.post('/api/auth/login', (req, res) => {
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');
    const db = getDb();
    const found = db.users.find((u) => u.email.toLowerCase() === email);

    if (!found || !found.active || !verifyPassword(password, found.passwordHash, found.passwordSalt)) {
      res.status(401).json({ error: 'Invalid email or password, or account disabled.' });
      return;
    }
    if (found.role === 'ADMIN') {
      res.status(403).json({ error: 'Use the Administrator Portal login tab.' });
      return;
    }
    const publicUser = toPublicUser(found);
    const token = createSession(publicUser);
    appendAuditLog({
      actorUserId: publicUser.id,
      actorEmail: publicUser.email,
      actorRole: publicUser.role,
      action: 'USER_LOGIN',
      targetType: 'auth',
      targetId: publicUser.id,
      details: `${publicUser.role} signed in.`,
    });
    res.json({ token, user: publicUser });
  });

  app.post('/api/auth/logout', (req, res) => {
    const header = req.headers.authorization;
    if (header && header.startsWith('Bearer ')) {
      sessions.delete(header.slice(7).trim());
    }
    res.json({ ok: true });
  });

  app.get('/api/auth/me', (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) {
      res.status(401).json({ error: 'Not signed in' });
      return;
    }
    res.json({ user });
  });

  // --- PUBLIC LAND SEARCH & GIS PARCELS ---
  app.get('/api/parcels/search', (req, res) => {
    const viewer = getAuthenticatedUser(req);
    const db = getDb();
    const qState = String(req.query.state ?? '').trim().toLowerCase();
    const qDistrict = String(req.query.district ?? '').trim().toLowerCase();
    const qTaluk = String(req.query.taluk ?? '').trim().toLowerCase();
    const qVillage = String(req.query.village ?? '').trim().toLowerCase();
    const qSurvey = String(req.query.surveyNumber ?? '').trim().toLowerCase();
    const qSub = String(req.query.subdivisionNumber ?? '').trim().toLowerCase();
    const qClass = String(req.query.classification ?? '').trim();
    const qMine = String(req.query.mine ?? '') === 'true';

    const filtered = db.land_records.filter((r) => {
      if (qMine) {
        if (!viewer || r.submittedByUserId !== viewer.id) return false;
      }
      if (qState && !r.state.toLowerCase().includes(qState)) return false;
      if (qDistrict && !r.district.toLowerCase().includes(qDistrict)) return false;
      if (qTaluk && !r.taluk.toLowerCase().includes(qTaluk)) return false;
      if (qVillage && !r.village.toLowerCase().includes(qVillage)) return false;
      if (qSurvey && r.surveyNumber.toLowerCase() !== qSurvey) return false;
      if (qSub && r.subdivisionNumber.toLowerCase() !== qSub) return false;
      if (qClass && r.classificationCategory !== qClass) return false;
      return true;
    });

    res.json({
      records: filtered.map((r) => buildRecordDetail(r, viewer)),
      dataSources: db.land_data_sources,
      classifications: db.land_classifications,
    });
  });

  app.get('/api/parcels/:id', (req, res) => {
    const viewer = getAuthenticatedUser(req);
    const db = getDb();
    const found = db.land_records.find(
      (r) => r.id === req.params.id || r.recordCode.toLowerCase() === req.params.id.toLowerCase()
    );
    if (!found) {
      res.status(404).json({ error: 'Land record not found.' });
      return;
    }
    res.json(buildRecordDetail(found, viewer));
  });

  // --- PUBLIC QR VERIFICATION (STRICT PRIVACY CONTROLS) ---
  app.get('/api/verify/:recordCode', (req, res) => {
    const db = getDb();
    const code = decodeURIComponent(req.params.recordCode).trim();
    const found = db.land_records.find(
      (r) => r.recordCode.toLowerCase() === code.toLowerCase() || r.id.toLowerCase() === code.toLowerCase()
    );

    if (!found) {
      const invalid: PublicQrVerificationResult = {
        valid: false,
        statusMessageEn: 'Invalid Record ID: No matching DigiBhoomi record was found.',
        statusMessageTa: 'தவறான பதிவு எண்: பொருந்தும் டிஜிபூமி ஆவணம் கண்டறியப்படவில்லை.',
        recordCode: code,
        surveyNumber: '-',
        subdivisionNumber: '-',
        locationSummary: '-',
        recordedClassification: '-',
        verificationStatus: 'DRAFT',
        sourceStatus: 'DATA_UNAVAILABLE',
        verifiedAt: null,
        lastUpdatedAt: '-',
        disclaimerEn: 'QR verification checks authenticity within DigiBhoomi only and does not establish legal title.',
        disclaimerTa: 'QR சரிபார்ப்பு டிஜிபூமி அமைப்பிற்குள் உள்ள பதிவின் நம்பகத்தன்மையை மட்டுமே உறுதிப்படுத்துகிறது; இது சட்டப்பூர்வ உரிமைச் சான்றல்ல.',
      };
      res.status(404).json(invalid);
      return;
    }

    const isApproved = found.verificationStatus === 'APPROVED' && found.qrActive;
    const payload: PublicQrVerificationResult = {
      valid: isApproved,
      statusMessageEn: isApproved
        ? 'Valid DigiBhoomi Prototype Record (Public Summary Only — Personal owner PII omitted for privacy).'
        : `Record is currently "${found.verificationStatus}" and has not been finalized for QR verification.`,
      statusMessageTa: isApproved
        ? 'செல்லுபடியாகும் டிஜிபூமி முன்மாதிரி பதிவு (தனியுரிமை கருதி தனிப்பட்ட விவரங்கள் மறைக்கப்பட்டுள்ளன).'
        : `இந்தப் பதிவு தற்போது "${found.verificationStatus}" நிலையில் உள்ளது; QR சரிபார்ப்புக்கு இறுதி அங்கீகாரம் பெறவில்லை.`,
      recordCode: found.recordCode,
      surveyNumber: found.surveyNumber,
      subdivisionNumber: found.subdivisionNumber,
      locationSummary: `${found.village}, ${found.taluk} Taluk, ${found.district}, ${found.state}`,
      recordedClassification: found.recordedClassificationLabel,
      verificationStatus: found.verificationStatus,
      sourceStatus: found.sourceStatus,
      verifiedAt: found.verifiedAt ?? null,
      lastUpdatedAt: found.updatedAt,
      disclaimerEn:
        'QR verification confirms the authenticity and current status of a DigiBhoomi record within this application. It does not independently establish legal ownership.',
      disclaimerTa:
        'QR சரிபார்ப்பு இந்தச் செயலியில் உள்ள டிஜிபூமி பதிவின் நம்பகத்தன்மை மற்றும் தற்போதைய நிலையை மட்டுமே உறுதிப்படுத்துகிறது. இது சட்டப்பூர்வ நில உரிமையைத் தனித்து நிலைநாட்டாது.',
    };
    res.json(payload);
  });

  // --- CITIZEN REGISTRATION & DOCUMENT UPLOAD + OCR ---
  app.post('/api/records', requireAuth, (req, res) => {
    const user = (req as Request & { user: PublicUser }).user;
    const body = req.body ?? {};
    const ownerName = String(body.ownerName ?? '').trim();
    const fathersName = String(body.fathersName ?? '').trim();
    const district = String(body.district ?? '').trim();
    const taluk = String(body.taluk ?? '').trim();
    const village = String(body.village ?? '').trim();
    const surveyNumber = String(body.surveyNumber ?? '').trim();
    const subdivisionNumber = String(body.subdivisionNumber ?? '').trim() || '-';
    const landAreaSqFt = Number(body.landAreaSqFt ?? 0);
    const documentNumber = String(body.documentNumber ?? '').trim();
    const registrationDate = String(body.registrationDate ?? '').trim();
    const landType = String(body.landType ?? 'Residential (Natham / Urban)') as LandRecord['landType'];
    const classificationCategory = String(
      body.classificationCategory ?? 'VERIFICATION_REQUIRED'
    ) as LandRecord['classificationCategory'];

    if (!ownerName || !district || !taluk || !village || !surveyNumber || landAreaSqFt <= 0) {
      res.status(400).json({ error: 'Owner name, location, survey number, and valid land area are required.' });
      return;
    }

    const db = getDb();
    const [baseLat, baseLng] = getDistrictCoords(district);
    const jitterLat = (Math.random() - 0.5) * 0.04;
    const jitterLng = (Math.random() - 0.5) * 0.04;
    const lat = Number((baseLat + jitterLat).toFixed(5));
    const lng = Number((baseLng + jitterLng).toFixed(5));

    const classMaster = db.land_classifications.find((c) => c.code === classificationCategory);
    const id = `rec-${crypto.randomUUID().slice(0, 8)}`;
    const seq = 100 + db.land_records.length + 1;
    const now = new Date().toISOString();

    const newRecord: LandRecord = {
      id,
      recordCode: `DBH-TN-2026-0${seq}`,
      submittedByUserId: user.id,
      ownerName,
      fathersName: fathersName || 'Not Specified',
      state: 'Tamil Nadu',
      district,
      taluk,
      village,
      surveyNumber,
      subdivisionNumber,
      landAreaSqFt,
      landType,
      classificationCategory,
      recordedClassificationLabel: classMaster?.labelEn ?? 'Verification Required',
      recordedClassificationLabelTa: classMaster?.labelTa ?? 'சரிபார்ப்பு தேவை',
      documentNumber: documentNumber || 'Pending Document Ref',
      registrationDate: registrationDate || now.slice(0, 10),
      verificationStatus: 'SUBMITTED',
      sourceStatus: 'USER_SUBMITTED',
      dataSourceId: 'src-citizen-upload',
      latitude: lat,
      longitude: lng,
      polygonCoords: [
        [lat + 0.0006, lng - 0.0006],
        [lat + 0.0006, lng + 0.0006],
        [lat - 0.0006, lng + 0.0006],
        [lat - 0.0006, lng - 0.0006],
      ],
      warnings: [
        'User Submitted Information: Awaiting document OCR verification and authorized Government Officer review.',
      ],
      qrActive: false,
      createdAt: now,
      updatedAt: now,
    };

    newRecord.validationReport = runIntelligentValidation({
      record: newRecord,
      allRecords: db.land_records,
    });

    db.land_records.unshift(newRecord);
    db.land_valuations.push({
      id: `val-${crypto.randomUUID().slice(0, 6)}`,
      landRecordId: newRecord.id,
      guidelineAvailable: false,
      guidelineValuePerUnit: null,
      guidelineUnit: 'SQ_FT',
      guidelineClassification: 'Pending Officer Verification',
      guidelineSource: 'Data Unavailable',
      guidelineUpdatedDate: now.slice(0, 10),
      estimatedMarketRatePerSqFt: null,
      valuationMethodNote: 'Valuation Data Not Available until parcel classification and guideline schedule are verified.',
      marketDataUpdatedDate: now.slice(0, 10),
    });
    db.verification_requests.unshift({
      id: `vreq-${crypto.randomUUID().slice(0, 6)}`,
      landRecordId: newRecord.id,
      citizenUserId: user.id,
      status: 'SUBMITTED',
      submittedAt: now,
      updatedAt: now,
    });
    db.notifications.unshift({
      id: `notif-${crypto.randomUUID().slice(0, 6)}`,
      userId: user.id,
      titleEn: `Application ${newRecord.recordCode} Submitted`,
      titleTa: `விண்ணப்பம் ${newRecord.recordCode} சமர்ப்பிக்கப்பட்டது`,
      messageEn: `Your land registration for Survey ${surveyNumber}/${subdivisionNumber} (${village}) is queued for review.`,
      messageTa: `${village} சர்வே ${surveyNumber}/${subdivisionNumber} பதிவு அதிகாரி பரிசீலனைக்கு அனுப்பப்பட்டது.`,
      read: false,
      createdAt: now,
      relatedRecordId: newRecord.id,
    });
    saveDb();
    appendAuditLog({
      actorUserId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'LAND_RECORD_SUBMITTED',
      targetType: 'land_records',
      targetId: newRecord.id,
      details: `Submitted ${newRecord.recordCode} for ${village}, ${district}.`,
    });

    res.status(201).json(buildRecordDetail(newRecord, user));
  });

  app.post('/api/records/:id/documents', requireAuth, async (req, res) => {
    const user = (req as Request & { user: PublicUser }).user;
    const db = getDb();
    const record = db.land_records.find((r) => r.id === req.params.id);
    if (!record) {
      res.status(404).json({ error: 'Land record not found.' });
      return;
    }
    if (record.submittedByUserId !== user.id && user.role === 'CITIZEN') {
      res.status(403).json({ error: 'You may only upload documents for your own records.' });
      return;
    }

    const fileName = String(req.body?.fileName ?? 'document.jpg').trim();
    const mimeType = String(req.body?.mimeType ?? 'image/jpeg').trim();
    const documentType = String(req.body?.documentType ?? 'PATTA') as LandDocument['documentType'];
    const base64Data = typeof req.body?.base64Data === 'string' ? req.body.base64Data : undefined;
    const documentText = typeof req.body?.documentText === 'string' ? req.body.documentText : undefined;
    const fileSizeBytes = Number(req.body?.fileSizeBytes ?? 0);

    const allowedMimes = ['image/jpeg', 'image/png', 'image/webp', 'text/plain', 'application/pdf'];
    if (!allowedMimes.includes(mimeType)) {
      res.status(400).json({ error: 'Unsupported file type. Upload PNG, JPG, WEBP, PDF, or TXT.' });
      return;
    }
    if (fileSizeBytes > 5 * 1024 * 1024) {
      res.status(400).json({ error: 'File exceeds the 5 MB upload limit.' });
      return;
    }

    let ocrResult = undefined;
    let ocrError: string | null = null;
    if (base64Data || documentText) {
      try {
        ocrResult = await extractDocumentWithGemini({
          base64Data: mimeType.startsWith('image/') ? base64Data : undefined,
          mimeType: mimeType.startsWith('image/') ? mimeType : undefined,
          documentText,
          fileName,
        });
      } catch (err) {
        ocrError = err instanceof Error ? err.message : 'OCR extraction failed.';
      }
    }

    const doc: LandDocument = {
      id: `doc-${crypto.randomUUID().slice(0, 8)}`,
      landRecordId: record.id,
      fileName,
      mimeType,
      fileSizeBytes,
      documentType,
      uploadedByUserId: user.id,
      uploadedAt: new Date().toISOString(),
      previewDataUrl:
        base64Data && mimeType.startsWith('image/') ? `data:${mimeType};base64,${base64Data}` : undefined,
      ocrResult,
    };

    db.land_documents.unshift(doc);
    if (ocrResult) {
      record.validationReport = runIntelligentValidation({
        record,
        allRecords: db.land_records,
        ocr: ocrResult,
      });
      record.updatedAt = new Date().toISOString();
    }
    saveDb();
    appendAuditLog({
      actorUserId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'DOCUMENT_UPLOADED',
      targetType: 'land_documents',
      targetId: doc.id,
      details: `Uploaded ${documentType} (${fileName}) for ${record.recordCode}.`,
    });

    res.status(201).json({
      document: doc,
      validationReport: record.validationReport ?? null,
      ocrError,
    });
  });

  app.post('/api/ocr/extract', requireAuth, async (req, res) => {
    try {
      const fileName = String(req.body?.fileName ?? 'uploaded_document').trim();
      const mimeType = String(req.body?.mimeType ?? 'image/jpeg').trim();
      const base64Data = typeof req.body?.base64Data === 'string' ? req.body.base64Data : undefined;
      const documentText = typeof req.body?.documentText === 'string' ? req.body.documentText : undefined;

      if (!base64Data && !documentText) {
        res.status(400).json({ error: 'Provide an image or document text for OCR extraction.' });
        return;
      }

      const result = await extractDocumentWithGemini({
        base64Data: mimeType.startsWith('image/') ? base64Data : undefined,
        mimeType: mimeType.startsWith('image/') ? mimeType : undefined,
        documentText,
        fileName,
      });
      res.json({ ocrResult: result });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'OCR extraction failed.';
      res.status(500).json({ error: msg });
    }
  });

  // --- OFFICER VERIFICATION WORKFLOW ---
  app.get('/api/officer/queue', requireAuth, requireRole(['OFFICER', 'ADMIN']), (req, res) => {
    const user = (req as Request & { user: PublicUser }).user;
    const db = getDb();
    const items = db.land_records.map((r) => buildRecordDetail(r, user));
    res.json({ items });
  });

  app.post('/api/officer/records/:id/decision', requireAuth, requireRole(['OFFICER', 'ADMIN']), (req, res) => {
    const user = (req as Request & { user: PublicUser }).user;
    const db = getDb();
    const record = db.land_records.find((r) => r.id === req.params.id);
    if (!record) {
      res.status(404).json({ error: 'Land record not found.' });
      return;
    }

    const action = String(req.body?.action ?? '') as LandRecord['verificationStatus'];
    const remarks = String(req.body?.remarks ?? '').trim();
    const allowed: LandRecord['verificationStatus'][] = [
      'UNDER_REVIEW',
      'CLARIFICATION_REQUIRED',
      'APPROVED',
      'REJECTED',
    ];
    if (!allowed.includes(action)) {
      res.status(400).json({ error: 'Invalid verification action.' });
      return;
    }
    if (!remarks) {
      res.status(400).json({ error: 'Officer verification remarks are required.' });
      return;
    }

    const now = new Date().toISOString();
    record.verificationStatus = action;
    record.updatedAt = now;
    if (action === 'APPROVED') {
      record.verifiedByOfficerId = user.id;
      record.verifiedAt = now;
      record.qrActive = true;
      if (record.sourceStatus === 'USER_SUBMITTED') {
        record.sourceStatus = 'DEMONSTRATION_DATA';
      }
    } else if (action === 'REJECTED') {
      record.qrActive = false;
    }

    db.verification_history.unshift({
      id: `vhist-${crypto.randomUUID().slice(0, 6)}`,
      landRecordId: record.id,
      officerId: user.id,
      officerName: user.fullName,
      action,
      remarks,
      timestamp: now,
    });

    const vreq = db.verification_requests.find((v) => v.landRecordId === record.id);
    if (vreq) {
      vreq.status = action;
      vreq.assignedOfficerId = user.id;
      vreq.updatedAt = now;
    }

    db.notifications.unshift({
      id: `notif-${crypto.randomUUID().slice(0, 6)}`,
      userId: record.submittedByUserId,
      titleEn: `Application ${record.recordCode}: ${action.replaceAll('_', ' ')}`,
      titleTa: `விண்ணப்பம் ${record.recordCode}: நிலை மாற்றம் (${action})`,
      messageEn: `Officer remark: ${remarks}`,
      messageTa: `அதிகாரி குறிப்பு: ${remarks}`,
      read: false,
      createdAt: now,
      relatedRecordId: record.id,
    });

    saveDb();
    appendAuditLog({
      actorUserId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: `OFFICER_${action}`,
      targetType: 'land_records',
      targetId: record.id,
      details: remarks,
    });

    res.json(buildRecordDetail(record, user));
  });

  // --- ADMIN MANAGEMENT & ANALYTICS ---
  app.get('/api/admin/overview', requireAuth, requireRole(['ADMIN']), (_req, res) => {
    const db = getDb();
    const totalRecords = db.land_records.length;
    const byStatus: Record<string, number> = {};
    const byClassification: Record<string, number> = {};
    const byDistrict: Record<string, number> = {};

    for (const r of db.land_records) {
      byStatus[r.verificationStatus] = (byStatus[r.verificationStatus] ?? 0) + 1;
      byClassification[r.classificationCategory] = (byClassification[r.classificationCategory] ?? 0) + 1;
      byDistrict[r.district] = (byDistrict[r.district] ?? 0) + 1;
    }

    res.json({
      stats: {
        totalRecords,
        totalUsers: db.users.length,
        totalDocuments: db.land_documents.length,
        approvedQrCount: db.land_records.filter((r) => r.qrActive).length,
      },
      byStatus,
      byClassification,
      byDistrict,
      users: db.users.map(toPublicUser),
      auditLogs: db.audit_logs.slice(0, 60),
      dataSources: db.land_data_sources,
    });
  });

  app.post('/api/admin/users/:id/role', requireAuth, requireRole(['ADMIN']), (req, res) => {
    const admin = (req as Request & { user: PublicUser }).user;
    const db = getDb();
    const target = db.users.find((u) => u.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    const role = String(req.body?.role ?? '') as UserRole;
    if (!['CITIZEN', 'OFFICER', 'ADMIN'].includes(role)) {
      res.status(400).json({ error: 'Invalid role.' });
      return;
    }
    target.role = role;
    saveDb();
    appendAuditLog({
      actorUserId: admin.id,
      actorEmail: admin.email,
      actorRole: 'ADMIN',
      action: 'USER_ROLE_UPDATED',
      targetType: 'users',
      targetId: target.id,
      details: `Changed ${target.email} role to ${role}.`,
    });
    res.json({ user: toPublicUser(target) });
  });

  app.post('/api/admin/users/:id/status', requireAuth, requireRole(['ADMIN']), (req, res) => {
    const admin = (req as Request & { user: PublicUser }).user;
    const db = getDb();
    const target = db.users.find((u) => u.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    if (target.id === admin.id) {
      res.status(400).json({ error: 'Cannot deactivate your own active Admin account.' });
      return;
    }
    target.active = Boolean(req.body?.active);
    saveDb();
    appendAuditLog({
      actorUserId: admin.id,
      actorEmail: admin.email,
      actorRole: 'ADMIN',
      action: target.active ? 'USER_ACTIVATED' : 'USER_DEACTIVATED',
      targetType: 'users',
      targetId: target.id,
      details: `Set active=${target.active} for ${target.email}.`,
    });
    res.json({ user: toPublicUser(target) });
  });

  // --- NOTIFICATIONS ---
  app.get('/api/notifications', requireAuth, (req, res) => {
    const user = (req as Request & { user: PublicUser }).user;
    const db = getDb();
    const items = db.notifications.filter((n) => n.userId === user.id);
    res.json({ notifications: items });
  });

  app.post('/api/notifications/:id/read', requireAuth, (req, res) => {
    const user = (req as Request & { user: PublicUser }).user;
    const db = getDb();
    const item = db.notifications.find((n) => n.id === req.params.id && n.userId === user.id);
    if (!item) {
      res.status(404).json({ error: 'Notification not found.' });
      return;
    }
    item.read = true;
    saveDb();
    res.json({ ok: true });
  });

  // --- BHOOMIBOT AI CHATBOT ---
  app.post('/api/chat', async (req, res) => {
    const user = getAuthenticatedUser(req);
    const message = String(req.body?.message ?? '').trim();
    const language = req.body?.language === 'ta' ? 'ta' : 'en';
    const history = Array.isArray(req.body?.history) ? req.body.history : [];

    if (!message) {
      res.status(400).json({ error: 'Message cannot be empty.' });
      return;
    }

    try {
      const reply = await chatWithBhoomiBot({
        message,
        language,
        history,
        userRole: user?.role ?? 'PUBLIC_GUEST',
      });
      const db = getDb();
      db.chatbot_conversations.push({
        id: `chat-${crypto.randomUUID().slice(0, 8)}`,
        userId: user?.id ?? 'GUEST',
        language,
        createdAt: new Date().toISOString(),
        messageCount: history.length + 2,
      });
      if (db.chatbot_conversations.length > 100) {
        db.chatbot_conversations = db.chatbot_conversations.slice(-100);
      }
      saveDb();
      res.json({ reply });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'BhoomiBot could not respond.';
      res.status(500).json({ error: msg });
    }
  });

  // --- VITE / STATIC FRONTEND SERVING ---
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  const port = Number(process.env.PORT ?? 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`DigiBhoomi server running on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start DigiBhoomi server:', err);
  process.exit(1);
});
