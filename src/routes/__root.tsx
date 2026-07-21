import { createRootRoute, Outlet } from '@tanstack/react-router';
import React, { useState, useEffect } from 'react';
import { BackgroundFX } from '../components/BackgroundFX';
import { StatusBadge, type VoiceState } from '../components/StatusBadge';
import { Settings } from 'lucide-react';

export interface RouteContext {
  voiceState: VoiceState;
  setVoiceState: React.Dispatch<React.SetStateAction<VoiceState>>;
}

export const VoiceContext = React.createContext<RouteContext | undefined>(undefined);

export const Route = createRootRoute({
  component: RootComponent,
});

function RootComponent() {
  const [voiceState, setVoiceState] = useState<VoiceState>('idle');
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  // LiveKit Configuration
  const [livekitUrl, setLivekitUrl] = useState(() => {
    return localStorage.getItem('livekit_url') || '';
  });

  const [livekitToken, setLivekitToken] = useState(() => {
    return localStorage.getItem('livekit_token') || '';
  });

  // Modal state
  const [modalUrl, setModalUrl] = useState(livekitUrl);
  const [modalToken, setModalToken] = useState(livekitToken);

  useEffect(() => {
    if (isSettingsOpen) {
      setModalUrl(livekitUrl);
      setModalToken(livekitToken);
    }
  }, [isSettingsOpen, livekitUrl, livekitToken]);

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
              borderBottom: '1px solid rgba(0, 212, 255, 0.08)',
              background: 'rgba(0, 0, 0, 0.35)',
              backdropFilter: 'blur(16px)',
              zIndex: 10,
              flexShrink: 0,
            }}
          >
            <div>
              <div style={{ fontSize: 9.5, color: 'var(--ink-dim)', letterSpacing: 2.5, textTransform: 'uppercase' }}>
                ANTI-GRAVITY OS · LIVEKIT INTERFACE
              </div>
              <div style={{ fontSize: 13, color: '#ffffff', fontWeight: 600, marginTop: 1, letterSpacing: 0.5 }}>
                ANJALII PATHTHII
              </div>
            </div>

            <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
              <StatusBadge state={voiceState} />
              <button
                onClick={() => setIsSettingsOpen(true)}
                className="ag-nav-btn"
                style={{ width: 34, height: 34, borderRadius: 10 }}
                title="LiveKit Settings"
              >
                <Settings size={16} />
              </button>
            </div>
          </header>

          <main style={{ flex: 1, display: 'flex', overflow: 'hidden', position: 'relative' }}>
            <Outlet />
          </main>
        </div>
      </VoiceContext.Provider>

      {/* LiveKit Settings Modal */}
      {isSettingsOpen && (
        <div className="settings-modal-backdrop" onClick={() => setIsSettingsOpen(false)}>
          <div className="settings-modal-content" onClick={(e) => e.stopPropagation()}>
            <h3 className="font-display" style={{ fontSize: '18px', fontWeight: 600, color: '#ffffff' }}>
              LiveKit Voice Configuration
            </h3>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label style={{ fontSize: '12px', color: 'var(--ink-dim)' }}>LiveKit Server URL</label>
              <input
                type="text"
                className="settings-input"
                placeholder="wss://your-project.livekit.cloud"
                value={modalUrl}
                onChange={(e) => setModalUrl(e.target.value)}
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label style={{ fontSize: '12px', color: 'var(--ink-dim)' }}>LiveKit Access Token</label>
              <textarea
                className="settings-input"
                placeholder="Paste LiveKit Token JWT..."
                style={{ height: '80px', resize: 'vertical', fontFamily: 'monospace', fontSize: '11px' }}
                value={modalToken}
                onChange={(e) => setModalToken(e.target.value)}
              />
            </div>

            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '10px' }}>
              <button className="settings-btn" onClick={() => setIsSettingsOpen(false)}>
                Cancel
              </button>
              <button
                className="settings-btn primary"
                onClick={() => {
                  const u = modalUrl.trim();
                  const t = modalToken.trim();
                  localStorage.setItem('livekit_url', u);
                  localStorage.setItem('livekit_token', t);
                  setLivekitUrl(u);
                  setLivekitToken(t);
                  setIsSettingsOpen(false);
                }}
              >
                Save Config
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default RootComponent;
