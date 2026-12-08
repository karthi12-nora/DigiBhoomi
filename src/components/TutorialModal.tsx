import { ChevronLeft, ChevronRight, HelpCircle, X } from 'lucide-react';
import { useState } from 'react';
import { TRANSLATIONS } from '../i18n/translations.ts';
import type { Language } from '../types/digibhoomi.ts';

interface TutorialModalProps {
  open: boolean;
  language: Language;
  onClose: () => void;
}

export function TutorialModal({ open, language, onClose }: TutorialModalProps) {
  const t = TRANSLATIONS[language];
  const [stepIndex, setStepIndex] = useState(0);

  if (!open) return null;

  const steps = t.tutorialSteps;
  const current = steps[stepIndex];

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 no-print">
      <div className="bg-white border border-slate-200 rounded-lg w-full max-w-lg overflow-hidden shadow-xl">
        <div className="px-6 py-4 bg-emerald-950 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <HelpCircle className="w-4 h-4 text-emerald-300" />
            <span className="text-sm font-bold">
              {language === 'ta' ? 'டிஜிபூமி வழிகாட்டிப் பயிற்சி' : 'DigiBhoomi Guided Tutorial'}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Skip tutorial"
            className="p-1 text-emerald-200 hover:text-white rounded"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div className="flex items-center justify-between text-xs font-mono text-slate-500">
            <span>
              Step {stepIndex + 1} / {steps.length}
            </span>
            <div className="flex gap-1">
              {steps.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setStepIndex(i)}
                  aria-label={`Go to tutorial step ${i + 1}`}
                  className={`h-1.5 w-5 rounded-sm transition-colors ${
                    i === stepIndex ? 'bg-emerald-800' : i < stepIndex ? 'bg-emerald-300' : 'bg-slate-200'
                  }`}
                />
              ))}
            </div>
          </div>

          <h3 className="text-lg font-bold text-slate-900">{current.title}</h3>
          <p className="text-sm text-slate-700 leading-relaxed">{current.body}</p>
        </div>

        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            className="text-xs font-medium text-slate-600 hover:text-slate-900"
          >
            {language === 'ta' ? 'தவிர் (Skip)' : 'Skip Tutorial'}
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={stepIndex === 0}
              onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-100 disabled:opacity-40"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              {language === 'ta' ? 'முந்தையது' : 'Previous'}
            </button>

            {stepIndex < steps.length - 1 ? (
              <button
                type="button"
                onClick={() => setStepIndex((i) => Math.min(steps.length - 1, i + 1))}
                className="inline-flex items-center gap-1 px-4 py-1.5 text-xs font-semibold text-white bg-emerald-900 rounded-md hover:bg-emerald-800"
              >
                {language === 'ta' ? 'அடுத்து' : 'Next'}
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setStepIndex(0);
                  onClose();
                }}
                className="px-4 py-1.5 text-xs font-semibold text-white bg-emerald-900 rounded-md hover:bg-emerald-800"
              >
                {language === 'ta' ? 'நிறைவு செய்க' : 'Finish'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
