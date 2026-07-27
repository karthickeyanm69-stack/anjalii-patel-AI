// Fallback Web Speech API engine for browser-native speech recognition & text-to-speech

export interface SpeechCallbacks {
  onResult?: (transcript: string, isFinal: boolean) => void;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: (error: string) => void;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let recognitionInstance: any = null;
let activeUtterance: SpeechSynthesisUtterance | null = null;

export function isSpeakingNow(): boolean {
  return activeUtterance !== null;
}

export function isWebSpeechSupported(): boolean {
  return typeof window !== 'undefined' && ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window);
}

export function startSpeechRecognition(callbacks: SpeechCallbacks): boolean {
  if (!isWebSpeechSupported()) {
    callbacks.onError?.('Web Speech API is not supported in this browser. Please use Chrome, Edge, or Safari.');
    return false;
  }

  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (recognitionInstance) {
      try {
        recognitionInstance.stop();
      } catch {
        // ignore
      }
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-US';

    recognition.onstart = () => {
      callbacks.onStart?.();
    };

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    recognition.onresult = (event: any) => {
      let interim = '';
      let final = '';
      for (let i = event.resultIndex; i < event.results.length; ++i) {
        if (event.results[i].isFinal) {
          final += event.results[i][0].transcript;
        } else {
          interim += event.results[i][0].transcript;
        }
      }
      const text = final || interim;
      if (text.trim()) {
        callbacks.onResult?.(text, !!final);
      }
    };

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    recognition.onerror = (event: any) => {
      console.warn('[WebSpeech] Recognition error:', event.error);
      callbacks.onError?.(event.error);
    };

    recognition.onend = () => {
      callbacks.onEnd?.();
    };

    recognition.start();
    recognitionInstance = recognition;
    return true;
  } catch (err: any) {
    console.error('[WebSpeech] Start failed:', err);
    callbacks.onError?.(err?.message || 'Could not start speech recognition.');
    return false;
  }
}

export function stopSpeechRecognition(): void {
  if (recognitionInstance) {
    try {
      recognitionInstance.stop();
    } catch {
      // ignore
    }
    recognitionInstance = null;
  }
}

export function speakText(text: string, onEnd?: () => void): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    if (onEnd) onEnd();
    return;
  }

  try {
    window.speechSynthesis.cancel();
    if (window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
    }

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.0;
    utterance.pitch = 1.0;
    activeUtterance = utterance;

    let hasFinished = false;
    const finish = () => {
      if (!hasFinished) {
        hasFinished = true;
        activeUtterance = null;
        if (onEnd) onEnd();
      }
    };

    utterance.onend = finish;
    utterance.onerror = finish;

    // Safety fallback timeout to ensure UI never hangs on TTS
    const maxDuration = Math.max(2500, text.length * 85);
    setTimeout(finish, maxDuration);

    window.speechSynthesis.speak(utterance);
  } catch (e) {
    console.warn('[WebSpeech] Speech synthesis warning:', e);
    if (onEnd) onEnd();
  }
}
