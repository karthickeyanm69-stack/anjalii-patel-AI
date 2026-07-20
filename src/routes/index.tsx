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
import { askGemini } from '../services/gemini';
import { speakText, cancelSpeech } from '../services/tts';

// Extend window for webkitSpeechRecognition
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyRecognition = any;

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
      text: 'Anti-Gravity OS online. All systems nominal. How can I assist you today, Karthik?',
    },
  ]);

  const [isListening, setIsListening] = useState(false);
  const [audioVolume, setAudioVolume] = useState(0);

  const recognitionRef = useRef<AnyRecognition>(null);
  const isProcessingRef = useRef(false);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const animFrameRef = useRef<number | null>(null);

  const getGreeting = () => {
    const h = new Date().getHours();
    return h < 12 ? 'Good morning, Karthik' : h < 18 ? 'Good afternoon, Karthik' : 'Good evening, Karthik';
  };

  // ─── Speak greeting on first user interaction ──────────────────────────────
  useEffect(() => {
    let spoken = false;
    const handleFirstInteraction = () => {
      if (spoken) return;
      spoken = true;
      window.removeEventListener('click', handleFirstInteraction);
      window.removeEventListener('keydown', handleFirstInteraction);
      window.removeEventListener('touchstart', handleFirstInteraction);

      setTimeout(() => {
        setVoiceState('speaking');
        speakText(
          'Anti-Gravity OS online. All systems nominal.',
          () => setVoiceState('speaking'),
          () => setVoiceState('idle')
        );
      }, 1200);
    };

    window.addEventListener('click', handleFirstInteraction);
    window.addEventListener('keydown', handleFirstInteraction);
    window.addEventListener('touchstart', handleFirstInteraction);

    return () => {
      window.removeEventListener('click', handleFirstInteraction);
      window.removeEventListener('keydown', handleFirstInteraction);
      window.removeEventListener('touchstart', handleFirstInteraction);
    };
  }, [setVoiceState]);

  // ─── Initialize Web Speech API Recognition ───────────────────────────
  useEffect(() => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) return;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const recognition: any = new SpeechRec();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = 'en-US';

    recognition.onstart = () => {
      setIsListening(true);
      setVoiceState('listening');
    };

    recognition.onend = () => {
      setIsListening(false);
      setVoiceState((prev) => (prev === 'listening' ? 'idle' : prev));
    };

    recognition.onerror = () => {
      setIsListening(false);
      isProcessingRef.current = false;
      setVoiceState('idle');
    };

    recognition.onresult = (event: { results: { [key: number]: { [key: number]: { transcript: string } } } }) => {
      if (isProcessingRef.current) return;
      isProcessingRef.current = true;

      const transcript = event.results[0][0].transcript.trim();
      if (transcript) {
        handleUserQuery(transcript);
      } else {
        isProcessingRef.current = false;
        setVoiceState('idle');
      }
    };

    recognitionRef.current = recognition;

    return () => {
      recognition.abort();
    };
  }, [setVoiceState]);

  // ─── Helper to add message ─────────────────────────────────────────
  const addMessage = useCallback((who: 'You' | 'Aria', text: string) => {
    setMessages((prev) => [
      ...prev,
      {
        id: `${who}-${Date.now()}-${Math.random()}`,
        who,
        text,
      },
    ]);
  }, []);

  // ─── Query Pipeline (User Prompt → Gemini AI → TTS Voice Output) ────
  const handleUserQuery = useCallback(
    async (text: string) => {
      addMessage('You', text);
      setVoiceState('thinking');

      const apiKey = localStorage.getItem('gemini_api_key') || '';
      const reply = await askGemini(text, apiKey);

      addMessage('Aria', reply);
      setVoiceState('speaking');

      speakText(
        reply,
        () => setVoiceState('speaking'),
        () => {
          setVoiceState('idle');
          isProcessingRef.current = false;
        }
      );
    },
    [addMessage, setVoiceState]
  );

  // ─── Mic Toggle Handler ───────────────────────────────────────────
  const handleMicToggle = useCallback(async () => {
    const recognition = recognitionRef.current;

    if (voiceState === 'speaking' || voiceState === 'thinking') {
      cancelSpeech();
      recognition?.abort();
      isProcessingRef.current = false;
      setVoiceState('idle');
      setIsListening(false);
      return;
    }

    if (isListening) {
      recognition?.stop();
      return;
    }

    // Start Audio Volume Analyzer for mic meter
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      audioCtxRef.current = audioCtx;

      const dataArray = new Uint8Array(analyser.frequencyBinCount);
      const checkVolume = () => {
        analyser.getByteFrequencyData(dataArray);
        let sum = 0;
        for (let i = 0; i < dataArray.length; i++) {
          sum += dataArray[i];
        }
        const avg = sum / dataArray.length;
        const normVol = Math.min(100, Math.round((avg / 128) * 100));
        setAudioVolume(normVol);
        animFrameRef.current = requestAnimationFrame(checkVolume);
      };
      checkVolume();
    } catch {
      addMessage('Aria', 'Microphone access denied. Please grant microphone permissions in browser.');
      return;
    }

    cancelSpeech();
    isProcessingRef.current = false;
    try {
      recognition?.start();
    } catch {
      // Recognition already running
    }
  }, [voiceState, isListening, setVoiceState, addMessage]);

  // Clean up audio analyzer when listening stops
  useEffect(() => {
    if (!isListening) {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
      setAudioVolume(0);
    }
  }, [isListening]);

  return (
    <div style={{ flex: 1, display: 'flex', width: '100%', height: '100%', overflow: 'hidden' }}>
      {/* 60px Floating Apple Vision Pro Style Dock */}
      <Sidebar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onOpenSettings={() => {
          const btn = document.querySelector('.topbar button, header button') as HTMLButtonElement;
          btn?.click();
        }}
      />

      {/* Main Center Area */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', position: 'relative', overflow: 'hidden' }}>
        {/* Tab Views */}
        {activeTab === 'home' && (
          <div
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              position: 'relative',
              paddingBottom: 70,
            }}
          >
            {/* Greeting Header */}
            <div style={{ textAlign: 'center', marginBottom: 10 }}>
              <div style={{ fontSize: 11, color: 'var(--ink-dim)', letterSpacing: 2, textTransform: 'uppercase' }}>
                SYSTEM STATUS · ONLINE
              </div>
              <h1 style={{ fontSize: 20, fontWeight: 600, color: '#ffffff', marginTop: 4 }}>
                {getGreeting()}
              </h1>
            </div>

            {/* Masterpiece Living Liquid Energy Creature Avatar Orb */}
            <AvatarOrb
              state={voiceState}
              audioVolume={audioVolume}
              onToggleListen={handleMicToggle}
            />

            {/* State Label Indicator */}
            <div
              style={{
                fontSize: 12,
                letterSpacing: 3,
                textTransform: 'uppercase',
                marginTop: 18,
                fontWeight: 600,
                color:
                  voiceState === 'listening'
                    ? '#ff006e'
                    : voiceState === 'thinking'
                    ? '#a855f7'
                    : voiceState === 'speaking'
                    ? '#00ffcc'
                    : '#00d4ff',
                textShadow: '0 0 15px currentColor',
              }}
            >
              {voiceState === 'listening'
                ? '● LISTENING...'
                : voiceState === 'thinking'
                ? 'PROCESSING...'
                : voiceState === 'speaking'
                ? 'SPEAKING...'
                : 'READY · TAP ORB FOR VOICE'}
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
            }}
          >
            <AvatarOrb state={voiceState} audioVolume={audioVolume} onToggleListen={handleMicToggle} />
            <div style={{ fontSize: 13, color: '#00d4ff', marginTop: 14, letterSpacing: 2 }}>
              VOICE MODE ACTIVE
            </div>
          </div>
        )}
        {activeTab === 'memory' && <MemoryView />}
        {activeTab === 'docs' && <DocumentsView />}
        {activeTab === 'analytics' && <AnalyticsView />}

        {/* ChatGPT Voice Mode Capsule Command Bar */}
        <VoiceBar
          isListening={isListening}
          audioVolume={audioVolume}
          onToggleListen={handleMicToggle}
          onSubmitText={(text) => handleUserQuery(text)}
        />
      </div>

      {/* 270px Floating Holographic Widget Panel */}
      <RightPanel />
    </div>
  );
}

export default HomeComponent;
