import { AppData } from '../types';
import { SEED_CARDS, SEED_PHRASES } from '../data/seedData';

const STORAGE_KEY = 'fluentflow_data_v1';

export function getDefaultData(): AppData {
  return {
    cards: SEED_CARDS,
    phrases: SEED_PHRASES,
    stats: {
      streak: 1,
      lastPracticeDate: new Date().toISOString().slice(0, 10),
      reviewedToday: 0,
      totalReviews: 0,
    },
    settings: {
      geminiApiKey: import.meta.env.VITE_GEMINI_API_KEY || '',
      googleClientId: import.meta.env.VITE_GOOGLE_CLIENT_ID || '',
      targetAccent: 'en-US',
      dailyGoal: 15,
    },
    updatedAt: Date.now(),
  };
}

export function loadAppData(): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultData();
    const parsed = JSON.parse(raw) as Partial<AppData>;
    const defaults = getDefaultData();
    const today = new Date().toISOString().slice(0, 10);

    const stats = { ...defaults.stats, ...parsed.stats };
    if (stats.lastPracticeDate !== today) {
      stats.reviewedToday = 0;
    }

    const mergedSettings = {
      ...defaults.settings,
      ...parsed.settings,
      geminiApiKey: parsed.settings?.geminiApiKey || defaults.settings.geminiApiKey,
      googleClientId: parsed.settings?.googleClientId || defaults.settings.googleClientId,
    };

    return {
      cards: parsed.cards?.length ? parsed.cards : defaults.cards,
      phrases: parsed.phrases?.length ? parsed.phrases : defaults.phrases,
      stats,
      settings: mergedSettings,
      updatedAt: parsed.updatedAt ?? Date.now(),
    };
  } catch {
    return getDefaultData();
  }
}

export function saveAppData(data: AppData): void {
  const toSave: AppData = { ...data, updatedAt: Date.now() };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
}
