import { createRoute } from '@tanstack/react-router';
import React, { useCallback, useEffect, useState } from 'react';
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
import {
  connectLiveKit,
  disconnectLiveKit,
  sendLiveKitTextMessage,
  isLiveKitConnected,
} from '../services/livekit';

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
      text: 'Anti-Gravity OS online with LiveKit Voice Engine. Tap the orb or mic to connect.',
    },
  ]);

  const [isListening, setIsListening] = useState(false);
  const [audioVolume, setAudioVolume] = useState(0);

  const getGreeting = () => {
    const h = new Date().getHours();
    return h < 12 ? 'Good morning, Karthik' : h < 18 ? 'Good afternoon, Karthik' : 'Good evening, Karthik';
  };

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

  // ─── Toggle LiveKit Connection ────────────────────────────────────
  const handleMicToggle = useCallback(async () => {
    if (isLiveKitConnected() || isListening) {
      await disconnectLiveKit();
      setIsListening(false);
      setVoiceState('idle');
      setAudioVolume(0);
      return;
    }

    const url = localStorage.getItem('livekit_url') || '';
    const token = localStorage.getItem('livekit_token') || '';

    if (!url || !token) {
      addMessage(
        'Aria',
        'LiveKit credentials missing. Please tap the ⚙ settings icon and enter your LiveKit Server URL and Token.'
      );
      return;
    }

    setIsListening(true);
    setVoiceState('thinking');

    const success = await connectLiveKit(url, token, {
      onStateChange: (state) => {
        setVoiceState(state);
        if (state === 'idle') {
          setIsListening(false);
        } else {
          setIsListening(true);
        }
      },
      onTranscript: (who, text) => {
        addMessage(who, text);
      },
      onAudioVolume: (vol) => {
        setAudioVolume(vol);
      },
      onError: (err) => {
        addMessage('Aria', err);
        setIsListening(false);
        setVoiceState('idle');
      },
    });

    if (!success) {
      setIsListening(false);
      setVoiceState('idle');
    }
  }, [isListening, setVoiceState, addMessage]);

  // ─── Handle Text Input (Data Channel to LiveKit) ────────────────────
  const handleUserQuery = useCallback(
    async (text: string) => {
      addMessage('You', text);

      if (isLiveKitConnected()) {
        await sendLiveKitTextMessage(text);
      } else {
        addMessage(
          'Aria',
          'Not connected to LiveKit room. Please tap the mic or orb to connect to your LiveKit Agent.'
        );
      }
    },
    [addMessage]
  );

  // Disconnect LiveKit on component unmount
  useEffect(() => {
    return () => {
      disconnectLiveKit();
    };
  }, []);

  return (
    <div style={{ flex: 1, display: 'flex', width: '100%', height: '100%', overflow: 'hidden' }}>
      {/* 60px Floating Apple Vision Pro Style Dock */}
      <Sidebar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onOpenSettings={() => {
          const btn = document.querySelector('header button') as HTMLButtonElement;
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
                SYSTEM STATUS · LIVEKIT VOICE AGENT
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
                ? '● LIVEKIT CONNECTED · LISTENING'
                : voiceState === 'thinking'
                ? 'CONNECTING TO LIVEKIT...'
                : voiceState === 'speaking'
                ? 'AGENT SPEAKING...'
                : 'READY · TAP ORB TO CONNECT LIVEKIT'}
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
              LIVEKIT VOICE MODE ACTIVE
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
