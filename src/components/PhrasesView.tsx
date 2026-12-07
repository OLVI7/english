import React, { useState } from 'react';
import { Volume2, Sparkles, MessageSquare, Check, Send, RotateCw } from 'lucide-react';
import { PhraseCategory, PhraseItem } from '../types';
import { chatRoleplay, generatePhrasesByTopic } from '../services/gemini';
import { speakText } from '../services/speech';

interface Props {
  phrases: PhraseItem[];
  apiKey: string;
  accent: 'en-US' | 'en-GB';
  onUpdatePhrases: (phrases: PhraseItem[]) => void;
}

const CATEGORIES: Array<{ id: PhraseCategory | 'all'; label: string }> = [
  { id: 'all', label: 'Усі' },
  { id: 'small-talk', label: 'Small Talk' },
  { id: 'daily-life', label: 'Побут' },
  { id: 'food-coffee', label: 'Кава і їжа' },
  { id: 'work', label: 'Робота' },
  { id: 'travel', label: 'Подорожі' },
  { id: 'emotions', label: 'Емоції' },
];

export const PhrasesView: React.FC<Props> = ({ phrases, apiKey, accent, onUpdatePhrases }) => {
  const [tab, setTab] = useState<'library' | 'roleplay'>('library');
  const [category, setCategory] = useState<PhraseCategory | 'all'>('all');
  const [topicInput, setTopicInput] = useState('');
  const [loadingAI, setLoadingAI] = useState(false);
  const [error, setError] = useState('');

  // Roleplay state
  const [scenario, setScenario] = useState('Ordering coffee and chatting with a friendly barista');
  const [chatInput, setChatInput] = useState('');
  const [messages, setMessages] = useState<Array<{ role: 'user' | 'assistant'; text: string; correction?: string }>>([
    { role: 'assistant', text: "Hey there! Welcome in. What can I get started for you today?" },
  ]);
  const [chatLoading, setChatLoading] = useState(false);

  const filtered = category === 'all' ? phrases : phrases.filter((p) => p.category === category);

  const toggleMastered = (id: string) => {
    onUpdatePhrases(phrases.map((p) => (p.id === id ? { ...p, mastered: !p.mastered } : p)));
  };

  const handleGeneratePhrases = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topicInput.trim()) return;
    setError('');
    setLoadingAI(true);
    try {
      const targetCat: PhraseCategory = category === 'all' ? 'daily-life' : category;
      const newItems = await generatePhrasesByTopic(topicInput.trim(), targetCat, apiKey);
      onUpdatePhrases([...newItems, ...phrases]);
      setTopicInput('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Помилка генерації фраз');
    } finally {
      setLoadingAI(false);
    }
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || chatLoading) return;
    const userMsg = { role: 'user' as const, text: chatInput.trim() };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setChatInput('');
    setChatLoading(true);
    setError('');

    try {
      const res = await chatRoleplay(nextHistory, scenario, apiKey);
      setMessages((prev) => {
        const updated = [...prev];
        if (res.correction && updated.length > 0) {
          updated[updated.length - 1] = { ...updated[updated.length - 1], correction: res.correction };
        }
        return [...updated, { role: 'assistant', text: res.reply }];
      });
      speakText(res.reply, accent);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Помилка AI-діалогу');
    } finally {
      setChatLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white">Живі фрази для життя</h2>
          <p className="text-sm text-slate-400">Природна розмовна англійська + AI-діалоги</p>
        </div>
        <div className="flex bg-slate-900 p-1 rounded-xl border border-slate-800">
          <button
            onClick={() => setTab('library')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition cursor-pointer ${
              tab === 'library' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            Бібліотека фраз
          </button>
          <button
            onClick={() => setTab('roleplay')}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition cursor-pointer ${
              tab === 'roleplay' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <MessageSquare className="w-4 h-4" />
            <span>AI-Діалог</span>
          </button>
        </div>
      </div>

      {error && <p className="text-sm text-rose-400 bg-rose-950/40 border border-rose-900/50 rounded-xl px-4 py-2">{error}</p>}

      {tab === 'library' ? (
        <>
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((c) => (
              <button
                key={c.id}
                onClick={() => setCategory(c.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition cursor-pointer ${
                  category === c.id
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-900 text-slate-400 border border-slate-800 hover:text-white'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>

          <form onSubmit={handleGeneratePhrases} className="flex gap-2">
            <input
              type="text"
              value={topicInput}
              onChange={(e) => setTopicInput(e.target.value)}
              placeholder="Згенерувати фрази на тему (напр. 'У лікаря' або 'В аеропорту')..."
              className="flex-1 min-w-0 bg-slate-900 border border-slate-800 rounded-xl px-3 sm:px-4 py-3 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
            />
            <button
              type="submit"
              disabled={loadingAI || !topicInput.trim()}
              className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white px-5 py-3 rounded-xl text-sm font-medium transition cursor-pointer"
            >
              {loadingAI ? <RotateCw className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              <span>{loadingAI ? 'Генерую...' : 'AI-фрази'}</span>
            </button>
          </form>

          <div className="grid gap-3">
            {filtered.map((item) => (
              <div
                key={item.id}
                className={`bg-slate-900 border rounded-2xl p-5 transition ${
                  item.mastered ? 'border-emerald-800/60 bg-emerald-950/10' : 'border-slate-800'
                }`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2">
                      <h3 className="text-lg font-semibold text-white">{item.phrase}</h3>
                      <button
                        onClick={() => speakText(item.phrase, accent)}
                        className="text-indigo-400 hover:text-indigo-300 cursor-pointer"
                        title="Прослухати"
                      >
                        <Volume2 className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-emerald-400 text-sm font-medium">{item.translation}</p>
                    <p className="text-slate-400 text-xs">{item.context}</p>
                    {item.naturalNote && (
                      <p className="text-indigo-300/90 text-xs bg-indigo-950/40 border border-indigo-900/40 rounded-lg px-3 py-1.5 inline-block mt-1">
                        💡 {item.naturalNote}
                      </p>
                    )}
                  </div>
                  <button
                    onClick={() => toggleMastered(item.id)}
                    className={`p-2 rounded-xl border transition cursor-pointer shrink-0 ${
                      item.mastered
                        ? 'bg-emerald-600 border-emerald-500 text-white'
                        : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white'
                    }`}
                    title="Позначити як вивчене"
                  >
                    <Check className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      ) : (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800">
            <select
              value={scenario}
              onChange={(e) => {
                setScenario(e.target.value);
                setMessages([{ role: 'assistant', text: "Hi! Let's start this scenario. You go first or say hello!" }]);
              }}
              className="w-full sm:w-auto max-w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-indigo-500"
            >
              <option value="Ordering coffee and chatting with a friendly barista">☕ Кав’ярня (Small talk з баристою)</option>
              <option value="Daily standup meeting with a tech team">💻 Робочий Standup</option>
              <option value="Checking in at a hotel and asking for recommendations">🏨 Готель і подорож</option>
              <option value="Casual catch-up with an old friend">👋 Зустріч з другом</option>
            </select>
          </div>

          <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
            {messages.map((m, i) => (
              <div key={i} className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}>
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm ${
                    m.role === 'user'
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-800 text-slate-100'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span>{m.text}</span>
                    {m.role === 'assistant' && (
                      <button
                        onClick={() => speakText(m.text, accent)}
                        className="text-slate-400 hover:text-white shrink-0 cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
                {m.correction && (
                  <p className="text-xs text-amber-300 bg-amber-950/40 border border-amber-900/50 rounded-xl px-3 py-1.5 mt-1 max-w-[85%]">
                    ✨ Порада: {m.correction}
                  </p>
                )}
              </div>
            ))}
          </div>

          <form onSubmit={handleSendChat} className="flex gap-2 pt-2">
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Напиши відповідь англійською..."
              className="flex-1 min-w-0 bg-slate-950 border border-slate-800 rounded-xl px-3 sm:px-4 py-3 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
            />
            <button
              type="submit"
              disabled={chatLoading || !chatInput.trim()}
              className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white px-5 py-3 rounded-xl flex items-center gap-2 text-sm font-medium cursor-pointer"
            >
              {chatLoading ? <RotateCw className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
