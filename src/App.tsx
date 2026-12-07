import { useEffect, useState } from 'react';
import { BookOpen, MessageCircle, Mic, Settings, Flame } from 'lucide-react';
import { AppData, AppSettings, PhraseItem, VocabCard } from './types';
import { loadAppData, saveAppData } from './services/storage';
import { VocabularyView } from './components/VocabularyView';
import { PhrasesView } from './components/PhrasesView';
import { PronunciationView } from './components/PronunciationView';
import { SettingsView } from './components/SettingsView';
import { PinLock, hasAuthCookie } from './components/PinLock';

type Tab = 'vocab' | 'phrases' | 'pronunciation' | 'settings';

export function App() {
  const [unlocked, setUnlocked] = useState<boolean>(() => hasAuthCookie());
  const [data, setData] = useState<AppData>(() => loadAppData());
  const [activeTab, setActiveTab] = useState<Tab>('vocab');

  useEffect(() => {
    saveAppData(data);
  }, [data]);

  if (!unlocked) {
    return <PinLock onUnlock={() => setUnlocked(true)} />;
  }

  const updateCards = (cards: VocabCard[]) => {
    setData((prev) => ({ ...prev, cards }));
  };

  const updatePhrases = (phrases: PhraseItem[]) => {
    setData((prev) => ({ ...prev, phrases }));
  };

  const updateSettings = (settings: AppSettings) => {
    setData((prev) => ({ ...prev, settings }));
  };

  const handleReviewComplete = () => {
    const today = new Date().toISOString().slice(0, 10);
    setData((prev) => ({
      ...prev,
      stats: {
        ...prev.stats,
        lastPracticeDate: today,
        reviewedToday: prev.stats.reviewedToday + 1,
        totalReviews: prev.stats.totalReviews + 1,
      },
    }));
  };

  const navItems: Array<{ id: Tab; label: string; icon: typeof BookOpen }> = [
    { id: 'vocab', label: 'Словник', icon: BookOpen },
    { id: 'phrases', label: 'Живі фрази', icon: MessageCircle },
    { id: 'pronunciation', label: 'Вимова', icon: Mic },
    { id: 'settings', label: 'Налаштування', icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Top Bar */}
      <header className="border-b border-slate-800/80 bg-slate-950/80 backdrop-blur sticky top-0 z-20">
        <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-indigo-600 flex items-center justify-center font-bold text-white">
              F
            </div>
            <span className="font-bold text-lg tracking-tight text-white">FluentFlow</span>
          </div>

          <div className="flex items-center gap-4 text-sm">
            <div className="flex items-center gap-1.5 text-amber-400 bg-amber-950/40 border border-amber-900/50 px-3 py-1 rounded-full">
              <Flame className="w-4 h-4" />
              <span className="font-semibold">{data.stats.streak} дн.</span>
            </div>
            <div className="hidden sm:block text-slate-400">
              Сьогодні: <span className="text-white font-semibold">{data.stats.reviewedToday}</span> / {data.settings.dailyGoal}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-6 pb-24 sm:pb-8">
        {/* Desktop Nav */}
        <nav className="hidden sm:flex gap-2 mb-6 bg-slate-900/70 p-1.5 rounded-2xl border border-slate-800">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-medium transition cursor-pointer ${
                  active ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {activeTab === 'vocab' && (
          <VocabularyView
            cards={data.cards}
            apiKey={data.settings.geminiApiKey}
            accent={data.settings.targetAccent}
            onUpdateCards={updateCards}
            onReviewComplete={handleReviewComplete}
          />
        )}
        {activeTab === 'phrases' && (
          <PhrasesView
            phrases={data.phrases}
            apiKey={data.settings.geminiApiKey}
            accent={data.settings.targetAccent}
            onUpdatePhrases={updatePhrases}
          />
        )}
        {activeTab === 'pronunciation' && (
          <PronunciationView
            apiKey={data.settings.geminiApiKey}
            accent={data.settings.targetAccent}
          />
        )}
        {activeTab === 'settings' && (
          <SettingsView
            data={data}
            onUpdateSettings={updateSettings}
            onRestoreData={(restored) => setData(restored)}
          />
        )}
      </main>

      {/* Mobile Bottom Nav */}
      <nav className="sm:hidden fixed bottom-0 inset-x-0 bg-slate-950/95 backdrop-blur border-t border-slate-800 flex justify-around py-2 z-20">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center gap-1 px-3 py-1 text-xs font-medium ${
                active ? 'text-indigo-400' : 'text-slate-500'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}

export default App;
