import { createRootRoute, Outlet } from '@tanstack/react-router';
import React, { useState, useEffect } from 'react';
import { BackgroundFX } from '../components/BackgroundFX';
import { StatusBadge, type VoiceState } from '../components/StatusBadge';
import { Settings, X, Cpu, Mic, Sliders, CheckCircle } from 'lucide-react';

export interface RouteContext {
  voiceState: VoiceState;
  setVoiceState: React.Dispatch<React.SetStateAction<VoiceState>>;
}

export const VoiceContext = React.createContext<RouteContext | undefined>(undefined);

export const Route = createRootRoute({
  component: RootComponent,
});

type SettingsTab = 'connection' | 'voice' | 'assistant';

function RootComponent() {
  const [voiceState, setVoiceState] = useState<VoiceState>('idle');
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<SettingsTab>('connection');
  const [showSavedToast, setShowSavedToast] = useState(false);

  // Settings State with sensible defaults so nothing is ever blank or empty
  const [livekitUrl, setLivekitUrl] = useState(() => {
    return (
      localStorage.getItem('livekit_url') ||
      import.meta.env.VITE_LIVEKIT_URL ||
      'wss://anjalii-ai-u4w21vc9.livekit.cloud'
    );
  });

  const [livekitApiKey, setLivekitApiKey] = useState(() => {
    return (
      localStorage.getItem('livekit_api_key') ||
      import.meta.env.VITE_LIVEKIT_API_KEY ||
      'APIozAD2moSEPzU'
    );
  });

  const [livekitApiSecret, setLivekitApiSecret] = useState(() => {
    return (
      localStorage.getItem('livekit_api_secret') ||
      import.meta.env.VITE_LIVEKIT_API_SECRET ||
      'CKUMefXxNECkqDIq3KSBqYYg6DTP19jGAilit8J5Dx5'
    );
  });

  const [voiceModel, setVoiceModel] = useState(() => {
    return localStorage.getItem('voice_model') || 'Puck';
  });

  const [speechEngine, setSpeechEngine] = useState(() => {
    return localStorage.getItem('speech_engine') || 'hybrid';
  });

  const [assistantName, setAssistantName] = useState(() => {
    return localStorage.getItem('assistant_name') || 'Aria';
  });

  const [speechRate, setSpeechRate] = useState(() => {
    return localStorage.getItem('speech_rate') || '1.0';
  });

  const [instructions, setInstructions] = useState(() => {
    return (
      localStorage.getItem('system_instructions') ||
      'You are Aria, an intelligent and friendly AI voice assistant. Respond concisely, naturally, and clearly.'
    );
  });

  // Sync state when opening modal
  useEffect(() => {
    if (isSettingsOpen) {
      setShowSavedToast(false);
    }
  }, [isSettingsOpen]);

  const handleSave = () => {
    localStorage.setItem('livekit_url', livekitUrl.trim());
    localStorage.setItem('livekit_api_key', livekitApiKey.trim());
    localStorage.setItem('livekit_api_secret', livekitApiSecret.trim());
    localStorage.setItem('voice_model', voiceModel);
    localStorage.setItem('speech_engine', speechEngine);
    localStorage.setItem('assistant_name', assistantName.trim());
    localStorage.setItem('speech_rate', speechRate);
    localStorage.setItem('system_instructions', instructions.trim());

    setShowSavedToast(true);
    setTimeout(() => {
      setShowSavedToast(false);
      setIsSettingsOpen(false);
    }, 900);
  };

  return (
    <div style={{ width: '100vw', height: '100vh', display: 'flex', overflow: 'hidden', position: 'relative' }}>
      <BackgroundFX />

      <VoiceContext.Provider value={{ voiceState, setVoiceState }}>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', position: 'relative', zIndex: 5 }}>
          {/* Top Bar Header */}
          <header
            style={{
              padding: '12px 24px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              borderBottom: '1px solid rgba(0, 212, 255, 0.1)',
              background: 'rgba(5, 12, 22, 0.65)',
              backdropFilter: 'blur(20px)',
              zIndex: 10,
              flexShrink: 0,
            }}
          >
            <div>
              <div style={{ fontSize: 9.5, color: 'var(--ink-dim)', letterSpacing: 2.5, textTransform: 'uppercase' }}>
                ANTI-GRAVITY OS · LIVEKIT VOICE ENGINE
              </div>
              <div style={{ fontSize: 13, color: '#ffffff', fontWeight: 600, marginTop: 1, letterSpacing: 0.5 }}>
                {assistantName} AI Assistant
              </div>
            </div>

            <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
              <StatusBadge state={voiceState} />
              <button
                onClick={() => setIsSettingsOpen(true)}
                className="ag-nav-btn"
                style={{ width: 36, height: 36, borderRadius: 10, color: '#00d4ff' }}
                title="AI Settings & LiveKit Configuration"
              >
                <Settings size={18} />
              </button>
            </div>
          </header>

          <main style={{ flex: 1, display: 'flex', overflow: 'hidden', position: 'relative' }}>
            <Outlet />
          </main>
        </div>
      </VoiceContext.Provider>

      {/* Comprehensive Glassmorphic AI Settings Modal */}
      {isSettingsOpen && (
        <div className="settings-modal-backdrop" onClick={() => setIsSettingsOpen(false)}>
          <div className="settings-modal-content" onClick={(e) => e.stopPropagation()}>
            {/* Modal Header */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <h3 className="font-display" style={{ fontSize: '18px', fontWeight: 700, color: '#ffffff' }}>
                  AI System & Voice Settings
                </h3>
                <p style={{ fontSize: '11px', color: 'var(--ink-dim)', marginTop: 2 }}>
                  Configure LiveKit Cloud parameters, Voice models, and AI Assistant preferences.
                </p>
              </div>
              <div
                onClick={() => setIsSettingsOpen(false)}
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: '50%',
                  background: 'rgba(255, 255, 255, 0.06)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  color: 'rgba(255, 255, 255, 0.6)',
                }}
              >
                <X size={16} />
              </div>
            </div>

            {/* Navigation Category Tabs */}
            <div
              style={{
                display: 'flex',
                gap: 6,
                background: 'rgba(0, 0, 0, 0.3)',
                padding: 4,
                borderRadius: 12,
                border: '1px solid rgba(0, 212, 255, 0.15)',
              }}
            >
              <button
                className={`settings-tab-btn ${activeTab === 'connection' ? 'active' : ''}`}
                onClick={() => setActiveTab('connection')}
                style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}
              >
                <Cpu size={14} /> Connection
              </button>
              <button
                className={`settings-tab-btn ${activeTab === 'voice' ? 'active' : ''}`}
                onClick={() => setActiveTab('voice')}
                style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}
              >
                <Mic size={14} /> Voice & Audio
              </button>
              <button
                className={`settings-tab-btn ${activeTab === 'assistant' ? 'active' : ''}`}
                onClick={() => setActiveTab('assistant')}
                style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}
              >
                <Sliders size={14} /> AI Agent
              </button>
            </div>

            {/* TAB 1: LiveKit Connection Settings */}
            {activeTab === 'connection' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <label style={{ fontSize: 12, fontWeight: 600, color: '#00d4ff' }}>LiveKit Server WebSocket URL</label>
                  <input
                    type="text"
                    className="settings-input"
                    placeholder="wss://anjalii-ai-u4w21vc9.livekit.cloud"
                    value={livekitUrl}
                    onChange={(e) => setLivekitUrl(e.target.value)}
                  />
                  <span style={{ fontSize: 10.5, color: 'var(--ink-dim)' }}>
                    LiveKit Cloud WebSocket endpoint used by LiveKit Agent SDK.
                  </span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <label style={{ fontSize: 12, fontWeight: 600, color: '#00d4ff' }}>LiveKit API Key</label>
                  <input
                    type="text"
                    className="settings-input"
                    placeholder="APIozAD2moSEPzU"
                    value={livekitApiKey}
                    onChange={(e) => setLivekitApiKey(e.target.value)}
                  />
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <label style={{ fontSize: 12, fontWeight: 600, color: '#00d4ff' }}>LiveKit API Secret</label>
                  <input
                    type="password"
                    className="settings-input"
                    placeholder="••••••••••••••••••••••••••••••••"
                    value={livekitApiSecret}
                    onChange={(e) => setLivekitApiSecret(e.target.value)}
                  />
                </div>
              </div>
            )}

            {/* TAB 2: Voice & Audio Controls */}
            {activeTab === 'voice' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <label style={{ fontSize: 12, fontWeight: 600, color: '#00d4ff' }}>Voice Model Character</label>
                  <select
                    className="settings-select"
                    value={voiceModel}
                    onChange={(e) => setVoiceModel(e.target.value)}
                  >
                    <option value="Puck">Puck (Gemini Realtime Male - Friendly)</option>
                    <option value="Aoede">Aoede (Gemini Realtime Female - Deep & Natural)</option>
                    <option value="Charon">Charon (Gemini Male - Deep Bass)</option>
                    <option value="Kore">Kore (Gemini Female - Energetic)</option>
                    <option value="Fenrir">Fenrir (Gemini Male - Authoritative)</option>
                  </select>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <label style={{ fontSize: 12, fontWeight: 600, color: '#00d4ff' }}>Voice Speech Rate (Speed)</label>
                  <select
                    className="settings-select"
                    value={speechRate}
                    onChange={(e) => setSpeechRate(e.target.value)}
                  >
                    <option value="0.85">0.85x (Slower & Clear)</option>
                    <option value="1.0">1.0x (Normal Pace)</option>
                    <option value="1.15">1.15x (Faster)</option>
                    <option value="1.3">1.3x (Rapid Speech)</option>
                  </select>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <label style={{ fontSize: 12, fontWeight: 600, color: '#00d4ff' }}>Speech Engine Mode</label>
                  <select
                    className="settings-select"
                    value={speechEngine}
                    onChange={(e) => setSpeechEngine(e.target.value)}
                  >
                    <option value="hybrid">Auto Hybrid (LiveKit Realtime Agent + WebSpeech Fallback)</option>
                    <option value="livekit">LiveKit Agent Only</option>
                    <option value="webspeech">Browser Web Speech API Only</option>
                  </select>
                </div>
              </div>
            )}

            {/* TAB 3: AI Assistant & Persona */}
            {activeTab === 'assistant' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <label style={{ fontSize: 12, fontWeight: 600, color: '#00d4ff' }}>AI Assistant Display Name</label>
                  <input
                    type="text"
                    className="settings-input"
                    value={assistantName}
                    onChange={(e) => setAssistantName(e.target.value)}
                  />
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <label style={{ fontSize: 12, fontWeight: 600, color: '#00d4ff' }}>System Prompt & Personality</label>
                  <textarea
                    className="settings-input"
                    rows={4}
                    style={{ resize: 'vertical' }}
                    value={instructions}
                    onChange={(e) => setInstructions(e.target.value)}
                  />
                </div>
              </div>
            )}

            {/* Save Toast Feedback */}
            {showSavedToast && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  background: 'rgba(0, 255, 204, 0.15)',
                  border: '1px solid #00ffcc',
                  color: '#00ffcc',
                  padding: '8px 14px',
                  borderRadius: 10,
                  fontSize: 12,
                  fontWeight: 600,
                }}
              >
                <CheckCircle size={16} /> Configuration saved successfully!
              </div>
            )}

            {/* Footer Action Buttons */}
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 10 }}>
              <button className="settings-btn" onClick={() => setIsSettingsOpen(false)}>
                Cancel
              </button>
              <button className="settings-btn primary" onClick={handleSave}>
                Save Settings
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default RootComponent;
