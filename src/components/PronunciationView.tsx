import React, { useState } from 'react';
import { Mic, Volume2, Sparkles, RotateCw, Gauge } from 'lucide-react';
import { analyzePronunciation } from '../services/gemini';
import { isSpeechRecognitionSupported, listenOnce, speakText } from '../services/speech';

interface Props {
  apiKey: string;
  accent: 'en-US' | 'en-GB';
}

const PRACTICE_SENTENCES = [
  "I'd really appreciate it if you could double-check that.",
  'How have you been keeping yourself busy lately?',
  'Could you walk me through how this works?',
  "It's totally up to you, whatever works best.",
  'I think we are on the same page about the schedule.',
];

export const PronunciationView: React.FC<Props> = ({ apiKey, accent }) => {
  const [targetText, setTargetText] = useState(PRACTICE_SENTENCES[0]);
  const [listening, setListening] = useState(false);
  const [spoken, setSpoken] = useState('');
  const [feedback, setFeedback] = useState('');
  const [loadingAI, setLoadingAI] = useState(false);
  const [error, setError] = useState('');

  const supported = isSpeechRecognitionSupported();

  const handleRecord = async () => {
    setError('');
    setFeedback('');
    setSpoken('');
    setListening(true);
    try {
      const res = await listenOnce(accent);
      setSpoken(res.transcript);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Помилка запису');
    } finally {
      setListening(false);
    }
  };

  const handleAIFeedback = async () => {
    if (!spoken) return;
    setError('');
    setLoadingAI(true);
    try {
      const res = await analyzePronunciation(targetText, spoken, apiKey);
      setFeedback(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Помилка аналізу');
    } finally {
      setLoadingAI(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-white">Тренування вимови</h2>
        <p className="text-sm text-slate-400">
          Слухай носія, повторюй вголос та отримуй розбір від AI ({accent})
        </p>
      </div>

      {/* Quick Presets */}
      <div className="flex flex-wrap gap-2">
        {PRACTICE_SENTENCES.map((s, idx) => (
          <button
            key={idx}
            onClick={() => {
              setTargetText(s);
              setSpoken('');
              setFeedback('');
            }}
            className={`text-xs px-3 py-1.5 rounded-full border transition cursor-pointer ${
              targetText === s
                ? 'bg-indigo-600 border-indigo-500 text-white'
                : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            Фраза #{idx + 1}
          </button>
        ))}
      </div>

      {/* Main Practice Card */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5">
        <div className="space-y-2">
          <label className="text-xs uppercase tracking-wider text-slate-500 font-semibold">
            Фраза для тренування (можна редагувати)
          </label>
          <textarea
            rows={2}
            value={targetText}
            onChange={(e) => setTargetText(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl p-4 text-xl font-medium text-white focus:outline-none focus:border-indigo-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => speakText(targetText, accent, 0.95)}
            className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-white px-4 py-2.5 rounded-xl text-sm font-medium cursor-pointer"
          >
            <Volume2 className="w-4 h-4 text-indigo-400" />
            <span>Слухати (1.0x)</span>
          </button>
          <button
            onClick={() => speakText(targetText, accent, 0.7)}
            className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-white px-4 py-2.5 rounded-xl text-sm font-medium cursor-pointer"
          >
            <Gauge className="w-4 h-4 text-emerald-400" />
            <span>Повільно (0.7x)</span>
          </button>

          <button
            onClick={handleRecord}
            disabled={!supported || listening}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium transition cursor-pointer ml-auto ${
              listening
                ? 'bg-rose-600 text-white animate-pulse'
                : 'bg-indigo-600 hover:bg-indigo-500 text-white disabled:opacity-50'
            }`}
          >
            <Mic className="w-4 h-4" />
            <span>{listening ? 'Слухаю...' : 'Сказати в мікрофон'}</span>
          </button>
        </div>

        {!supported && (
          <p className="text-xs text-amber-400">
            Розпізнавання мовлення працює найкраще в Chrome / Edge.
          </p>
        )}

        {error && (
          <p className="text-sm text-rose-400 bg-rose-950/40 border border-rose-900/50 rounded-xl px-4 py-2">
            {error}
          </p>
        )}

        {spoken && (
          <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3">
            <div>
              <p className="text-xs uppercase text-slate-500 font-semibold">Що почув браузер:</p>
              <p className="text-lg text-emerald-400 font-medium mt-1">"{spoken}"</p>
            </div>
            <button
              onClick={handleAIFeedback}
              disabled={loadingAI}
              className="flex items-center gap-2 bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/40 px-4 py-2 rounded-xl text-sm font-medium cursor-pointer"
            >
              {loadingAI ? <RotateCw className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              <span>{loadingAI ? 'Аналізую...' : 'Розібрати вимову з AI'}</span>
            </button>
          </div>
        )}

        {feedback && (
          <div className="bg-indigo-950/30 border border-indigo-900/50 rounded-xl p-4 text-sm text-slate-200 whitespace-pre-line">
            {feedback}
          </div>
        )}
      </div>
    </div>
  );
};
