export function speakText(text: string, lang: 'en-US' | 'en-GB' = 'en-US', rate = 0.95): void {
  if (!('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = lang;
  utterance.rate = rate;
  window.speechSynthesis.speak(utterance);
}

interface SpeechRecognitionEventLike {
  results: {
    [index: number]: {
      [index: number]: {
        transcript: string;
        confidence: number;
      };
    };
  };
}

export function isSpeechRecognitionSupported(): boolean {
  return 'SpeechRecognition' in window || 'webkitSpeechRecognition' in window;
}

export function listenOnce(
  lang: 'en-US' | 'en-GB' = 'en-US'
): Promise<{ transcript: string; confidence: number }> {
  return new Promise((resolve, reject) => {
    const Win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        maxAlternatives: number;
        onresult: (e: SpeechRecognitionEventLike) => void;
        onerror: (e: { error: string }) => void;
        start: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        maxAlternatives: number;
        onresult: (e: SpeechRecognitionEventLike) => void;
        onerror: (e: { error: string }) => void;
        start: () => void;
      };
    };

    const SR = Win.SpeechRecognition || Win.webkitSpeechRecognition;
    if (!SR) {
      reject(new Error('Твій браузер не підтримує розпізнавання мовлення (спробуй Chrome).'));
      return;
    }

    const recognition = new SR();
    recognition.lang = lang;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event: SpeechRecognitionEventLike) => {
      const result = event.results[0][0];
      resolve({
        transcript: result.transcript,
        confidence: result.confidence,
      });
    };

    recognition.onerror = (event: { error: string }) => {
      reject(new Error(`Помилка мікрофона: ${event.error}`));
    };

    recognition.start();
  });
}
