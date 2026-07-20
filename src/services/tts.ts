/** Cancel any currently playing speech immediately */
export function cancelSpeech() {
  if (window.speechSynthesis) {
    window.speechSynthesis.cancel();
  }
}

/**
 * Pick the best English voice available.
 */
function getBestVoice(): SpeechSynthesisVoice | null {
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;

  const googleUK = voices.find((v) => v.name.includes('Google UK English Female'));
  if (googleUK) return googleUK;

  const googleEn = voices.find(
    (v) => v.name.includes('Google') && v.lang.startsWith('en')
  );
  if (googleEn) return googleEn;

  const msNatural = voices.find(
    (v) => v.name.includes('Natural') && v.lang.startsWith('en')
  );
  if (msNatural) return msNatural;

  const enUS = voices.find((v) => v.lang === 'en-US');
  if (enUS) return enUS;

  return voices.find((v) => v.lang.startsWith('en')) ?? null;
}

/**
 * Speak text aloud using the browser's speech synthesis.
 * Includes Chrome keepalive fix (Chrome silently pauses after ~15s).
 */
export function speakText(
  text: string,
  onStart: () => void,
  onEnd: () => void
): void {
  if (!window.speechSynthesis) {
    console.warn('SpeechSynthesis not supported in this browser.');
    onEnd();
    return;
  }

  cancelSpeech();

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.rate = 1.0;
  utterance.pitch = 1.05;
  utterance.volume = 1.0;

  // ── Chrome keepalive fix ──────────────────────────────────────────────────
  // Chrome has a bug where speechSynthesis silently pauses after ~15 seconds.
  // Pinging it every 10s with pause()+resume() prevents this.
  let keepAliveTimer: ReturnType<typeof setInterval> | null = null;
  const startKeepAlive = () => {
    keepAliveTimer = setInterval(() => {
      if (window.speechSynthesis.speaking) {
        window.speechSynthesis.pause();
        window.speechSynthesis.resume();
      } else {
        if (keepAliveTimer) clearInterval(keepAliveTimer);
      }
    }, 10000);
  };
  const stopKeepAlive = () => {
    if (keepAliveTimer) { clearInterval(keepAliveTimer); keepAliveTimer = null; }
  };
  // ─────────────────────────────────────────────────────────────────────────

  const doSpeak = () => {
    const voice = getBestVoice();
    if (voice) utterance.voice = voice;

    utterance.onstart = () => { startKeepAlive(); onStart(); };
    utterance.onend   = () => { stopKeepAlive();  onEnd();   };
    utterance.onerror = (e) => {
      stopKeepAlive();
      if (e.error !== 'interrupted' && e.error !== 'canceled') {
        console.warn('SpeechSynthesis error:', e.error);
      }
      onEnd();
    };

    window.speechSynthesis.speak(utterance);
  };

  // Voices may not be loaded yet on first call — wait for them
  if (window.speechSynthesis.getVoices().length > 0) {
    doSpeak();
  } else {
    window.speechSynthesis.addEventListener('voiceschanged', doSpeak, { once: true });
  }
}

