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

  // Provider: gemini or ollama
  const [provider, setProvider] = useState<'gemini' | 'ollama'>(() => {
    return (localStorage.getItem('ai_provider') as 'gemini' | 'ollama') || 'gemini';
  });

  const [apiKey, setApiKey] = useState(() => {
    return localStorage.getItem('gemini_api_key') || '';
  });

  // Ollama settings
  const ollamaUrl = localStorage.getItem('ollama_url') || 'http://localhost:11434';
  const ollamaModel = localStorage.getItem('ollama_model') || 'llama3';

  // Modal temporary states
  const [modalProvider, setModalProvider] = useState<'gemini' | 'ollama'>(provider);
  const [modalKey, setModalKey] = useState(apiKey);
  const [modalOllamaUrl, setModalOllamaUrl] = useState(ollamaUrl);
  const [modalOllamaModel, setModalOllamaModel] = useState(ollamaModel);

  useEffect(() => {
    if (isSettingsOpen) {
      setModalProvider(provider);
      setModalKey(apiKey);
      setModalOllamaUrl(ollamaUrl);
      setModalOllamaModel(ollamaModel);
    }
  }, [isSettingsOpen, provider, apiKey, ollamaUrl, ollamaModel]);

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
                ANTI-GRAVITY OS · JARVIS INTERFACE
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
                title="AI Settings"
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

      {/* Settings Modal */}
      {isSettingsOpen && (
        <div className="settings-modal-backdrop" onClick={() => setIsSettingsOpen(false)}>
          <div className="settings-modal-content" onClick={(e) => e.stopPropagation()}>
            <h3 className="font-display" style={{ fontSize: '18px', fontWeight: 600, color: '#ffffff' }}>
              AI Configuration
            </h3>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label style={{ fontSize: '12px', color: 'var(--ink-dim)' }}>AI Provider</label>
              <select
                className="settings-input"
                style={{ cursor: 'pointer' }}
                value={modalProvider}
                onChange={(e) => setModalProvider(e.target.value as 'gemini' | 'ollama')}
              >
                <option value="gemini">Google Gemini</option>
                <option value="ollama">Ollama (Local / Llama)</option>
              </select>
            </div>

            {modalProvider === 'gemini' ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label style={{ fontSize: '12px', color: 'var(--ink-dim)' }}>Gemini API Key</label>
                <input
                  type="password"
                  className="settings-input"
                  placeholder="AIzaSy..."
                  value={modalKey}
                  onChange={(e) => setModalKey(e.target.value)}
                />
              </div>
            ) : (
              <>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <label style={{ fontSize: '12px', color: 'var(--ink-dim)' }}>Ollama Base URL</label>
                  <input
                    type="text"
                    className="settings-input"
                    value={modalOllamaUrl}
                    onChange={(e) => setModalOllamaUrl(e.target.value)}
                  />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <label style={{ fontSize: '12px', color: 'var(--ink-dim)' }}>Ollama Model</label>
                  <input
                    type="text"
                    className="settings-input"
                    value={modalOllamaModel}
                    onChange={(e) => setModalOllamaModel(e.target.value)}
                  />
                </div>
              </>
            )}

            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '10px' }}>
              <button className="settings-btn" onClick={() => setIsSettingsOpen(false)}>
                Cancel
              </button>
              <button
                className="settings-btn primary"
                onClick={() => {
                  localStorage.setItem('ai_provider', modalProvider);
                  if (modalProvider === 'gemini') {
                    const trimmed = modalKey.trim();
                    localStorage.setItem('gemini_api_key', trimmed);
                    setApiKey(trimmed);
                  } else {
                    localStorage.setItem('ollama_url', modalOllamaUrl.trim());
                    localStorage.setItem('ollama_model', modalOllamaModel.trim());
                  }
                  setProvider(modalProvider);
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
