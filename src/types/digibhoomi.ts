export type Language = 'en' | 'ta';

export type UserRole = 'CITIZEN' | 'OFFICER' | 'ADMIN';

export type LandClassificationCategory =
  | 'PRIVATE_PATTA'
  | 'GOVERNMENT_LAND'
  | 'PORAMBOKE_LAND'
  | 'OTHER_RECORDED'
  | 'CLASSIFICATION_NOT_AVAILABLE'
  | 'VERIFICATION_REQUIRED';

export type SourceStatus =
  | 'OFFICIAL_SOURCE_VERIFIED'
  | 'OFFICIAL_DATA_RETRIEVED_PENDING'
  | 'DEMONSTRATION_DATA'
  | 'USER_SUBMITTED'
  | 'DATA_UNAVAILABLE'
  | 'CONFLICTING_INFORMATION';

export type VerificationStatus =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'UNDER_REVIEW'
  | 'CLARIFICATION_REQUIRED'
  | 'APPROVED'
  | 'REJECTED';

export interface PublicUser {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  role: UserRole;
  district: string;
  active: boolean;
  createdAt: string;
}

export interface OcrExtractionResult {
  ownerName: string;
  fathersName: string;
  surveyNumber: string;
  subdivisionNumber: string;
  district: string;
  taluk: string;
  village: string;
  landAreaSqFt: number | null;
  documentNumber: string;
  registrationDate: string;
  landType: string;
  documentQuality: 'CLEAR' | 'BLURRY' | 'PARTIAL' | 'UNREADABLE';
  qualityNotes: string;
  rawExtractedSummary: string;
  extractedAt: string;
}

export interface ValidationIndicator {
  id: string;
  field: string;
  category: 'MISMATCH' | 'DUPLICATE_SURVEY' | 'QUALITY' | 'MISSING_DATA' | 'SOURCE_CONFLICT';
  severity: 'HIGH' | 'MEDIUM' | 'LOW' | 'INFO';
  enteredValue: string;
  comparedValue: string;
  messageEn: string;
  messageTa: string;
}

export interface ValidationReport {
  checkedAt: string;
  overallIndicator: 'CONSISTENT' | 'REVIEW_NEEDED' | 'CONFLICTS_FOUND';
  duplicateCount: number;
  mismatchCount: number;
  indicators: ValidationIndicator[];
  disclaimer: string;
}

export interface LandDocument {
  id: string;
  landRecordId: string;
  fileName: string;
  mimeType: string;
  fileSizeBytes: number;
  documentType: 'PATTA' | 'SALE_DEED' | 'CHITTA' | 'FMB_SKETCH' | 'ENCUMBRANCE_CERT' | 'OTHER';
  uploadedByUserId: string;
  uploadedAt: string;
  previewDataUrl?: string;
  ocrResult?: OcrExtractionResult;
}

export interface OwnershipHistoryEntry {
  id: string;
  landRecordId: string;
  ownerName: string;
  transactionType: string;
  documentNumber: string;
  eventDate: string;
  sourceName: string;
  sourceStatus: SourceStatus;
}

export interface LandValuation {
  id: string;
  landRecordId: string;
  guidelineAvailable: boolean;
  guidelineValuePerUnit: number | null;
  guidelineUnit: 'SQ_FT' | 'SQ_M';
  guidelineClassification: string;
  guidelineSource: string;
  guidelineUpdatedDate: string;
  estimatedMarketRatePerSqFt: number | null;
  valuationMethodNote: string;
  marketDataUpdatedDate: string;
}

export interface LandRecord {
  id: string;
  recordCode: string;
  submittedByUserId: string;
  ownerName: string;
  fathersName: string;
  state: string;
  district: string;
  taluk: string;
  village: string;
  surveyNumber: string;
  subdivisionNumber: string;
  landAreaSqFt: number;
  landType: 'Wet (Nanjai)' | 'Dry (Punjai)' | 'Residential (Natham / Urban)' | 'Commercial' | 'Government / Public';
  classificationCategory: LandClassificationCategory;
  recordedClassificationLabel: string;
  recordedClassificationLabelTa: string;
  documentNumber: string;
  registrationDate: string;
  verificationStatus: VerificationStatus;
  sourceStatus: SourceStatus;
  dataSourceId: string;
  latitude: number;
  longitude: number;
  polygonCoords: [number, number][];
  warnings: string[];
  validationReport?: ValidationReport;
  verifiedByOfficerId?: string;
  verifiedAt?: string;
  qrActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface LandDataSource {
  id: string;
  name: string;
  authority: string;
  integrationMode: 'DEMONSTRATION_MODE' | 'OFFICIAL_REFERENCE_LINK';
  officialPortalUrl: string;
  lastSyncedAt: string;
  notes: string;
}

export interface VerificationHistoryEntry {
  id: string;
  landRecordId: string;
  officerId: string;
  officerName: string;
  action: VerificationStatus;
  remarks: string;
  timestamp: string;
}

export interface NotificationItem {
  id: string;
  userId: string;
  titleEn: string;
  titleTa: string;
  messageEn: string;
  messageTa: string;
  read: boolean;
  createdAt: string;
  relatedRecordId?: string;
}

export interface AuditLogEntry {
  id: string;
  actorUserId: string;
  actorEmail: string;
  actorRole: UserRole | 'PUBLIC';
  action: string;
  targetType: string;
  targetId: string;
  details: string;
  timestamp: string;
}

export interface LandRecordDetailResponse {
  record: LandRecord;
  dataSource: LandDataSource | null;
  valuation: LandValuation | null;
  ownershipHistory: OwnershipHistoryEntry[];
  documents: LandDocument[];
  verificationHistory: VerificationHistoryEntry[];
  privacyRedacted: boolean;
}

export interface PublicQrVerificationResult {
  valid: boolean;
  statusMessageEn: string;
  statusMessageTa: string;
  recordCode: string;
  surveyNumber: string;
  subdivisionNumber: string;
  locationSummary: string;
  recordedClassification: string;
  verificationStatus: VerificationStatus;
  sourceStatus: SourceStatus;
  verifiedAt: string | null;
  lastUpdatedAt: string;
  disclaimerEn: string;
  disclaimerTa: string;
}
