import { GoogleGenAI, Type } from '@google/genai';
import type { Language, OcrExtractionResult } from '../types/digibhoomi.ts';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey.trim() === '' || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY is not configured in Settings > Secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export async function extractDocumentWithGemini(params: {
  base64Data?: string;
  mimeType?: string;
  documentText?: string;
  fileName: string;
}): Promise<OcrExtractionResult> {
  const ai = getGeminiClient();

  const instruction = [
    'You are an OCR and document quality analyzer for DigiBhoomi, a Tamil Nadu land record digitalization prototype.',
    'Extract structured land deed / Patta / Chitta fields from the provided image or text.',
    'If a field is unreadable or absent, return an empty string "" (or null for landAreaSqFt). Never invent missing values.',
    'Evaluate documentQuality strictly as CLEAR, BLURRY, PARTIAL, or UNREADABLE.',
  ].join(' ');

  const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];
  if (params.base64Data && params.mimeType) {
    parts.push({
      inlineData: {
        mimeType: params.mimeType,
        data: params.base64Data,
      },
    });
  }
  parts.push({
    text: params.documentText
      ? `File: ${params.fileName}\nDocument Text Content:\n${params.documentText}`
      : `File: ${params.fileName}\nPerform OCR extraction and quality check on this uploaded land document.`,
  });

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: { parts },
    config: {
      systemInstruction: instruction,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          ownerName: { type: Type.STRING },
          fathersName: { type: Type.STRING },
          surveyNumber: { type: Type.STRING },
          subdivisionNumber: { type: Type.STRING },
          district: { type: Type.STRING },
          taluk: { type: Type.STRING },
          village: { type: Type.STRING },
          landAreaSqFt: { type: Type.NUMBER, nullable: true },
          documentNumber: { type: Type.STRING },
          registrationDate: { type: Type.STRING },
          landType: { type: Type.STRING },
          documentQuality: { type: Type.STRING },
          qualityNotes: { type: Type.STRING },
          rawExtractedSummary: { type: Type.STRING },
        },
      },
    },
  });

  const rawJson = (response.text ?? '{}').trim();
  const parsed = JSON.parse(rawJson) as Partial<OcrExtractionResult>;

  const validQualities = ['CLEAR', 'BLURRY', 'PARTIAL', 'UNREADABLE'] as const;
  const quality = validQualities.includes(parsed.documentQuality as (typeof validQualities)[number])
    ? (parsed.documentQuality as OcrExtractionResult['documentQuality'])
    : 'PARTIAL';

  return {
    ownerName: parsed.ownerName ?? '',
    fathersName: parsed.fathersName ?? '',
    surveyNumber: parsed.surveyNumber ?? '',
    subdivisionNumber: parsed.subdivisionNumber ?? '',
    district: parsed.district ?? '',
    taluk: parsed.taluk ?? '',
    village: parsed.village ?? '',
    landAreaSqFt: typeof parsed.landAreaSqFt === 'number' && !Number.isNaN(parsed.landAreaSqFt) ? parsed.landAreaSqFt : null,
    documentNumber: parsed.documentNumber ?? '',
    registrationDate: parsed.registrationDate ?? '',
    landType: parsed.landType ?? '',
    documentQuality: quality,
    qualityNotes: parsed.qualityNotes ?? 'OCR extraction completed.',
    rawExtractedSummary: parsed.rawExtractedSummary ?? '',
    extractedAt: new Date().toISOString(),
  };
}

export async function chatWithBhoomiBot(params: {
  message: string;
  language: Language;
  history: Array<{ role: 'user' | 'assistant'; text: string }>;
  userRole: string;
}): Promise<string> {
  const ai = getGeminiClient();

  const systemInstruction = `
You are BhoomiBot, the bilingual AI Assistant for DigiBhoomi ("Transforming Land Records into Digital Trust").
Active UI language: ${params.language === 'ta' ? 'Tamil (தமிழ்)' : 'English'}.
User role: ${params.userRole}.

Core duties:
1. Respond primarily in ${params.language === 'ta' ? 'clear, simple Tamil (தமிழ்) with English land terms in brackets where helpful' : 'clear, beginner-friendly English (and include Tamil term names when explaining Tamil Nadu revenue concepts)'}.
2. Explain land terminology clearly: Patta (பட்டா), Chitta (சிட்டா), A-Register (அ-பதிவேடு), FMB (புல வரைபடம் / Field Measurement Book), TSLR (நகர நில அளவைப் பதிவேடு), Poramboke (புறம்போக்கு - noting each sub-category like Oorani, Natham, Meichal has distinct legal rules), Guideline Value vs Estimated Market Value, Encumbrance Certificate (EC / வில்லங்கச் சான்று).
3. Guide citizens through DigiBhoomi navigation: Land Search, GIS Map, Land Registration, Document Upload, OCR Validation Alerts, Application Tracking, QR Verification, and Officer support.

Strict safety & prototype boundaries:
- NEVER expose or claim access to private land records of other users or live government servers.
- NEVER make legal ownership determinations or declare a title legally valid.
- NEVER claim an application can be auto-approved by AI; only authorized Government Officers review and approve applications.
- Always end with a concise 1-line note reminding the user that this answer is AI-generated guidance and requires official verification.
`.trim();

  const recentHistory = params.history.slice(-8).map((item) => ({
    role: item.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: item.text }],
  }));

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: [
      ...recentHistory,
      { role: 'user', parts: [{ text: params.message }] },
    ],
    config: {
      systemInstruction,
    },
  });

  return (response.text ?? '').trim();
}
