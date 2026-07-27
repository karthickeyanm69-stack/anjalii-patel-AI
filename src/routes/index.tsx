import { createRoute } from '@tanstack/react-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Route as rootRoute, VoiceContext } from './__root';
import { Sidebar, type NavTab } from '../components/Sidebar';
import { AvatarOrb } from '../components/AvatarOrb';
import { RightPanel } from '../components/RightPanel';
import { VoiceBar } from '../components/VoiceBar';
import { ChatView } from '../components/ChatView';
import { MemoryView } from '../components/MemoryView';
import { DocumentsView } from '../components/DocumentsView';
import { AnalyticsView } from '../components/AnalyticsView';
import type { Message } from '../components/TranscriptPanel';
import { Volume2, Mic } from 'lucide-react';
import {
  connectLiveKit,
  disconnectLiveKit,
  sendLiveKitTextMessage,
  isLiveKitConnected,
} from '../services/livekit';
import {
  startSpeechRecognition,
  stopSpeechRecognition,
  speakText,
  isWebSpeechSupported,
} from '../services/speech';
import { callGeminiAPI, localFallbackResponse } from '../services/gemini';

export const Route = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  component: HomeComponent,
});

function HomeComponent() {
  const context = React.useContext(VoiceContext);
  if (!context) throw new Error('HomeComponent must be within VoiceContext Provider');
  const { voiceState, setVoiceState } = context;

  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'init',
      who: 'Aria',
      text: 'Anjalii AI Voice Assistant active. Tap the orb or microphone to start talking.',
    },
  ]);

  const [isListening, setIsListening] = useState(false);
  const [audioVolume, setAudioVolume] = useState(0);
  const [modeLabel, setModeLabel] = useState<string>('READY · TAP ORB OR MIC TO TALK');

  // ─── Stable refs so callbacks never capture stale values ─────────
  const isActiveRef = useRef(false);          // true while mic session is ON
  const isSpeakingRef = useRef(false);        // true while TTS is playing
  const debounceTimerRef = useRef<number | null>(null);
  const pendingTextRef = useRef('');
  const setVoiceStateRef = useRef(setVoiceState);
  setVoiceStateRef.current = setVoiceState;

  const getGreeting = () => {
    const h = new Date().getHours();
    return h < 12 ? 'Good morning, Karthik' : h < 18 ? 'Good afternoon, Karthik' : 'Good evening, Karthik';
  };

  const addMessage = useCallback((who: 'You' | 'Aria', text: string) => {
    setMessages((prev) => [
      ...prev,
      { id: `${who}-${Date.now()}-${Math.random()}`, who, text },
    ]);
  }, []);

  // ─── Gemini API key (from .env VITE_ prefix) ──────────────────────
  const geminiKey = import.meta.env.VITE_GOOGLE_API_KEY || import.meta.env.VITE_GEMINI_API_KEY || '';

  // ─── Start listening loop (safe to call anytime) ──────────────────
  const startListeningLoop = useCallback(() => {
    if (!isWebSpeechSupported()) return;
    if (isSpeakingRef.current) return;   // don't listen while speaking
    if (!isActiveRef.current) return;    // don't listen if session stopped

    stopSpeechRecognition(); // kill any existing instance first

    startSpeechRecognition({
      onStart: () => {
        setVoiceStateRef.current('listening');
        setModeLabel('● LISTENING TO YOUR VOICE...');
      },

      onResult: (transcript, isFinal) => {
        if (!transcript.trim() || !isActiveRef.current) return;

        setAudioVolume(Math.floor(Math.random() * 50) + 30);
        pendingTextRef.current = transcript.trim();

        if (debounceTimerRef.current) {
          clearTimeout(debounceTimerRef.current);
        }

        const handleFinal = (text: string) => {
          if (!text.trim() || !isActiveRef.current) return;
          pendingTextRef.current = '';
          processAndRespond(text);
        };

        if (isFinal) {
          handleFinal(pendingTextRef.current);
        } else {
          // Fallback: fire after 1.5s of silence if isFinal never comes
          debounceTimerRef.current = window.setTimeout(() => {
            const queued = pendingTextRef.current;
            if (queued) handleFinal(queued);
          }, 1500);
        }
      },

      onError: (err) => {
        console.warn('[Speech] Error:', err);
        // Restart on common transient errors
        if (err === 'no-speech' || err === 'audio-capture') {
          if (isActiveRef.current) {
            setTimeout(() => startListeningLoop(), 400);
          }
        }
      },

      onEnd: () => {
        // Chrome stops automatically — restart unless session ended
        if (isActiveRef.current && !isSpeakingRef.current) {
          setTimeout(() => startListeningLoop(), 200);
        }
      },
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ─── Process user text → generate reply → speak it ───────────────
  const processAndRespond = useCallback((userText: string) => {
    if (!userText.trim()) return;

    // Stop recognition while thinking/speaking
    stopSpeechRecognition();
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }

    addMessage('You', userText);
    setVoiceStateRef.current('thinking');
    setModeLabel('THINKING & PROCESSING...');

    if (isLiveKitConnected()) {
      sendLiveKitTextMessage(userText);
    }

    const respondWithText = (aiReply: string) => {
      addMessage('Aria', aiReply);
      setVoiceStateRef.current('speaking');
      setModeLabel('● ANJALII AI SPEAKING...');
      isSpeakingRef.current = true;

      speakText(aiReply, () => {
        isSpeakingRef.current = false;
        if (isActiveRef.current) {
          setVoiceStateRef.current('listening');
          setModeLabel('● LISTENING TO YOUR VOICE...');
          // Restart mic after a short pause
          setTimeout(() => startListeningLoop(), 300);
        } else {
          setVoiceStateRef.current('idle');
          setModeLabel('READY · TAP ORB OR MIC TO TALK');
        }
      });
    };

    // Try real Gemini API first, fall back to local keywords
    if (geminiKey) {
      callGeminiAPI(userText, geminiKey)
        .then(respondWithText)
        .catch(() => respondWithText(localFallbackResponse(userText)));
    } else {
      setTimeout(() => respondWithText(localFallbackResponse(userText)), 400);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [addMessage, startListeningLoop, geminiKey]);

  // ─── Toggle voice session ON / OFF ───────────────────────────────
  const handleMicToggle = useCallback(async () => {
    if (isActiveRef.current) {
      // ── STOP ──
      isActiveRef.current = false;
      isSpeakingRef.current = false;
      stopSpeechRecognition();
      window.speechSynthesis?.cancel();
      await disconnectLiveKit();
      setIsListening(false);
      setVoiceStateRef.current('idle');
      setAudioVolume(0);
      setModeLabel('READY · TAP ORB OR MIC TO TALK');
      return;
    }

    // ── START ──
    isActiveRef.current = true;
    setIsListening(true);
    setVoiceStateRef.current('thinking');
    setModeLabel('INITIALIZING ANJALII VOICE ENGINE...');

    // Start browser mic immediately — no await to avoid timing issues
    setTimeout(() => startListeningLoop(), 100);

    // Connect to LiveKit in background (optional)
    const url = localStorage.getItem('livekit_url') || undefined;
    const token = localStorage.getItem('livekit_token') || undefined;
    connectLiveKit(url, token, {
      onStateChange: (state) => {
        if (state === 'speaking') {
          setVoiceStateRef.current('speaking');
          setModeLabel('● ANJALII AI SPEAKING...');
        }
      },
      onTranscript: (who, text) => addMessage(who, text),
      onAudioVolume: (vol) => setAudioVolume(vol),
    });
  }, [startListeningLoop, addMessage]);

  // ─── Text input from VoiceBar ─────────────────────────────────────
  const handleUserQuery = useCallback((text: string) => {
    processAndRespond(text);
  }, [processAndRespond]);

  // ─── Cleanup on unmount ───────────────────────────────────────────
  useEffect(() => {
    return () => {
      isActiveRef.current = false;
      stopSpeechRecognition();
      disconnectLiveKit();
    };
  }, []);

  const latestMessage = messages.length > 0 ? messages[messages.length - 1] : null;

  return (
    <div style={{ flex: 1, display: 'flex', width: '100%', height: '100%', overflow: 'hidden' }}>
      {/* 60px Floating Dock */}
      <Sidebar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onOpenSettings={() => {
          const btn = document.querySelector('header button') as HTMLButtonElement;
          btn?.click();
        }}
      />

      {/* Main Center Area */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
        <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column' }}>
          {activeTab === 'home' && (
            <div
              style={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '24px 20px',
                gap: 14,
                minHeight: '100%',
              }}
            >
              {/* Greeting */}
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: 10, color: 'var(--ink-dim)', letterSpacing: 2.5, textTransform: 'uppercase' }}>
                  ANJALII AI VOICE SYSTEM
                </div>
                <h1 style={{ fontSize: 22, fontWeight: 700, color: '#ffffff', marginTop: 2 }}>
                  {getGreeting()}
                </h1>
              </div>

              {/* Avatar Orb */}
              <AvatarOrb
                state={voiceState}
                audioVolume={audioVolume}
                onToggleListen={handleMicToggle}
              />

              {/* Status Label */}
              <div
                style={{
                  fontSize: 11.5,
                  letterSpacing: 2,
                  textTransform: 'uppercase',
                  fontWeight: 700,
                  color:
                    voiceState === 'listening'
                      ? '#ff006e'
                      : voiceState === 'thinking'
                        ? '#a855f7'
                        : voiceState === 'speaking'
                          ? '#00ffcc'
                          : '#00d4ff',
                  textShadow: '0 0 15px currentColor',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                {voiceState === 'listening' && <Mic size={15} className="animate-pulse" />}
                {voiceState === 'speaking' && <Volume2 size={15} className="animate-pulse" />}
                {modeLabel}
              </div>

              {/* Latest Message Box */}
              {latestMessage && (
                <div
                  style={{
                    padding: '10px 18px',
                    borderRadius: 14,
                    background: 'rgba(5, 14, 24, 0.75)',
                    border: '1px solid rgba(0, 212, 255, 0.25)',
                    backdropFilter: 'blur(20px)',
                    maxWidth: '520px',
                    width: '90%',
                    textAlign: 'center',
                    boxShadow: '0 8px 30px rgba(0, 0, 0, 0.6)',
                    animation: 'ag-slide-up 0.3s ease forwards',
                  }}
                >
                  <div style={{ fontSize: 9.5, color: 'var(--ink-dim)', letterSpacing: 2, textTransform: 'uppercase', marginBottom: 3 }}>
                    {latestMessage.who === 'You' ? '💬 YOU SPOKE' : '🔊 ANJALII RESPONDED'}
                  </div>
                  <div style={{ fontSize: 13, color: '#ffffff', lineHeight: 1.45, fontWeight: 500 }}>
                    "{latestMessage.text}"
                  </div>
                </div>
              )}

              {/* Legend */}
              <div
                style={{
                  display: 'flex',
                  gap: 14,
                  fontSize: 10.5,
                  color: 'var(--ink-dim)',
                  background: 'rgba(255, 255, 255, 0.025)',
                  padding: '5px 14px',
                  borderRadius: 999,
                  border: '1px solid rgba(255, 255, 255, 0.06)',
                }}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#ff006e', display: 'inline-block' }} />
                  Red = Listening
                </span>
                <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#a855f7', display: 'inline-block' }} />
                  Purple = Thinking
                </span>
                <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#00ffcc', display: 'inline-block' }} />
                  Green = Speaking
                </span>
              </div>
            </div>
          )}

          {activeTab === 'chat' && <ChatView messages={messages} />}
          {activeTab === 'voice' && (
            <div
              style={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '24px 20px',
              }}
            >
              <AvatarOrb state={voiceState} audioVolume={audioVolume} onToggleListen={handleMicToggle} />
              <div style={{ fontSize: 13, color: '#00d4ff', marginTop: 14, letterSpacing: 2, fontWeight: 700 }}>
                {modeLabel}
              </div>
            </div>
          )}
          {activeTab === 'memory' && <MemoryView />}
          {activeTab === 'docs' && <DocumentsView />}
          {activeTab === 'analytics' && <AnalyticsView />}
        </div>

        {/* Footer Command Bar */}
        <div style={{ padding: '12px 24px 20px 24px', flexShrink: 0, zIndex: 25, display: 'flex', justifyContent: 'center', width: '100%' }}>
          <VoiceBar
            isListening={isListening}
            voiceState={voiceState}
            audioVolume={audioVolume}
            onToggleListen={handleMicToggle}
            onSubmitText={(text) => handleUserQuery(text)}
          />
        </div>
      </div>

      {/* Right Panel */}
      <RightPanel />
    </div>
  );
}

export default HomeComponent;
