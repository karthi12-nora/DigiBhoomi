import { BookOpen, ExternalLink, HelpCircle, PlayCircle, ShieldAlert } from 'lucide-react';
import type { Language } from '../types/digibhoomi.ts';

interface HelpCentreViewProps {
  language: Language;
  onReplayTutorial: () => void;
  onOpenBot: () => void;
}

export function HelpCentreView({ language, onReplayTutorial, onOpenBot }: HelpCentreViewProps) {
  const glossary = [
    {
      termEn: 'Patta (பட்டா)',
      descEn: 'A revenue record issued by the Taluk office indicating recorded ownership of a private land parcel.',
      descTa: 'ஒரு தனியார் நிலத்தின் பதிவு செய்யப்பட்ட உரிமையாளரைக் குறிக்கும் வருவாய்த் துறை ஆவணம்.',
    },
    {
      termEn: 'Chitta & A-Register (சிட்டா & அ-பதிவேடு)',
      descEn: 'Chitta classifies land as Wet (Nanjai) or Dry (Punjai) with area details; A-Register lists survey-wise village classifications including Government and Poramboke lands.',
      descTa: 'சிட்டா நிலத்தின் நஞ்சை/புஞ்சை தன்மையைக் குறிக்கும்; அ-பதிவேடு கிராமத்தின் அனைத்து சர்வே எண்களின் வகைப்பாட்டையும் கொண்டிருக்கும்.',
    },
    {
      termEn: 'FMB & TSLR (புல வரைபடம் & நகர நில அளவை)',
      descEn: 'Field Measurement Book (FMB) holds exact survey boundary measurements in rural areas; TSLR is used in Town/Municipal limits.',
      descTa: 'கிராமப் பகுதிகளின் துல்லிய அளவுகளை FMB-யும், நகரப் பகுதிகளின் விவரங்களை TSLR-ம் கொண்டிருக்கும்.',
    },
    {
      termEn: 'Poramboke Classifications (புறம்போக்கு நில வகைகள்)',
      descEn: 'Poramboke entries vary legally by exact category (e.g., Oorani/Waterbody, Meichal/Grazing, Grama Natham). Never assume identical legal status across categories.',
      descTa: 'ஊரணி, மேய்ச்சல் தரை, நத்தம் போன்ற ஒவ்வொரு புறம்போக்கு வகைக்கும் சட்ட விதிகள் வேறுபடும்.',
    },
    {
      termEn: 'Guideline Value vs. Estimated Market Value',
      descEn: 'Guideline Value is the official minimum floor used for stamp duty registration. Estimated Market Value is an indicative calculation (Area × Unit Rate) and never a binding appraisal.',
      descTa: 'வழிகாட்டி மதிப்பு பத்திரப் பதிவிற்கான அரசு குறைந்தபட்ச மதிப்பு; சந்தை மதிப்பு என்பது தோராயக் கணக்கீடு மட்டுமே.',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-lg p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {language === 'ta' ? 'உதவி மையம் & நில ஆவண வழிகாட்டி' : 'Help Centre & Land Record Guide'}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {language === 'ta'
              ? 'தமிழ்நாடு நிலப் பதிவுச் சொற்கள், சரிபார்ப்பு விதிகள் மற்றும் முன்மாதிரி வரம்புகள்.'
              : 'Plain-language explanations of Tamil Nadu land terminology, validation indicators, and prototype boundaries.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onReplayTutorial}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-md hover:bg-emerald-100"
          >
            <PlayCircle className="w-4 h-4" />
            {language === 'ta' ? 'பயிற்சியை மீண்டும் காண்க' : 'Replay 9-Step Tutorial'}
          </button>
          <button
            type="button"
            onClick={onOpenBot}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-emerald-900 rounded-md hover:bg-emerald-800"
          >
            <HelpCircle className="w-4 h-4" />
            {language === 'ta' ? 'பூமிபாட் AI-யிடம் கேளுங்கள்' : 'Ask BhoomiBot AI'}
          </button>
        </div>
      </div>

      {/* Prototype Limitations Banner */}
      <div className="bg-amber-50 border border-amber-200 rounded-lg p-5 flex items-start gap-3">
        <ShieldAlert className="w-5 h-5 text-amber-800 shrink-0 mt-0.5" />
        <div className="text-xs text-amber-950 space-y-1 leading-relaxed">
          <div className="font-bold">Important Prototype & Official Verification Notice</div>
          <p>
            DigiBhoomi is an educational and workflow prototype. Direct real-time connections to Tamil Nadu e-Services (Patta/Chitta/A-Register) and TNREGINET are not active in this sandbox. Sample records, indicative GIS boundaries, OCR extractions, and AI explanations assist review and never constitute legal ownership proof.
          </p>
          <div className="pt-1 flex flex-wrap gap-4">
            <a
              href="https://eservices.tn.gov.in/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-emerald-900 underline"
            >
              TN e-Services Land Records <ExternalLink className="w-3 h-3" />
            </a>
            <a
              href="https://tnreginet.gov.in/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-emerald-900 underline"
            >
              TNREGINET Guideline Value <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>
      </div>

      {/* Glossary Cards */}
      <div className="bg-white border border-slate-200 rounded-lg p-6">
        <h2 className="text-base font-bold text-slate-900 flex items-center gap-2 mb-4">
          <BookOpen className="w-4 h-4 text-emerald-800" />
          {language === 'ta' ? 'முக்கிய நில ஆவணச் சொற்கள்' : 'Essential Land Record Terminology'}
        </h2>
        <div className="divide-y divide-slate-100">
          {glossary.map((item) => (
            <div key={item.termEn} className="py-4 first:pt-0 last:pb-0">
              <h3 className="text-sm font-semibold text-slate-900">{item.termEn}</h3>
              <p className="mt-1 text-xs text-slate-700 leading-relaxed">
                {language === 'ta' ? item.descTa : item.descEn}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
