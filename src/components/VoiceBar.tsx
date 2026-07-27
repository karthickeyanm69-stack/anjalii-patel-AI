import React, { useState } from 'react';
import { Mic, Send, Sparkles } from 'lucide-react';
import type { VoiceState } from './StatusBadge';

interface VoiceBarProps {
  isListening: boolean;
  voiceState?: VoiceState;
  audioVolume: number; // 0..100
  onToggleListen: () => void;
  onSubmitText: (text: string) => void;
  quickCmds?: string[];
}

export const VoiceBar: React.FC<VoiceBarProps> = ({
  isListening,
  voiceState = 'idle',
  audioVolume,
  onToggleListen,
  onSubmitText,
  quickCmds = ['Say hello', 'Who are you?', 'Help with coding', 'System status'],
}) => {
  const [inputText, setInputText] = useState('');

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && inputText.trim()) {
      onSubmitText(inputText.trim());
      setInputText('');
    }
  };

  const handleSendClick = () => {
    if (inputText.trim()) {
      onSubmitText(inputText.trim());
      setInputText('');
    }
  };

  // Generate 20 audio-reactive waveform bars
  const WAVE_BARS = Array.from({ length: 20 }, (_, i) => ({
    id: i,
    maxH: 6 + (i % 5) * 4 + (audioVolume > 5 ? (audioVolume / 100) * 18 : 0),
  }));

  return (
    <div style={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
      {/* Quick Command Chips floating above capsule bar */}
      <div
        style={{
          display: 'flex',
          gap: 10,
          justifyContent: 'center',
          flexWrap: 'wrap',
          marginBottom: 2,
        }}
      >
        {quickCmds.map((cmd) => (
          <div
            key={cmd}
            className="ag-qcmd-chip"
            onClick={() => onSubmitText(cmd)}
            title={`Click to ask: "${cmd}"`}
          >
            <Sparkles size={11} style={{ opacity: 0.7, marginRight: 4 }} />
            {cmd}
          </div>
        ))}
      </div>

      {/* ChatGPT Voice Mode Glass Capsule Bar */}
      <div className="ag-voice-capsule-bar">
        {/* Glowing Mic Button */}
        <div
          className={`ag-mic-btn-large ${isListening ? 'listening' : ''}`}
          onClick={onToggleListen}
          title={isListening ? 'Stop listening' : 'Start microphone listening'}
        >
          <Mic size={20} />
        </div>

        {/* Audio Reactive Waveform */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 2.5,
            height: 26,
            flexShrink: 0,
          }}
          title={isListening ? 'Microphone audio volume' : 'Microphone idle'}
        >
          {WAVE_BARS.map((b) => {
            const barHeight = isListening ? Math.max(4, b.maxH) : 3;
            return (
              <div
                key={b.id}
                style={{
                  width: 2.5,
                  borderRadius: 2,
                  background: isListening
                    ? voiceState === 'speaking'
                      ? 'linear-gradient(to top, #00ffcc, #00ffff)'
                      : 'linear-gradient(to top, #ff006e, #a855f7)'
                    : 'rgba(255, 255, 255, 0.15)',
                  height: `${barHeight}px`,
                  transition: 'height 0.08s ease',
                }}
              />
            );
          })}
        </div>

        {/* Text Input */}
        <input
          className="ag-voice-input"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ask Anjalii AI anything or type a prompt..."
        />

        {/* Submit Button */}
        {inputText.trim() ? (
          <div
            onClick={handleSendClick}
            style={{
              width: 36,
              height: 36,
              borderRadius: '50%',
              background: 'linear-gradient(135deg, #00d4ff, #00ffcc)',
              color: '#000000',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              flexShrink: 0,
              boxShadow: '0 0 16px rgba(0, 212, 255, 0.6)',
            }}
          >
            <Send size={15} />
          </div>
        ) : (
          <span
            style={{
              fontSize: 10,
              color: 'var(--ink-dim)',
              letterSpacing: 1,
              flexShrink: 0,
              fontWeight: 600,
            }}
          >
            ENTER ↵
          </span>
        )}
      </div>
    </div>
  );
};
