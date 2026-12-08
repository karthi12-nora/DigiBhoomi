import { Bot, Mic, Send, Volume2, X } from 'lucide-react';
import { useState } from 'react';
import { api } from '../lib/api.ts';
import type { Language } from '../types/digibhoomi.ts';

interface BhoomiBotDrawerProps {
  open: boolean;
  language: Language;
  onClose: () => void;
}

interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
}

export function BhoomiBotDrawer({ open, language, onClose }: BhoomiBotDrawerProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      text:
        language === 'ta'
          ? 'வணக்கம்! நான் பூமிபாட் (BhoomiBot). பட்டா, சிட்டா, சர்வே எண் தேடல், ஆவணப் பதிவேற்றம் அல்லது QR சரிபார்ப்பு பற்றி என்னிடம் கேளுங்கள். (குறிப்பு: இது AI வழிகாட்டல் மட்டுமே; சட்டப்பூர்வ உறுதிப்படுத்தலுக்கு அதிகாரியை அணுகவும்.)'
          : 'Hello! I am BhoomiBot. Ask me about Patta, Chitta, A-Register, Poramboke categories, land registration steps, validation alerts, or QR verification. (Note: Responses are AI-generated guidance and require official confirmation.)',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);

  if (!open) return null;

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;

    const nextHistory = [...messages, { role: 'user' as const, text: trimmed }];
    setMessages(nextHistory);
    setInput('');
    setLoading(true);

    try {
      const res = await api.chatBhoomiBot({
        message: trimmed,
        language,
        history: messages,
      });
      setMessages([...nextHistory, { role: 'assistant', text: res.reply }]);
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : 'Unable to reach BhoomiBot.';
      setMessages([
        ...nextHistory,
        {
          role: 'assistant',
          text: `Service Notice: ${errMsg}`,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleVoiceInput = () => {
    const SpeechRecognitionCtor =
      (window as unknown as { SpeechRecognition?: new () => unknown; webkitSpeechRecognition?: new () => unknown })
        .SpeechRecognition ??
      (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;

    if (!SpeechRecognitionCtor) {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: 'Voice input is not supported in this browser. Please type your question.' },
      ]);
      return;
    }

    interface RecognitionInstance {
      lang: string;
      interimResults: boolean;
      onresult: (event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
      onerror: () => void;
      onend: () => void;
      start: () => void;
    }

    const recognition = new SpeechRecognitionCtor() as RecognitionInstance;
    recognition.lang = language === 'ta' ? 'ta-IN' : 'en-IN';
    recognition.interimResults = false;
    setListening(true);
    recognition.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript ?? '';
      if (transcript) {
        setInput(transcript);
      }
    };
    recognition.onerror = () => setListening(false);
    recognition.onend = () => setListening(false);
    recognition.start();
  };

  const speakText = (text: string) => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = language === 'ta' ? 'ta-IN' : 'en-IN';
    window.speechSynthesis.speak(utterance);
  };

  const quickPrompts =
    language === 'ta'
      ? [
          'பட்டா மற்றும் சிட்டா என்றால் என்ன?',
          'வழிகாட்டி மதிப்புக்கும் சந்தை மதிப்புக்கும் என்ன வேறுபாடு?',
          'புதிய நிலப் பதிவுக்கு என்ன ஆவணங்கள் தேவை?',
        ]
      : [
          'What is the difference between Patta, Chitta, and A-Register?',
          'How is Guideline Value different from Estimated Market Value?',
          'Why does Poramboke classification differ by sub-category?',
        ];

  return (
    <aside
      aria-label="BhoomiBot AI Assistant"
      className="fixed bottom-4 right-4 z-50 w-[min(420px,calc(100vw-2rem))] h-[540px] max-h-[82vh] bg-white border border-slate-300 rounded-lg shadow-2xl flex flex-col overflow-hidden no-print"
    >
      <div className="px-4 py-3 bg-emerald-950 text-white flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Bot className="w-5 h-5 text-emerald-300" />
          <div>
            <div className="text-sm font-bold leading-tight">BhoomiBot</div>
            <div className="text-[11px] text-emerald-200">
              {language === 'ta' ? 'தமிழ் & English AI வழிகாட்டி' : 'Bilingual Land Record Guide'}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close BhoomiBot"
          className="p-1 text-emerald-200 hover:text-white rounded"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50">
        {messages.map((m, idx) => (
          <div key={idx} className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}>
            <div
              className={`max-w-[88%] px-3.5 py-2.5 rounded-lg text-xs leading-relaxed whitespace-pre-wrap ${
                m.role === 'user'
                  ? 'bg-emerald-900 text-white'
                  : 'bg-white border border-slate-200 text-slate-800'
              }`}
            >
              {m.text}
            </div>
            {m.role === 'assistant' && (
              <button
                type="button"
                onClick={() => speakText(m.text)}
                className="mt-1 inline-flex items-center gap-1 text-[11px] text-slate-500 hover:text-emerald-900"
              >
                <Volume2 className="w-3 h-3" />
                {language === 'ta' ? 'கேட்கவும்' : 'Listen'}
              </button>
            )}
          </div>
        ))}
        {loading && (
          <div className="text-xs text-slate-500 italic">
            {language === 'ta' ? 'பூமிபாட் பதில் தயாரிக்கிறது...' : 'BhoomiBot is thinking...'}
          </div>
        )}
      </div>

      <div className="px-3 py-2 bg-white border-t border-slate-200 flex gap-1.5 overflow-x-auto">
        {quickPrompts.map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => void sendMessage(q)}
            className="text-[11px] px-2.5 py-1 bg-slate-100 hover:bg-emerald-50 text-slate-700 hover:text-emerald-950 rounded border border-slate-200 whitespace-nowrap shrink-0"
          >
            {q}
          </button>
        ))}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void sendMessage(input);
        }}
        className="p-3 bg-white border-t border-slate-200 flex items-center gap-2"
      >
        <button
          type="button"
          onClick={handleVoiceInput}
          aria-label="Voice input"
          className={`p-2 rounded-md border transition-colors ${
            listening
              ? 'bg-red-50 border-red-300 text-red-700'
              : 'bg-slate-50 border-slate-200 text-slate-600 hover:text-slate-900'
          }`}
        >
          <Mic className="w-4 h-4" />
        </button>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={language === 'ta' ? 'உங்கள் கேள்வியை இங்கே தட்டச்சு செய்க...' : 'Ask about Patta, OCR, QR, valuation...'}
          className="flex-1 px-3 py-2 text-xs border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-700"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          aria-label="Send message"
          className="p-2 bg-emerald-900 text-white rounded-md hover:bg-emerald-800 disabled:opacity-50"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </aside>
  );
}
