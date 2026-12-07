import React, { useState } from 'react';
import { Volume2, Sparkles, RotateCw, Trash2, CheckCircle2, BookOpen } from 'lucide-react';
import { VocabCard } from '../types';
import { calculateNextReview, isDue } from '../utils/srs';
import { generateVocabCard } from '../services/gemini';
import { speakText } from '../services/speech';

interface Props {
  cards: VocabCard[];
  apiKey: string;
  accent: 'en-US' | 'en-GB';
  onUpdateCards: (cards: VocabCard[]) => void;
  onReviewComplete: () => void;
}

export const VocabularyView: React.FC<Props> = ({
  cards,
  apiKey,
  accent,
  onUpdateCards,
  onReviewComplete,
}) => {
  const [mode, setMode] = useState<'review' | 'list'>('review');
  const [flipped, setFlipped] = useState(false);
  const [newWord, setNewWord] = useState('');
  const [loadingAI, setLoadingAI] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

  const dueCards = cards.filter(isDue);
  const currentCard = dueCards[0];

  const handleRate = (quality: 0 | 3 | 4 | 5) => {
    if (!currentCard) return;
    const updated = calculateNextReview(currentCard, quality);
    onUpdateCards(cards.map((c) => (c.id === updated.id ? updated : c)));
    setFlipped(false);
    onReviewComplete();
  };

  const handleAddWithAI = async (e: React.FormEvent) => {
    e.preventDefault();
    const word = newWord.trim();
    if (!word) return;
    setError('');
    setLoadingAI(true);
    try {
      const generated = await generateVocabCard(word, apiKey);
      const card: VocabCard = {
        ...generated,
        id: `card-${Date.now()}`,
        status: 'new',
        repetitions: 0,
        interval: 0,
        easeFactor: 2.5,
        nextReview: Date.now(),
        createdAt: Date.now(),
      };
      onUpdateCards([card, ...cards]);
      setNewWord('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Помилка генерації');
    } finally {
      setLoadingAI(false);
    }
  };

  const handleDelete = (id: string) => {
    onUpdateCards(cards.filter((c) => c.id !== id));
  };

  const filteredCards = cards.filter(
    (c) =>
      c.word.toLowerCase().includes(search.toLowerCase()) ||
      c.translation.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header & Mode Switch */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white">Словник і Картки</h2>
          <p className="text-sm text-slate-400">
            На сьогодні до повторення: <span className="text-indigo-400 font-semibold">{dueCards.length}</span> з {cards.length}
          </p>
        </div>
        <div className="flex bg-slate-900 p-1 rounded-xl border border-slate-800">
          <button
            onClick={() => setMode('review')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
              mode === 'review' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            Тренування ({dueCards.length})
          </button>
          <button
            onClick={() => setMode('list')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
              mode === 'list' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            Усі слова ({cards.length})
          </button>
        </div>
      </div>

      {/* Add Word Bar */}
      <form onSubmit={handleAddWithAI} className="flex gap-2">
        <input
          type="text"
          value={newWord}
          onChange={(e) => setNewWord(e.target.value)}
          placeholder="Введи слово або фразове дієслово (напр. 'pull off')..."
          className="flex-1 min-w-0 bg-slate-900 border border-slate-800 rounded-xl px-3 sm:px-4 py-3 text-sm sm:text-base text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
        />
        <button
          type="submit"
          disabled={loadingAI || !newWord.trim()}
          className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white px-5 py-3 rounded-xl font-medium transition cursor-pointer"
        >
          {loadingAI ? <RotateCw className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
          <span>{loadingAI ? 'Генерую...' : 'Додати з AI'}</span>
        </button>
      </form>
      {error && <p className="text-sm text-rose-400 bg-rose-950/40 border border-rose-900/50 rounded-xl px-4 py-2">{error}</p>}

      {mode === 'review' ? (
        currentCard ? (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8 shadow-xl">
            <div className="flex items-center justify-between mb-6">
              <span className="text-xs uppercase tracking-wider px-2.5 py-1 rounded-full bg-slate-800 text-slate-300">
                {currentCard.status}
              </span>
              <button
                onClick={() => speakText(currentCard.word, accent)}
                className="flex items-center gap-1.5 text-sm text-indigo-400 hover:text-indigo-300 cursor-pointer"
              >
                <Volume2 className="w-5 h-5" />
                <span>Озвучити</span>
              </button>
            </div>

            <div className="text-center py-6">
              <h3 className="text-4xl font-bold text-white mb-2">{currentCard.word}</h3>
              <p className="text-slate-400 font-mono text-sm">{currentCard.ipa}</p>
            </div>

            {!flipped ? (
              <div className="flex justify-center mt-4">
                <button
                  onClick={() => setFlipped(true)}
                  className="bg-slate-800 hover:bg-slate-700 text-white px-8 py-3 rounded-xl font-medium transition cursor-pointer"
                >
                  Показати переклад і приклади
                </button>
              </div>
            ) : (
              <div className="mt-6 pt-6 border-t border-slate-800 space-y-4">
                <div className="text-center">
                  <p className="text-2xl font-semibold text-emerald-400">{currentCard.translation}</p>
                  <p className="text-slate-300 text-sm mt-1">{currentCard.meaning}</p>
                </div>

                {currentCard.examples.length > 0 && (
                  <div className="bg-slate-950/60 rounded-xl p-4 space-y-2">
                    <p className="text-xs font-semibold uppercase text-slate-500">Приклади</p>
                    {currentCard.examples.map((ex, i) => (
                      <div key={i} className="flex items-start justify-between gap-2 text-sm text-slate-200">
                        <span>• {ex}</span>
                        <button
                          onClick={() => speakText(ex, accent)}
                          className="text-slate-500 hover:text-indigo-400 shrink-0 cursor-pointer"
                        >
                          <Volume2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {currentCard.collocations.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {currentCard.collocations.map((col, i) => (
                      <span key={i} className="text-xs bg-indigo-950/60 text-indigo-300 border border-indigo-900/50 px-3 py-1 rounded-full">
                        {col}
                      </span>
                    ))}
                  </div>
                )}

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-4">
                  <button
                    onClick={() => handleRate(0)}
                    className="py-3 rounded-xl bg-rose-950/60 hover:bg-rose-900/70 text-rose-300 text-sm font-medium border border-rose-900/50 cursor-pointer"
                  >
                    Знову
                  </button>
                  <button
                    onClick={() => handleRate(3)}
                    className="py-3 rounded-xl bg-amber-950/60 hover:bg-amber-900/70 text-amber-300 text-sm font-medium border border-amber-900/50 cursor-pointer"
                  >
                    Важко
                  </button>
                  <button
                    onClick={() => handleRate(4)}
                    className="py-3 rounded-xl bg-indigo-950/60 hover:bg-indigo-900/70 text-indigo-300 text-sm font-medium border border-indigo-900/50 cursor-pointer"
                  >
                    Добре
                  </button>
                  <button
                    onClick={() => handleRate(5)}
                    className="py-3 rounded-xl bg-emerald-950/60 hover:bg-emerald-900/70 text-emerald-300 text-sm font-medium border border-emerald-900/50 cursor-pointer"
                  >
                    Легко
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-10 text-center space-y-3">
            <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto" />
            <h3 className="text-xl font-bold text-white">Усі картки на сьогодні повторено!</h3>
            <p className="text-slate-400 text-sm">Додай нові слова зверху або перейди до Живих фраз чи Вимови.</p>
          </div>
        )
      ) : (
        <div className="space-y-4">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Пошук у словнику..."
            className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
          />
          <div className="grid gap-3">
            {filteredCards.map((card) => (
              <div
                key={card.id}
                className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex items-center justify-between gap-4"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-white text-lg">{card.word}</span>
                    <span className="text-xs font-mono text-slate-400">{card.ipa}</span>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-slate-800 text-slate-300">
                      {card.status}
                    </span>
                  </div>
                  <p className="text-sm text-emerald-400">{card.translation}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => speakText(card.word, accent)}
                    className="p-2 text-slate-400 hover:text-indigo-400 cursor-pointer"
                    title="Озвучити"
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(card.id)}
                    className="p-2 text-slate-500 hover:text-rose-400 cursor-pointer"
                    title="Видалити"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
            {filteredCards.length === 0 && (
              <div className="text-center py-8 text-slate-500 flex flex-col items-center gap-2">
                <BookOpen className="w-8 h-8" />
                <span>Слів не знайдено</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
