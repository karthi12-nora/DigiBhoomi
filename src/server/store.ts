import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {
  AuditLogEntry,
  LandDataSource,
  LandDocument,
  LandRecord,
  LandValuation,
  NotificationItem,
  OwnershipHistoryEntry,
  PublicUser,
  UserRole,
  VerificationHistoryEntry,
} from '../types/digibhoomi.ts';

export interface StoredUser extends PublicUser {
  passwordHash: string;
  passwordSalt: string;
}

export interface VerificationRequestRecord {
  id: string;
  landRecordId: string;
  citizenUserId: string;
  assignedOfficerId?: string;
  status: LandRecord['verificationStatus'];
  submittedAt: string;
  updatedAt: string;
}

export interface LandClassificationMaster {
  code: LandRecord['classificationCategory'];
  labelEn: string;
  labelTa: string;
  descriptionEn: string;
  descriptionTa: string;
}

export interface ChatbotConversationEntry {
  id: string;
  userId: string | 'GUEST';
  language: 'en' | 'ta';
  createdAt: string;
  messageCount: number;
}

export interface DatabaseState {
  adminClaimedHash: string | null;
  adminClaimedSalt: string | null;
  users: StoredUser[];
  land_data_sources: LandDataSource[];
  land_classifications: LandClassificationMaster[];
  land_records: LandRecord[];
  land_documents: LandDocument[];
  land_valuations: LandValuation[];
  ownership_history: OwnershipHistoryEntry[];
  verification_requests: VerificationRequestRecord[];
  verification_history: VerificationHistoryEntry[];
  notifications: NotificationItem[];
  audit_logs: AuditLogEntry[];
  chatbot_conversations: ChatbotConversationEntry[];
}

const DB_FILE = '/tmp/digibhoomi-store.json';

export function hashPassword(password: string, salt?: string): { hash: string; salt: string } {
  const usedSalt = salt ?? crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, usedSalt, 64).toString('hex');
  return { hash: derived, salt: usedSalt };
}

export function verifyPassword(password: string, expectedHash: string, salt: string): boolean {
  const candidate = crypto.scryptSync(password, salt, 64);
  const stored = Buffer.from(expectedHash, 'hex');
  if (candidate.length !== stored.length) return false;
  return crypto.timingSafeEqual(candidate, stored);
}

export function toPublicUser(user: StoredUser): PublicUser {
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    phone: user.phone,
    role: user.role,
    district: user.district,
    active: user.active,
    createdAt: user.createdAt,
  };
}

function createInitialState(): DatabaseState {
  const citizenPass = hashPassword('Citizen@123');
  const officerPass = hashPassword('Officer@123');
  const now = '2026-12-01T09:30:00.000Z';

  const users: StoredUser[] = [
    {
      id: 'usr-citizen-1',
      fullName: 'Aravindhan Sundaram',
      email: 'citizen@digibhoomi.demo',
      phone: '+91 98401 11223',
      role: 'CITIZEN',
      district: 'Chengalpattu',
      active: true,
      createdAt: '2026-10-12T08:00:00.000Z',
      passwordHash: citizenPass.hash,
      passwordSalt: citizenPass.salt,
    },
    {
      id: 'usr-citizen-2',
      fullName: 'Meenakshi Balasubramanian',
      email: 'meenakshi@digibhoomi.demo',
      phone: '+91 94432 55678',
      role: 'CITIZEN',
      district: 'Coimbatore',
      active: true,
      createdAt: '2026-10-22T10:15:00.000Z',
      passwordHash: citizenPass.hash,
      passwordSalt: citizenPass.salt,
    },
    {
      id: 'usr-officer-1',
      fullName: 'K. Thirunavukkarasu (VAO / Tahsildar Reviewer)',
      email: 'officer@digibhoomi.demo',
      phone: '+91 94440 88990',
      role: 'OFFICER',
      district: 'Chengalpattu',
      active: true,
      createdAt: '2026-09-01T07:00:00.000Z',
      passwordHash: officerPass.hash,
      passwordSalt: officerPass.salt,
    },
  ];

  const land_data_sources: LandDataSource[] = [
    {
      id: 'src-tn-demo-patta',
      name: 'Tamil Nadu Land Records — Demonstration Dataset (Patta / Chitta / A-Register Model)',
      authority: 'DigiBhoomi Prototype Repository (Modeled on TN e-Services)',
      integrationMode: 'DEMONSTRATION_MODE',
      officialPortalUrl: 'https://eservices.tn.gov.in/eservicesnew/land/chittaCheckNew.html',
      lastSyncedAt: '2026-11-28T06:00:00.000Z',
      notes:
        'Demonstration dataset only. Direct government API integration is not configured; verify official records at Tamil Nadu e-Services.',
    },
    {
      id: 'src-tn-guideline-demo',
      name: 'TN Registration Department Guideline Value — Demonstration Extract',
      authority: 'DigiBhoomi Valuation Prototype (Modeled on TNREGINET)',
      integrationMode: 'OFFICIAL_REFERENCE_LINK',
      officialPortalUrl: 'https://tnreginet.gov.in/',
      lastSyncedAt: '2026-11-20T06:00:00.000Z',
      notes:
        'Illustrative guideline figures for prototype validation. Consult TNREGINET for legally binding guideline values.',
    },
    {
      id: 'src-citizen-upload',
      name: 'Citizen Submitted Record & Document Upload',
      authority: 'Applicant Submission via DigiBhoomi Portal',
      integrationMode: 'DEMONSTRATION_MODE',
      officialPortalUrl: 'https://eservices.tn.gov.in/',
      lastSyncedAt: now,
      notes: 'Information submitted by citizen applicant; subject to officer examination.',
    },
  ];

  const land_classifications: LandClassificationMaster[] = [
    {
      code: 'PRIVATE_PATTA',
      labelEn: 'Private / Patta Land',
      labelTa: 'தனியார் / பட்டா நிலம்',
      descriptionEn: 'Land recorded under private Patta title subject to verification of official A-Register and EC.',
      descriptionTa: 'அதிகாரப்பூர்வ அ-பதிவேடு மற்றும் வில்லங்கச் சான்று சரிபார்ப்புக்கு உட்பட்ட தனியார் பட்டா நிலம்.',
    },
    {
      code: 'GOVERNMENT_LAND',
      labelEn: 'Government Land',
      labelTa: 'அரசு நிலம்',
      descriptionEn: 'Land recorded as vested with State or Central Government departments.',
      descriptionTa: 'மாநில அல்லது மத்திய அரசுத் துறைகளின் பெயரில் பதிவு செய்யப்பட்ட நிலம்.',
    },
    {
      code: 'PORAMBOKE_LAND',
      labelEn: 'Poramboke Land (Exact Sub-Category Shown)',
      labelTa: 'புறம்போக்கு நிலம் (பதிவு செய்யப்பட்ட வகை)',
      descriptionEn: 'Recorded under specific poramboke classification; legal rules differ by exact category (e.g., Oorani, Natham, Meichal).',
      descriptionTa: 'குறிப்பிட்ட புறம்போக்கு வகையாகப் பதிவு செய்யப்பட்டுள்ளது; ஒவ்வொரு வகைக்கும் சட்ட விதிகள் வேறுபடும்.',
    },
    {
      code: 'OTHER_RECORDED',
      labelEn: 'Other Recorded Classification',
      labelTa: 'பிற பதிவு செய்யப்பட்ட வகை',
      descriptionEn: 'Institutional, temple, or special category parcel recorded in revenue registers.',
      descriptionTa: 'வருவாய்த் துறை பதிவேடுகளில் உள்ள சிறப்பு வகை நிலம்.',
    },
    {
      code: 'CLASSIFICATION_NOT_AVAILABLE',
      labelEn: 'Classification Not Available',
      labelTa: 'நில வகை விவரம் கிடைக்கவில்லை',
      descriptionEn: 'Authoritative classification data is unavailable in the connected dataset.',
      descriptionTa: 'இணைக்கப்பட்ட தரவுத்தளத்தில் நில வகை விவரம் இல்லை.',
    },
    {
      code: 'VERIFICATION_REQUIRED',
      labelEn: 'Verification Required',
      labelTa: 'சரிபார்ப்பு தேவைப்படுகிறது',
      descriptionEn: 'Submitted details require authorized revenue officer verification.',
      descriptionTa: 'சமர்ப்பிக்கப்பட்ட விவரங்களுக்கு அதிகாரியின் நேரடி சரிபார்ப்பு தேவை.',
    },
  ];

  const land_records: LandRecord[] = [
    {
      id: 'rec-tn-101',
      recordCode: 'DBH-TN-2026-0101',
      submittedByUserId: 'usr-citizen-1',
      ownerName: 'Aravindhan Sundaram',
      fathersName: 'Sundaram Pillai',
      state: 'Tamil Nadu',
      district: 'Chengalpattu',
      taluk: 'Tambaram',
      village: 'Selaiyur',
      surveyNumber: '142',
      subdivisionNumber: '2A',
      landAreaSqFt: 2400,
      landType: 'Residential (Natham / Urban)',
      classificationCategory: 'PRIVATE_PATTA',
      recordedClassificationLabel: 'Private / Ryotwari Patta (Patta No. 1842)',
      recordedClassificationLabelTa: 'தனியார் / ரயத்துவாரி பட்டா (பட்டா எண். 1842)',
      documentNumber: 'DOC-4419/2021',
      registrationDate: '2021-06-14',
      verificationStatus: 'APPROVED',
      sourceStatus: 'DEMONSTRATION_DATA',
      dataSourceId: 'src-tn-demo-patta',
      latitude: 12.9125,
      longitude: 80.1415,
      polygonCoords: [
        [12.9129, 80.1411],
        [12.9129, 80.142],
        [12.9121, 80.142],
        [12.9121, 80.1411],
      ],
      warnings: [
        'Prototype Demonstration Record: Verified inside DigiBhoomi workflow using demonstration dataset; confirm with TN e-Services before legal transactions.',
      ],
      verifiedByOfficerId: 'usr-officer-1',
      verifiedAt: '2026-11-30T11:20:00.000Z',
      qrActive: true,
      createdAt: '2026-11-25T10:00:00.000Z',
      updatedAt: '2026-11-30T11:20:00.000Z',
    },
    {
      id: 'rec-tn-102',
      recordCode: 'DBH-TN-2026-0102',
      submittedByUserId: 'usr-citizen-2',
      ownerName: 'Meenakshi Balasubramanian',
      fathersName: 'Balasubramanian K',
      state: 'Tamil Nadu',
      district: 'Coimbatore',
      taluk: 'Pollachi',
      village: 'Zamin Uthukuli',
      surveyNumber: '88',
      subdivisionNumber: '1B',
      landAreaSqFt: 21780,
      landType: 'Wet (Nanjai)',
      classificationCategory: 'PRIVATE_PATTA',
      recordedClassificationLabel: 'Private Agricultural Nanjai Patta (Patta No. 732)',
      recordedClassificationLabelTa: 'தனியார் நஞ்சை வேளாண் பட்டா (பட்டா எண். 732)',
      documentNumber: 'DOC-1920/2019',
      registrationDate: '2019-03-22',
      verificationStatus: 'UNDER_REVIEW',
      sourceStatus: 'OFFICIAL_DATA_RETRIEVED_PENDING',
      dataSourceId: 'src-tn-demo-patta',
      latitude: 10.6582,
      longitude: 77.0085,
      polygonCoords: [
        [10.6589, 77.0079],
        [10.6589, 77.0092],
        [10.6575, 77.0092],
        [10.6575, 77.0079],
      ],
      warnings: [
        'Area and document registration date show minor variance in OCR check — awaiting Revenue Officer verification.',
      ],
      validationReport: {
        checkedAt: '2026-12-01T08:15:00.000Z',
        overallIndicator: 'REVIEW_NEEDED',
        duplicateCount: 0,
        mismatchCount: 1,
        indicators: [
          {
            id: 'ind-seed-1',
            field: 'landAreaSqFt',
            category: 'MISMATCH',
            severity: 'MEDIUM',
            enteredValue: '21780 sq.ft (0.50 Acre)',
            comparedValue: '21650 sq.ft',
            messageEn: 'Entered area differs slightly (0.6%) from extracted Chitta excerpt. Officer review recommended.',
            messageTa: 'உள்ளிடப்பட்ட பரப்பளவு சிட்டா நகலுடன் சிறிய வேறுபாட்டைக் கொண்டுள்ளது. அதிகாரி சரிபார்ப்பு பரிந்துரைக்கப்படுகிறது.',
          },
        ],
        disclaimer: 'Automated comparison indicators assist human review and are not legal conclusions.',
      },
      qrActive: false,
      createdAt: '2026-12-01T08:00:00.000Z',
      updatedAt: '2026-12-01T08:15:00.000Z',
    },
    {
      id: 'rec-tn-103',
      recordCode: 'DBH-TN-2026-0103',
      submittedByUserId: 'usr-officer-1',
      ownerName: 'Government of Tamil Nadu (Public Works Dept)',
      fathersName: 'N/A — State Holding',
      state: 'Tamil Nadu',
      district: 'Madurai',
      taluk: 'Melur',
      village: 'Keelavalavu',
      surveyNumber: '204',
      subdivisionNumber: '1',
      landAreaSqFt: 43560,
      landType: 'Government / Public',
      classificationCategory: 'PORAMBOKE_LAND',
      recordedClassificationLabel: 'Oorani Poramboke (Community Waterbody)',
      recordedClassificationLabelTa: 'ஊரணி புறம்போக்கு (நீர்நிலை)',
      documentNumber: 'A-REG-204/1',
      registrationDate: '1986-01-15',
      verificationStatus: 'APPROVED',
      sourceStatus: 'DEMONSTRATION_DATA',
      dataSourceId: 'src-tn-demo-patta',
      latitude: 10.0308,
      longitude: 78.3382,
      polygonCoords: [
        [10.0315, 78.3374],
        [10.0315, 78.3391],
        [10.0301, 78.3391],
        [10.0301, 78.3374],
      ],
      warnings: [
        'Recorded as Oorani Poramboke (Waterbody). Poramboke categories carry distinct statutory protections; private transfer is restricted.',
      ],
      verifiedByOfficerId: 'usr-officer-1',
      verifiedAt: '2026-11-18T10:00:00.000Z',
      qrActive: true,
      createdAt: '2026-11-18T09:00:00.000Z',
      updatedAt: '2026-11-18T10:00:00.000Z',
    },
    {
      id: 'rec-tn-104',
      recordCode: 'DBH-TN-2026-0104',
      submittedByUserId: 'usr-officer-1',
      ownerName: 'Department of School Education, TN',
      fathersName: 'N/A — Government Land',
      state: 'Tamil Nadu',
      district: 'Thanjavur',
      taluk: 'Kumbakonam',
      village: 'Darasuram',
      surveyNumber: '56',
      subdivisionNumber: '3A',
      landAreaSqFt: 32000,
      landType: 'Government / Public',
      classificationCategory: 'GOVERNMENT_LAND',
      recordedClassificationLabel: 'Government Assessed Institutional Land (A-Register)',
      recordedClassificationLabelTa: 'அரசு கல்வி நிலைய நிலம் (அ-பதிவேடு)',
      documentNumber: 'GOV-TNJ-56/3A',
      registrationDate: '1994-07-04',
      verificationStatus: 'APPROVED',
      sourceStatus: 'DEMONSTRATION_DATA',
      dataSourceId: 'src-tn-demo-patta',
      latitude: 10.9482,
      longitude: 79.3568,
      polygonCoords: [
        [10.9488, 79.3561],
        [10.9488, 79.3575],
        [10.9476, 79.3575],
        [10.9476, 79.3561],
      ],
      warnings: ['Recorded as Government Land in demonstration A-Register extract.'],
      verifiedByOfficerId: 'usr-officer-1',
      verifiedAt: '2026-11-15T12:00:00.000Z',
      qrActive: true,
      createdAt: '2026-11-15T09:00:00.000Z',
      updatedAt: '2026-11-15T12:00:00.000Z',
    },
    {
      id: 'rec-tn-105',
      recordCode: 'DBH-TN-2026-0105',
      submittedByUserId: 'usr-citizen-1',
      ownerName: 'Aravindhan Sundaram (Joint Claim)',
      fathersName: 'Sundaram Pillai',
      state: 'Tamil Nadu',
      district: 'Tiruchirappalli',
      taluk: 'Srirangam',
      village: 'Vellithirumutham',
      surveyNumber: '311',
      subdivisionNumber: '4',
      landAreaSqFt: 1850,
      landType: 'Dry (Punjai)',
      classificationCategory: 'VERIFICATION_REQUIRED',
      recordedClassificationLabel: 'Conflicting A-Register / Submitted Deed Details',
      recordedClassificationLabelTa: 'முரண்பட்ட அ-பதிவேடு / ஆவண விவரங்கள்',
      documentNumber: 'DOC-882/2012',
      registrationDate: '2012-11-08',
      verificationStatus: 'CLARIFICATION_REQUIRED',
      sourceStatus: 'CONFLICTING_INFORMATION',
      dataSourceId: 'src-citizen-upload',
      latitude: 10.8624,
      longitude: 78.6932,
      polygonCoords: [
        [10.8629, 78.6927],
        [10.8629, 78.6938],
        [10.8619, 78.6938],
        [10.8619, 78.6927],
      ],
      warnings: [
        'Conflicting Information: Survey 311/4 shows two overlapping subdivision claims in demonstration logs, and guideline data is unavailable for this sub-zone.',
        'Valuation Data Not Available: Verified guideline value not found in demonstration schedule.',
      ],
      validationReport: {
        checkedAt: '2026-12-02T14:00:00.000Z',
        overallIndicator: 'CONFLICTS_FOUND',
        duplicateCount: 1,
        mismatchCount: 1,
        indicators: [
          {
            id: 'ind-seed-2',
            field: 'surveyNumber',
            category: 'SOURCE_CONFLICT',
            severity: 'HIGH',
            enteredValue: '311 / 4 (Private Punjai)',
            comparedValue: '311 / 4 (Natham / Joint Entry)',
            messageEn: 'Classification conflict between submitted deed and revenue register summary.',
            messageTa: 'சமர்ப்பிக்கப்பட்ட பத்திரத்திற்கும் வருவாய்த் துறை பதிவேட்டிற்கும் இடையே வகைப்பாடு முரண்பாடு உள்ளது.',
          },
        ],
        disclaimer: 'Automated findings indicate items needing officer verification, not legal determinations.',
      },
      qrActive: false,
      createdAt: '2026-12-02T13:30:00.000Z',
      updatedAt: '2026-12-02T14:00:00.000Z',
    },
  ];

  const land_valuations: LandValuation[] = [
    {
      id: 'val-101',
      landRecordId: 'rec-tn-101',
      guidelineAvailable: true,
      guidelineValuePerUnit: 2200,
      guidelineUnit: 'SQ_FT',
      guidelineClassification: 'Residential Class I (Selaiyur Main)',
      guidelineSource: 'TNREGINET Demonstration Guideline Extract',
      guidelineUpdatedDate: '2024-07-01',
      estimatedMarketRatePerSqFt: 3650,
      valuationMethodNote:
        'Estimated market value is computed as Land Area (2,400 sq.ft) × indicative local residential rate (₹3,650/sq.ft). This is an approximate prototype estimate, not an official bank or government appraisal.',
      marketDataUpdatedDate: '2026-11-15',
    },
    {
      id: 'val-102',
      landRecordId: 'rec-tn-102',
      guidelineAvailable: true,
      guidelineValuePerUnit: 145,
      guidelineUnit: 'SQ_FT',
      guidelineClassification: 'Agricultural Wet (Nanjai) — Zamin Uthukuli',
      guidelineSource: 'TNREGINET Demonstration Guideline Extract',
      guidelineUpdatedDate: '2024-07-01',
      estimatedMarketRatePerSqFt: 280,
      valuationMethodNote:
        'Estimated market value uses Land Area (21,780 sq.ft / 0.50 acre) × indicative agricultural benchmark (₹280/sq.ft). Actual market value varies by irrigation and road frontage.',
      marketDataUpdatedDate: '2026-11-10',
    },
    {
      id: 'val-103',
      landRecordId: 'rec-tn-103',
      guidelineAvailable: false,
      guidelineValuePerUnit: null,
      guidelineUnit: 'SQ_FT',
      guidelineClassification: 'Oorani Poramboke (Non-alienable Public Waterbody)',
      guidelineSource: 'Revenue Classification Policy',
      guidelineUpdatedDate: '2024-07-01',
      estimatedMarketRatePerSqFt: null,
      valuationMethodNote:
        'Public waterbody poramboke parcels are non-alienable public resources; commercial market valuation is not applicable.',
      marketDataUpdatedDate: '2026-11-18',
    },
    {
      id: 'val-104',
      landRecordId: 'rec-tn-104',
      guidelineAvailable: true,
      guidelineValuePerUnit: 880,
      guidelineUnit: 'SQ_FT',
      guidelineClassification: 'Institutional / Urban Mixed Zone — Kumbakonam',
      guidelineSource: 'TNREGINET Demonstration Guideline Extract',
      guidelineUpdatedDate: '2024-07-01',
      estimatedMarketRatePerSqFt: null,
      valuationMethodNote: 'Government institutional parcel; indicative market estimate unavailable.',
      marketDataUpdatedDate: '2026-11-15',
    },
    {
      id: 'val-105',
      landRecordId: 'rec-tn-105',
      guidelineAvailable: false,
      guidelineValuePerUnit: null,
      guidelineUnit: 'SQ_FT',
      guidelineClassification: 'Pending Classification Resolution',
      guidelineSource: 'Data Unavailable',
      guidelineUpdatedDate: '2026-12-02',
      estimatedMarketRatePerSqFt: null,
      valuationMethodNote: 'Valuation Data Not Available — reliable guideline and market inputs are missing.',
      marketDataUpdatedDate: '2026-12-02',
    },
  ];

  const ownership_history: OwnershipHistoryEntry[] = [
    {
      id: 'own-101-1',
      landRecordId: 'rec-tn-101',
      ownerName: 'Raghavan Venkataraman',
      transactionType: 'Initial Patta Settlement',
      documentNumber: 'SETTLE-1998/412',
      eventDate: '1998-04-19',
      sourceName: 'Demonstration Revenue Settlement Register',
      sourceStatus: 'DEMONSTRATION_DATA',
    },
    {
      id: 'own-101-2',
      landRecordId: 'rec-tn-101',
      ownerName: 'Aravindhan Sundaram',
      transactionType: 'Registered Sale Deed & Patta Transfer',
      documentNumber: 'DOC-4419/2021',
      eventDate: '2021-06-14',
      sourceName: 'Demonstration Sub-Registrar Index II',
      sourceStatus: 'DEMONSTRATION_DATA',
    },
    {
      id: 'own-102-1',
      landRecordId: 'rec-tn-102',
      ownerName: 'Balasubramanian K',
      transactionType: 'Ancestral Partition Deed',
      documentNumber: 'PART-2004/118',
      eventDate: '2004-09-10',
      sourceName: 'Demonstration Revenue Extract',
      sourceStatus: 'DEMONSTRATION_DATA',
    },
    {
      id: 'own-102-2',
      landRecordId: 'rec-tn-102',
      ownerName: 'Meenakshi Balasubramanian',
      transactionType: 'Registered Settlement Deed',
      documentNumber: 'DOC-1920/2019',
      eventDate: '2019-03-22',
      sourceName: 'User Submitted & Pending Verification',
      sourceStatus: 'OFFICIAL_DATA_RETRIEVED_PENDING',
    },
  ];

  const land_documents: LandDocument[] = [
    {
      id: 'doc-101',
      landRecordId: 'rec-tn-101',
      fileName: 'selaiyur_patta_1842_sample.jpg',
      mimeType: 'image/jpeg',
      fileSizeBytes: 248120,
      documentType: 'PATTA',
      uploadedByUserId: 'usr-citizen-1',
      uploadedAt: '2026-11-25T10:02:00.000Z',
      previewDataUrl: '/src/assets/images/sample_land_deed_1796750073981.jpg',
      ocrResult: {
        ownerName: 'Aravindhan Sundaram',
        fathersName: 'Sundaram Pillai',
        surveyNumber: '142',
        subdivisionNumber: '2A',
        district: 'Chengalpattu',
        taluk: 'Tambaram',
        village: 'Selaiyur',
        landAreaSqFt: 2400,
        documentNumber: 'DOC-4419/2021',
        registrationDate: '2021-06-14',
        landType: 'Residential (Natham / Urban)',
        documentQuality: 'CLEAR',
        qualityNotes: 'Legible survey number, seal, and owner entry.',
        rawExtractedSummary: 'Patta No. 1842 — Selaiyur Village, Tambaram Taluk, Survey 142/2A, 2400 sq.ft.',
        extractedAt: '2026-11-25T10:03:00.000Z',
      },
    },
  ];

  const verification_requests: VerificationRequestRecord[] = [
    {
      id: 'vreq-101',
      landRecordId: 'rec-tn-101',
      citizenUserId: 'usr-citizen-1',
      assignedOfficerId: 'usr-officer-1',
      status: 'APPROVED',
      submittedAt: '2026-11-25T10:05:00.000Z',
      updatedAt: '2026-11-30T11:20:00.000Z',
    },
    {
      id: 'vreq-102',
      landRecordId: 'rec-tn-102',
      citizenUserId: 'usr-citizen-2',
      assignedOfficerId: 'usr-officer-1',
      status: 'UNDER_REVIEW',
      submittedAt: '2026-12-01T08:05:00.000Z',
      updatedAt: '2026-12-01T08:15:00.000Z',
    },
    {
      id: 'vreq-105',
      landRecordId: 'rec-tn-105',
      citizenUserId: 'usr-citizen-1',
      assignedOfficerId: 'usr-officer-1',
      status: 'CLARIFICATION_REQUIRED',
      submittedAt: '2026-12-02T13:35:00.000Z',
      updatedAt: '2026-12-02T14:00:00.000Z',
    },
  ];

  const verification_history: VerificationHistoryEntry[] = [
    {
      id: 'vhist-101',
      landRecordId: 'rec-tn-101',
      officerId: 'usr-officer-1',
      officerName: 'K. Thirunavukkarasu',
      action: 'APPROVED',
      remarks: 'Demonstration Patta and Survey 142/2A details matched; QR verification enabled.',
      timestamp: '2026-11-30T11:20:00.000Z',
    },
    {
      id: 'vhist-105',
      landRecordId: 'rec-tn-105',
      officerId: 'usr-officer-1',
      officerName: 'K. Thirunavukkarasu',
      action: 'CLARIFICATION_REQUIRED',
      remarks: 'Subdivision boundary sketch (FMB) requested due to overlapping survey entry.',
      timestamp: '2026-12-02T14:00:00.000Z',
    },
  ];

  const notifications: NotificationItem[] = [
    {
      id: 'notif-1',
      userId: 'usr-citizen-1',
      titleEn: 'Record Approved & QR Enabled',
      titleTa: 'ஆவணம் அங்கீகரிக்கப்பட்டு QR குறியீடு உருவாக்கப்பட்டது',
      messageEn: 'Survey 142/2A (Selaiyur) has been approved in DigiBhoomi prototype verification.',
      messageTa: 'சர்வே எண் 142/2A (சேலையூர்) டிஜிபூமி முன்மாதிரி சரிபார்ப்பில் அங்கீகரிக்கப்பட்டது.',
      read: false,
      createdAt: '2026-11-30T11:21:00.000Z',
      relatedRecordId: 'rec-tn-101',
    },
    {
      id: 'notif-2',
      userId: 'usr-citizen-1',
      titleEn: 'Clarification Requested for Survey 311/4',
      titleTa: 'சர்வே எண் 311/4-க்கு விளக்கம் கோரப்பட்டுள்ளது',
      messageEn: 'Officer requested an updated FMB sketch due to classification conflict.',
      messageTa: 'நில வகைப்பாடு முரண்பாடு காரணமாக FMB வரைபடம் சமர்ப்பிக்க அதிகாரி கோரியுள்ளார்.',
      read: false,
      createdAt: '2026-12-02T14:01:00.000Z',
      relatedRecordId: 'rec-tn-105',
    },
  ];

  const audit_logs: AuditLogEntry[] = [
    {
      id: 'aud-1',
      actorUserId: 'usr-officer-1',
      actorEmail: 'officer@digibhoomi.demo',
      actorRole: 'OFFICER',
      action: 'RECORD_APPROVED',
      targetType: 'land_records',
      targetId: 'rec-tn-101',
      details: 'Approved DBH-TN-2026-0101 after reviewing OCR extraction and demonstration A-Register.',
      timestamp: '2026-11-30T11:20:00.000Z',
    },
    {
      id: 'aud-2',
      actorUserId: 'usr-officer-1',
      actorEmail: 'officer@digibhoomi.demo',
      actorRole: 'OFFICER',
      action: 'CLARIFICATION_REQUESTED',
      targetType: 'land_records',
      targetId: 'rec-tn-105',
      details: 'Flagged DBH-TN-2026-0105 for FMB clarification.',
      timestamp: '2026-12-02T14:00:00.000Z',
    },
  ];

  return {
    adminClaimedHash: null,
    adminClaimedSalt: null,
    users,
    land_data_sources,
    land_classifications,
    land_records,
    land_documents,
    land_valuations,
    ownership_history,
    verification_requests,
    verification_history,
    notifications,
    audit_logs,
    chatbot_conversations: [],
  };
}

let cachedState: DatabaseState | null = null;

export function getDb(): DatabaseState {
  if (cachedState) return cachedState;
  try {
    if (fs.existsSync(DB_FILE)) {
      const raw = fs.readFileSync(DB_FILE, 'utf-8');
      cachedState = JSON.parse(raw) as DatabaseState;
      return cachedState;
    }
  } catch {
    // Fall back to fresh initial state if temp file is unreadable
  }
  cachedState = createInitialState();
  saveDb();
  return cachedState;
}

export function saveDb(): void {
  if (!cachedState) return;
  const dir = path.dirname(DB_FILE);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  fs.writeFileSync(DB_FILE, JSON.stringify(cachedState, null, 2), 'utf-8');
}

export function appendAuditLog(entry: Omit<AuditLogEntry, 'id' | 'timestamp'>): void {
  const db = getDb();
  db.audit_logs.unshift({
    ...entry,
    id: `aud-${crypto.randomUUID().slice(0, 8)}`,
    timestamp: new Date().toISOString(),
  });
  if (db.audit_logs.length > 250) {
    db.audit_logs = db.audit_logs.slice(0, 250);
  }
  saveDb();
}
