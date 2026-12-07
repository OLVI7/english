export type CardStatus = 'new' | 'learning' | 'mastered';

export interface VocabCard {
  id: string;
  word: string;
  ipa: string;
  translation: string;
  meaning: string;
  examples: string[];
  collocations: string[];
  status: CardStatus;
  repetitions: number;
  interval: number; // days
  easeFactor: number;
  nextReview: number; // timestamp
  createdAt: number;
}

export type PhraseCategory =
  | 'small-talk'
  | 'work'
  | 'travel'
  | 'food-coffee'
  | 'emotions'
  | 'daily-life';

export interface PhraseItem {
  id: string;
  phrase: string;
  translation: string;
  category: PhraseCategory;
  context: string;
  naturalNote?: string;
  mastered: boolean;
}

export interface AppSettings {
  geminiApiKey: string;
  googleClientId: string;
  targetAccent: 'en-US' | 'en-GB';
  dailyGoal: number;
}

export interface UserStats {
  streak: number;
  lastPracticeDate: string; // YYYY-MM-DD
  reviewedToday: number;
  totalReviews: number;
}

export interface AppData {
  cards: VocabCard[];
  phrases: PhraseItem[];
  stats: UserStats;
  settings: AppSettings;
  updatedAt: number;
}
