import { VocabCard } from '../types';

/**
 * SM-2 Spaced Repetition Algorithm
 * quality: 0 (Again), 3 (Hard), 4 (Good), 5 (Easy)
 */
export function calculateNextReview(card: VocabCard, quality: 0 | 3 | 4 | 5): VocabCard {
  let { repetitions, interval, easeFactor } = card;

  if (quality < 3) {
    repetitions = 0;
    interval = 1;
  } else {
    if (repetitions === 0) {
      interval = 1;
    } else if (repetitions === 1) {
      interval = 6;
    } else {
      interval = Math.round(interval * easeFactor);
    }
    repetitions += 1;
  }

  easeFactor = Math.max(
    1.3,
    easeFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02))
  );

  const nextReview = Date.now() + interval * 24 * 60 * 60 * 1000;
  const status =
    repetitions === 0 ? 'learning' : interval >= 21 ? 'mastered' : 'learning';

  return {
    ...card,
    repetitions,
    interval,
    easeFactor,
    nextReview,
    status,
  };
}

export function isDue(card: VocabCard): boolean {
  return card.nextReview <= Date.now();
}
