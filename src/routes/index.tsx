import { createRoute } from '@tanstack/react-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Route as rootRoute, VoiceContext } from './__root';
import { Sidebar, type NavTab } from '../components/Sidebar';
import { AvatarOrb } from '../components/AvatarOrb';
import { OrbSpeechBox } from '../components/OrbSpeechBox';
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

export const Route = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  component: HomeComponent,
});

// Offline intelligent conversational fallback when LiveKit python agent is offline
function generateOfflineReply(prompt: string): string {
  const t = prompt.toLowerCase().trim();

  if (/\b(hello|hi|hey|greetings)\b/.test(t)) {
    return "Hello Karthik! I'm Anjalii, your AI assistant. How can I help you today?";
  }
  if (/\b(who are you|your name)\b/.test(t)) {
    return "I am Anjalii, a smart AI voice and text assistant built to assist you with coding, knowledge, and daily tasks.";
  }
  if (/\b(rag|retrieval|knowledge|document)\b/.test(t)) {
    return "RAG system is ready! Connect to your Python LiveKit worker to search through indexed knowledge and documents.";
  }
  if (/\b(help|coding|python|javascript|react)\b/.test(t)) {
    return "I am ready to help with your code! Ask any question or run your Python RAG script to query your database.";
  }
  if (/\b(status|system|online)\b/.test(t)) {
    return "All UI systems are running smoothly! Voice recognition and text input are active.";
  }

  const openers = [
    "That is an interesting topic! ",
    "Great question! ",
    "I understand! ",
  ];
  const opener = openers[Math.floor(Math.random() * openers.length)];
  return `${opener}I have received your query: "${prompt}". Please start the Python RAG agent server or check your network connection to query deep document context.`;
}

function HomeComponent() {
  const context = React.useContext(VoiceContext);
  if (!context) throw new Error('HomeComponent must be within VoiceContext Provider');
  const { voiceState, setVoiceState } = context;

  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'init',
      who: 'Aria',
      text: 'Anjalii AI Voice & RAG System Active. Ask any question in text or tap the microphone to speak.',
    },
  ]);

  const [isListening, setIsListening] = useState(false);
  const [audioVolume, setAudioVolume] = useState(0);
  const [modeLabel, setModeLabel] = useState<string>('READY · TYPE QUESTION OR TAP MIC');
  const [livekitConnected, setLivekitConnected] = useState(false);

  // ─── Stable refs so callbacks never capture stale values ─────────
  const isActiveRef = useRef(false);          // true while mic session is ON
  const isSpeakingRef = useRef(false);        // true while TTS is playing
  const isProcessingRef = useRef(false);      // true while AI is thinking/querying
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

  // ─── Start listening loop (safe to call anytime) ──────────────────
  const startListeningLoop = useCallback(() => {
    if (!isWebSpeechSupported()) return;
    if (isSpeakingRef.current || isProcessingRef.current) return;   // don't listen while speaking or thinking
    if (!isActiveRef.current) return;    // don't listen if session stopped

    stopSpeechRecognition(); // kill any existing instance first

    startSpeechRecognition({
      onStart: () => {
        if (isActiveRef.current && !isSpeakingRef.current && !isProcessingRef.current) {
          setVoiceStateRef.current('listening');
          setModeLabel('● LISTENING TO YOUR VOICE...');
        }
      },

      onResult: (transcript, isFinal) => {
        if (!transcript.trim() || !isActiveRef.current || isProcessingRef.current || isSpeakingRef.current) return;

        setAudioVolume(Math.floor(Math.random() * 50) + 30);
        pendingTextRef.current = transcript.trim();

        if (debounceTimerRef.current) {
          clearTimeout(debounceTimerRef.current);
        }

        const handleFinal = (text: string) => {
          if (!text.trim() || !isActiveRef.current || isProcessingRef.current) return;
          pendingTextRef.current = '';
          processAndRespond(text);
        };

        if (isFinal) {
          handleFinal(pendingTextRef.current);
        } else {
          // Fallback: fire after 1.2s of silence if isFinal never comes
          debounceTimerRef.current = window.setTimeout(() => {
            const queued = pendingTextRef.current;
            if (queued) handleFinal(queued);
          }, 1200);
        }
      },

      onError: (err) => {
        console.warn('[Speech] Error:', err);
        if (err === 'no-speech' || err === 'audio-capture') {
          if (isActiveRef.current && !isSpeakingRef.current && !isProcessingRef.current) {
            setTimeout(() => startListeningLoop(), 400);
          }
        }
      },

      onEnd: () => {
        if (isActiveRef.current && !isSpeakingRef.current && !isProcessingRef.current) {
          setTimeout(() => startListeningLoop(), 250);
        }
      },
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ─── Process user text → generate reply → speak & display ───────────────
  const processAndRespond = useCallback(async (userText: string) => {
    if (!userText.trim() || isProcessingRef.current) return;

    isProcessingRef.current = true;
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }

    // Stop speech recognition while thinking/speaking
    stopSpeechRecognition();

    addMessage('You', userText);
    setVoiceStateRef.current('thinking');
    setModeLabel('RAG ENGINE THINKING & PROCESSING...');

    const connected = isLiveKitConnected();
    setLivekitConnected(connected);

    if (connected) {
      // Send message to Python LiveKit RAG agent worker
      sendLiveKitTextMessage(userText);
      // Python LiveKit agent will respond via onTranscript and audio stream
      setTimeout(() => {
        isProcessingRef.current = false;
      }, 1000);
    } else {
      // Direct Web RAG + Groq API Fallback
      let aiReply = '';
      try {
        // 1. Fetch document context from local RAG server on port 8000 if active
        let ragContext = '';
        try {
          const ragRes = await fetch('http://127.0.0.1:8000/search', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ question: userText, top_k: 3 }),
          });
          if (ragRes.ok) {
            const ragData = await ragRes.json();
            ragContext = ragData.context || '';
          }
        } catch {
          // RAG server offline, proceed to Groq direct query
        }

        const groqKey = import.meta.env.VITE_GROQ_API_KEY || (import.meta as unknown as { env?: Record<string, string> }).env?.GROQ_API_KEY;
        if (groqKey) {
          const systemInstruction = ragContext
            ? `You are Anjalii AI, a smart and helpful assistant.

Follow this priority order:
1. RAG CONTEXT FIRST: First check the Provided Document Context below. If it contains information relevant to the user's question, synthesize those facts and explain them clearly in your own words.
2. GENERAL AI KNOWLEDGE FALLBACK: If the Provided Document Context does not contain the answer (or for general interactions like chit-chat, coding help, debugging, or advice), use your general AI knowledge to answer helpfully like ChatGPT.

Keep responses concise, friendly, and natural for small interactions.

Provided Document Context:
${ragContext}`
            : `You are Anjalii AI, a smart, friendly, and helpful assistant. Help the user with coding, debugging, suggestions, general knowledge, and casual conversation (like ChatGPT). Keep answers clean, concise, and helpful.`;

          const groqRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${groqKey}`,
            },
            body: JSON.stringify({
              model: 'llama-3.3-70b-versatile',
              messages: [
                { role: 'system', content: systemInstruction },
                { role: 'user', content: userText },
              ],
              temperature: 0.7,
              max_tokens: 350,
            }),
          });

          if (groqRes.ok) {
            const groqData = await groqRes.json();
            aiReply = groqData.choices?.[0]?.message?.content?.trim() || '';
          }
        }
      } catch (e) {
        console.warn('RAG/Groq fetch error:', e);
      }

      if (!aiReply) {
        aiReply = generateOfflineReply(userText);
      }

      addMessage('Aria', aiReply);
      setVoiceStateRef.current('speaking');
      setModeLabel('● ANJALII AI SPEAKING...');
      isSpeakingRef.current = true;
      isProcessingRef.current = false;

      speakText(aiReply, () => {
        isSpeakingRef.current = false;
        isProcessingRef.current = false;
        if (isActiveRef.current) {
          setVoiceStateRef.current('listening');
          setModeLabel('● LISTENING TO YOUR VOICE...');
          setTimeout(() => startListeningLoop(), 300);
        } else {
          setVoiceStateRef.current('idle');
          setModeLabel('READY · TYPE QUESTION OR TAP MIC');
        }
      });
    }
  }, [addMessage, startListeningLoop]);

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
      setLivekitConnected(false);
      setModeLabel('READY · TYPE QUESTION OR TAP MIC');
      return;
    }

    // ── START ──
    isActiveRef.current = true;
    setIsListening(true);
    setVoiceStateRef.current('thinking');
    setModeLabel('INITIALIZING ANJALII VOICE ENGINE...');

    // Start browser mic immediately
    setTimeout(() => startListeningLoop(), 100);

    // Connect to LiveKit agent backend
    const url = localStorage.getItem('livekit_url') || undefined;
    const token = localStorage.getItem('livekit_token') || undefined;
    const success = await connectLiveKit(url, token, {
      onStateChange: (state) => {
        setVoiceStateRef.current(state);
        if (state === 'speaking') {
          setModeLabel('● ANJALII AI SPEAKING...');
        } else if (state === 'listening') {
          setModeLabel('● LISTENING TO YOUR VOICE...');
        } else if (state === 'thinking') {
          setModeLabel('RAG ENGINE THINKING...');
        }
      },
      onTranscript: (who, text) => {
        addMessage(who, text);
        if (who === 'Aria') {
          // Speak out text response as well if web speech is available
          speakText(text);
        }
      },
      onAudioVolume: (vol) => setAudioVolume(vol),
    });

    setLivekitConnected(success);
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
      {/* 60px Floating Dock Sidebar */}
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
                padding: '16px 20px 20px 20px',
                gap: 8,
                width: '100%',
                boxSizing: 'border-box',
              }}
            >
              {/* Greeting */}
              <div style={{ textAlign: 'center', marginBottom: 2 }}>
                <div style={{ fontSize: 9.5, color: 'var(--ink-dim)', letterSpacing: 2.5, textTransform: 'uppercase' }}>
                  ANJALII AI VOICE & RAG SYSTEM
                </div>
                <h1 style={{ fontSize: 20, fontWeight: 700, color: '#ffffff', marginTop: 2 }}>
                  {getGreeting()}
                </h1>
              </div>

              {/* Avatar Orb */}
              <AvatarOrb
                state={voiceState}
                audioVolume={audioVolume}
                onToggleListen={handleMicToggle}
                size={270}
              />

              {/* Status Indicator Label */}
              <div
                style={{
                  fontSize: 10.5,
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
                  gap: 6,
                  marginTop: 2,
                }}
              >
                {voiceState === 'listening' && <Mic size={14} className="animate-pulse" />}
                {voiceState === 'speaking' && <Volume2 size={14} className="animate-pulse" />}
                {modeLabel}
              </div>

              {/* Dedicated Orb Speech Box */}
              <OrbSpeechBox
                voiceState={voiceState}
                latestMessage={latestMessage}
                audioVolume={audioVolume}
                isLiveKitConnected={livekitConnected}
                onReplayVoice={(text) => speakText(text)}
              />

              {/* Status Legend */}
              <div
                style={{
                  display: 'flex',
                  gap: 14,
                  fontSize: 10,
                  color: 'var(--ink-dim)',
                  background: 'rgba(255, 255, 255, 0.025)',
                  padding: '4px 12px',
                  borderRadius: 999,
                  border: '1px solid rgba(255, 255, 255, 0.06)',
                  marginTop: 6,
                }}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#ff006e', display: 'inline-block' }} />
                  Red = Listening
                </span>
                <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#a855f7', display: 'inline-block' }} />
                  Purple = Thinking (RAG)
                </span>
                <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#00ffcc', display: 'inline-block' }} />
                  Green = Speaking (Voice + Text)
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
              <OrbSpeechBox
                voiceState={voiceState}
                latestMessage={latestMessage}
                audioVolume={audioVolume}
                isLiveKitConnected={livekitConnected}
                onReplayVoice={(text) => speakText(text)}
              />
            </div>
          )}
          {activeTab === 'memory' && <MemoryView />}
          {activeTab === 'docs' && <DocumentsView />}
          {activeTab === 'analytics' && <AnalyticsView />}
        </div>

        {/* Footer Command Input Bar */}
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
