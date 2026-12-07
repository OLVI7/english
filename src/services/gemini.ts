import { PhraseCategory, PhraseItem, VocabCard } from '../types';

const GEMINI_MODEL = 'gemini-3.5-flash-lite';

async function callGemini(prompt: string, apiKey: string, jsonMode = false): Promise<string> {
  if (!apiKey.trim()) {
    throw new Error('Вкажи Gemini API Key у Налаштуваннях, щоб використовувати AI-функції.');
  }

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${encodeURIComponent(apiKey.trim())}`;
  const body: Record<string, unknown> = {
    contents: [{ parts: [{ text: prompt }] }],
  };

  if (jsonMode) {
    body.generationConfig = { responseMimeType: 'application/json' };
  }

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini API error (${res.status}): ${errText.slice(0, 200)}`);
  }

  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) {
    throw new Error('Порожня відповідь від Gemini API');
  }
  return text;
}

export async function generateVocabCard(
  word: string,
  apiKey: string
): Promise<Omit<VocabCard, 'id' | 'status' | 'repetitions' | 'interval' | 'easeFactor' | 'nextReview' | 'createdAt'>> {
  const prompt = `You are an expert English-Ukrainian lexicographer.
For the English word or phrasal verb "${word}", return a JSON object with:
{
  "word": "${word}",
  "ipa": "IPA transcription in slashes, e.g. /.../",
  "translation": "Concise Ukrainian translation (1-3 variants)",
  "meaning": "Clear English definition in 1 sentence",
  "examples": ["Natural modern sentence 1", "Natural modern sentence 2"],
  "collocations": ["collocation 1", "collocation 2", "collocation 3"]
}`;

  const raw = await callGemini(prompt, apiKey, true);
  return JSON.parse(raw);
}

export async function generatePhrasesByTopic(
  topic: string,
  category: PhraseCategory,
  apiKey: string
): Promise<PhraseItem[]> {
  const prompt = `Generate 5 super useful, natural, modern everyday English phrases for the topic: "${topic}".
Return a JSON array of objects, each with:
{
  "phrase": "English phrase",
  "translation": "Natural Ukrainian translation",
  "context": "Short explanation in Ukrainian when to use it",
  "naturalNote": "Short tip in Ukrainian why natives say it this way"
}`;

  const raw = await callGemini(prompt, apiKey, true);
  const items = JSON.parse(raw) as Array<{
    phrase: string;
    translation: string;
    context: string;
    naturalNote?: string;
  }>;

  return items.map((item, idx) => ({
    id: `ai-ph-${Date.now()}-${idx}`,
    phrase: item.phrase,
    translation: item.translation,
    category,
    context: item.context,
    naturalNote: item.naturalNote,
    mastered: false,
  }));
}

export async function chatRoleplay(
  history: Array<{ role: 'user' | 'assistant'; text: string }>,
  scenario: string,
  apiKey: string
): Promise<{ reply: string; correction?: string }> {
  const transcript = history
    .map((m) => `${m.role === 'user' ? 'User' : 'AI'}: ${m.text}`)
    .join('\n');

  const prompt = `You are a friendly native English conversation partner.
Scenario: ${scenario}.
Keep your reply natural, concise (1-3 sentences), and ask a follow-up question to keep the conversation going.
If the user made a grammar or phrasing mistake in their last message, provide a gentle, natural correction in Ukrainian in the "correction" field; otherwise omit or set null.

Conversation so far:
${transcript}

Return JSON:
{
  "reply": "Your English reply",
  "correction": "Optional Ukrainian feedback on user's last message, or null"
}`;

  const raw = await callGemini(prompt, apiKey, true);
  const parsed = JSON.parse(raw);
  return {
    reply: parsed.reply,
    correction: parsed.correction || undefined,
  };
}

export async function analyzePronunciation(
  targetText: string,
  spokenTranscript: string,
  apiKey: string
): Promise<string> {
  const prompt = `You are an English pronunciation coach for a Ukrainian speaker.
Target phrase: "${targetText}"
What speech-to-text heard: "${spokenTranscript}"

Give brief, practical feedback in Ukrainian (3-4 bullet points max):
1. Accuracy assessment.
2. Which sounds/words might have been mispronounced or swallowed.
3. A quick tip on word stress or connected speech for this phrase.`;

  return callGemini(prompt, apiKey, false);
}
