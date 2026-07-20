import React, { useState } from 'react';
import { Mic, Send } from 'lucide-react';

interface VoiceBarProps {
  isListening: boolean;
  audioVolume: number; // 0..100
  onToggleListen: () => void;
  onSubmitText: (text: string) => void;
  quickCmds?: string[];
}

export const VoiceBar: React.FC<VoiceBarProps> = ({
  isListening,
  audioVolume,
  onToggleListen,
  onSubmitText,
  quickCmds = ['Analyze system', 'Show reports', 'Run diagnostics', 'Schedule meeting'],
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

  // Generate 24 audio-reactive waveform bars
  const WAVE_BARS = Array.from({ length: 24 }, (_, i) => ({
    id: i,
    maxH: 6 + (i % 5) * 4 + (audioVolume > 5 ? (audioVolume / 100) * 16 : 0),
  }));

  return (
    <div style={{ position: 'absolute', bottom: 12, left: 20, right: 20, zIndex: 15 }}>
      {/* Quick Command Chips floating above bar */}
      <div
        style={{
          display: 'flex',
          gap: 8,
          marginBottom: 10,
          justifyContent: 'center',
          flexWrap: 'wrap',
        }}
      >
        {quickCmds.map((cmd) => (
          <div
            key={cmd}
            className="ag-qcmd-chip"
            onClick={() => onSubmitText(cmd)}
          >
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
          title={isListening ? 'Stop listening' : 'Start voice mode'}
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
                    ? 'linear-gradient(to top, #00d4ff, #00ffcc)'
                    : 'rgba(255, 255, 255, 0.15)',
                  height: `${barHeight}px`,
                  transition: 'height 0.1s ease',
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
          placeholder="Ask JARVIS anything..."
        />

        {/* Submit Button */}
        {inputText.trim() ? (
          <div
            onClick={handleSendClick}
            style={{
              width: 34,
              height: 34,
              borderRadius: '50%',
              background: '#00d4ff',
              color: '#000000',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              flexShrink: 0,
              boxShadow: '0 0 12px #00d4ff',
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
            }}
          >
            ENTER ↵
          </span>
        )}
      </div>
    </div>
  );
};
