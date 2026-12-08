import crypto from 'node:crypto';
import type {
  LandRecord,
  OcrExtractionResult,
  ValidationIndicator,
  ValidationReport,
} from '../types/digibhoomi.ts';

function normalizeText(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, '').trim();
}

export function runIntelligentValidation(params: {
  record: LandRecord;
  allRecords: LandRecord[];
  ocr?: OcrExtractionResult;
}): ValidationReport {
  const { record, allRecords, ocr } = params;
  const indicators: ValidationIndicator[] = [];

  // 1. Duplicate Survey Record Detection (Indicator only — never proof of fraud)
  const potentialDuplicates = allRecords.filter(
    (other) =>
      other.id !== record.id &&
      normalizeText(other.district) === normalizeText(record.district) &&
      normalizeText(other.taluk) === normalizeText(record.taluk) &&
      normalizeText(other.village) === normalizeText(record.village) &&
      normalizeText(other.surveyNumber) === normalizeText(record.surveyNumber) &&
      normalizeText(other.subdivisionNumber) === normalizeText(record.subdivisionNumber)
  );

  if (potentialDuplicates.length > 0) {
    indicators.push({
      id: `ind-${crypto.randomUUID().slice(0, 6)}`,
      field: 'surveyNumber',
      category: 'DUPLICATE_SURVEY',
      severity: 'HIGH',
      enteredValue: `${record.village} · Survey ${record.surveyNumber}/${record.subdivisionNumber}`,
      comparedValue: potentialDuplicates.map((d) => d.recordCode).join(', '),
      messageEn:
        'Potential Duplicate Survey Indicator: Another record exists with matching District, Taluk, Village, Survey, and Subdivision numbers. Matching survey numbers alone do not prove duplicate ownership or fraud; officer verification is required.',
      messageTa:
        'சாத்தியமான நகல் சர்வே எண் அறிகுறி: இதே மாவட்டம், வட்டம், கிராமம், சர்வே மற்றும் உட்பிரிவு எண்ணில் மற்றொரு பதிவு உள்ளது. இது மோசடிக்கான ஆதாரமல்ல; அதிகாரியின் சரிபார்ப்பு தேவை.',
    });
  }

  // 2. OCR vs Manual Entry Mismatch Detection
  if (ocr) {
    if (ocr.documentQuality === 'BLURRY' || ocr.documentQuality === 'UNREADABLE' || ocr.documentQuality === 'PARTIAL') {
      indicators.push({
        id: `ind-${crypto.randomUUID().slice(0, 6)}`,
        field: 'documentQuality',
        category: 'QUALITY',
        severity: ocr.documentQuality === 'UNREADABLE' ? 'HIGH' : 'MEDIUM',
        enteredValue: 'Uploaded Document',
        comparedValue: ocr.documentQuality,
        messageEn: `Document Quality Indicator (${ocr.documentQuality}): ${ocr.qualityNotes}`,
        messageTa: `ஆவணத் தரம் (${ocr.documentQuality}): ${ocr.qualityNotes}`,
      });
    }

    const stringChecks: Array<{
      field: string;
      labelEn: string;
      labelTa: string;
      entered: string;
      extracted: string;
      severity: ValidationIndicator['severity'];
    }> = [
      {
        field: 'ownerName',
        labelEn: 'Owner Name',
        labelTa: 'உரிமையாளர் பெயர்',
        entered: record.ownerName,
        extracted: ocr.ownerName,
        severity: 'HIGH',
      },
      {
        field: 'fathersName',
        labelEn: "Father's Name",
        labelTa: 'தந்தை பெயர்',
        entered: record.fathersName,
        extracted: ocr.fathersName,
        severity: 'MEDIUM',
      },
      {
        field: 'surveyNumber',
        labelEn: 'Survey Number',
        labelTa: 'சர்வே எண்',
        entered: record.surveyNumber,
        extracted: ocr.surveyNumber,
        severity: 'HIGH',
      },
      {
        field: 'subdivisionNumber',
        labelEn: 'Subdivision Number',
        labelTa: 'உட்பிரிவு எண்',
        entered: record.subdivisionNumber,
        extracted: ocr.subdivisionNumber,
        severity: 'MEDIUM',
      },
      {
        field: 'documentNumber',
        labelEn: 'Document Number',
        labelTa: 'பத்திர எண்',
        entered: record.documentNumber,
        extracted: ocr.documentNumber,
        severity: 'HIGH',
      },
      {
        field: 'registrationDate',
        labelEn: 'Registration Date',
        labelTa: 'பதிவு தேதி',
        entered: record.registrationDate,
        extracted: ocr.registrationDate,
        severity: 'MEDIUM',
      },
    ];

    for (const check of stringChecks) {
      if (!check.extracted) continue;
      const a = normalizeText(check.entered);
      const b = normalizeText(check.extracted);
      if (a && b && a !== b && !a.includes(b) && !b.includes(a)) {
        indicators.push({
          id: `ind-${crypto.randomUUID().slice(0, 6)}`,
          field: check.field,
          category: 'MISMATCH',
          severity: check.severity,
          enteredValue: check.entered,
          comparedValue: check.extracted,
          messageEn: `${check.labelEn} mismatch detected between submitted form ("${check.entered}") and OCR extraction ("${check.extracted}").`,
          messageTa: `${check.labelTa} விவரம் சமர்ப்பிக்கப்பட்ட படிவத்திற்கும் OCR வாசிப்பிற்கும் இடையே வேறுபடுகிறது.`,
        });
      }
    }

    if (ocr.landAreaSqFt !== null && ocr.landAreaSqFt > 0 && record.landAreaSqFt > 0) {
      const diffRatio = Math.abs(record.landAreaSqFt - ocr.landAreaSqFt) / record.landAreaSqFt;
      if (diffRatio > 0.03) {
        indicators.push({
          id: `ind-${crypto.randomUUID().slice(0, 6)}`,
          field: 'landAreaSqFt',
          category: 'MISMATCH',
          severity: diffRatio > 0.15 ? 'HIGH' : 'MEDIUM',
          enteredValue: `${record.landAreaSqFt} sq.ft`,
          comparedValue: `${ocr.landAreaSqFt} sq.ft`,
          messageEn: `Land area differs by ${(diffRatio * 100).toFixed(1)}% compared to OCR reading.`,
          messageTa: `நிலத்தின் பரப்பளவு OCR வாசிப்பிலிருந்து ${(diffRatio * 100).toFixed(1)}% வேறுபடுகிறது.`,
        });
      }
    }
  } else {
    indicators.push({
      id: `ind-${crypto.randomUUID().slice(0, 6)}`,
      field: 'documents',
      category: 'MISSING_DATA',
      severity: 'INFO',
      enteredValue: 'No OCR scan run yet',
      comparedValue: 'Pending OCR',
      messageEn: 'Upload a land document and run OCR extraction to enable automated comparison.',
      messageTa: 'தானியங்கி ஒப்பீட்டிற்கு நில ஆவணத்தைப் பதிவேற்றி OCR பரிசோதனையை இயக்கவும்.',
    });
  }

  const mismatchCount = indicators.filter((i) => i.category === 'MISMATCH').length;
  const hasHigh = indicators.some((i) => i.severity === 'HIGH');
  const overallIndicator: ValidationReport['overallIndicator'] = hasHigh
    ? 'CONFLICTS_FOUND'
    : indicators.some((i) => i.severity === 'MEDIUM')
      ? 'REVIEW_NEEDED'
      : 'CONSISTENT';

  return {
    checkedAt: new Date().toISOString(),
    overallIndicator,
    duplicateCount: potentialDuplicates.length,
    mismatchCount,
    indicators,
    disclaimer:
      'All automated validation findings are review indicators for authorized Government Officers and never constitute legal conclusions.',
  };
}
