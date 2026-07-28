import React, { useState } from 'react';
import { Volume2, Copy, Check, Sparkles, Cpu, Mic, BrainCircuit } from 'lucide-react';
import type { VoiceState } from './StatusBadge';
import type { Message } from './TranscriptPanel';

interface OrbSpeechBoxProps {
  voiceState: VoiceState;
  latestMessage: Message | null;
  audioVolume?: number;
  isLiveKitConnected?: boolean;
  onReplayVoice?: (text: string) => void;
}

export const OrbSpeechBox: React.FC<OrbSpeechBoxProps> = ({
  voiceState,
  latestMessage,
  audioVolume = 0,
  isLiveKitConnected = false,
  onReplayVoice,
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    if (!latestMessage?.text) return;
    navigator.clipboard.writeText(latestMessage.text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const getStatusColor = () => {
    switch (voiceState) {
      case 'listening':
        return '#ff006e';
      case 'thinking':
        return '#a855f7';
      case 'speaking':
        return '#00ffcc';
      default:
        return '#00d4ff';
    }
  };

  const getHeaderTitle = () => {
    if (voiceState === 'listening') return 'LIVE VOICE INPUT DETECTED';
    if (voiceState === 'thinking') return 'RAG & AI ENGINE PROCESSING...';
    if (voiceState === 'speaking') return 'ANJALII AI SPEAKING';
    if (latestMessage?.who === 'You') return 'YOUR QUESTION';
    return 'ANJALII AI RESPONSE';
  };

  const statusColor = getStatusColor();

  return (
    <div
      style={{
        width: '100%',
        maxWidth: '560px',
        margin: '6px auto',
        borderRadius: '20px',
        background: 'rgba(5, 14, 28, 0.85)',
        border: `1px solid ${statusColor}44`,
        backdropFilter: 'blur(24px)',
        boxShadow: `0 10px 35px rgba(0, 0, 0, 0.65), 0 0 20px ${statusColor}18`,
        padding: '14px 20px',
        transition: 'all 0.35s cubic-bezier(0.16, 1, 0.3, 1)',
        position: 'relative',
        boxSizing: 'border-box',
      }}
    >
      {/* Top Ambient Glow Bar */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: '15%',
          right: '15%',
          height: '2px',
          background: `linear-gradient(90deg, transparent, ${statusColor}, transparent)`,
          boxShadow: `0 0 12px ${statusColor}`,
        }}
      />

      {/* Header Row */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '10px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div
            style={{
              width: 8,
              height: 8,
              borderRadius: '50%',
              background: statusColor,
              boxShadow: `0 0 10px ${statusColor}`,
              animation: voiceState !== 'idle' ? 'ag-bg-pulse 1.2s infinite' : 'none',
            }}
          />
          <span
            style={{
              fontSize: 10,
              fontWeight: 700,
              letterSpacing: 2,
              color: statusColor,
              textTransform: 'uppercase',
              display: 'flex',
              alignItems: 'center',
              gap: 5,
            }}
          >
            {voiceState === 'thinking' && <BrainCircuit size={13} className="animate-spin" />}
            {voiceState === 'speaking' && <Volume2 size={13} className="animate-pulse" />}
            {voiceState === 'listening' && <Mic size={13} className="animate-pulse" />}
            {getHeaderTitle()}
          </span>
        </div>

        {/* Engine Badge */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 4,
            fontSize: 9.5,
            padding: '3px 9px',
            borderRadius: 999,
            background: 'rgba(255, 255, 255, 0.05)',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            color: 'var(--ink-dim)',
          }}
        >
          <Cpu size={10} style={{ color: isLiveKitConnected ? '#00ffcc' : '#a855f7' }} />
          <span>{isLiveKitConnected ? 'LiveKit RAG Agent' : 'Voice & Text AI'}</span>
        </div>
      </div>

      {/* Message Content Area */}
      <div style={{ minHeight: '38px', display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%' }}>
        {voiceState === 'thinking' ? (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              color: '#a855f7',
              fontSize: 13.5,
              fontWeight: 500,
              padding: '6px 0',
            }}
          >
            <Sparkles size={16} className="animate-spin" />
            <span>Analyzing request with RAG knowledge & context...</span>
          </div>
        ) : latestMessage ? (
          <div style={{ width: '100%', maxHeight: '110px', overflowY: 'auto', paddingRight: '4px' }}>
            <p
              style={{
                fontSize: '13.5px',
                lineHeight: '1.5',
                color: latestMessage.who === 'You' ? 'rgba(255,255,255,0.85)' : '#ffffff',
                fontWeight: 500,
                textAlign: 'left',
                margin: 0,
              }}
            >
              <span
                style={{
                  fontSize: '10px',
                  fontWeight: 700,
                  letterSpacing: '1px',
                  color: latestMessage.who === 'You' ? '#ff006e' : '#00ffcc',
                  marginRight: '8px',
                  textTransform: 'uppercase',
                }}
              >
                [{latestMessage.who === 'You' ? 'User' : 'Anjalii'}]:
              </span>
              "{latestMessage.text}"
            </p>
          </div>
        ) : (
          <p style={{ fontSize: 13, color: 'var(--ink-dim)', fontStyle: 'italic', margin: 0 }}>
            Ask anything or speak to Anjalii AI...
          </p>
        )}
      </div>

      {/* Footer Controls & Voice Visualizer */}
      {latestMessage && voiceState !== 'thinking' && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginTop: '12px',
            paddingTop: '10px',
            borderTop: '1px solid rgba(255, 255, 255, 0.06)',
          }}
        >
          {/* Spoken audio reactivity bars */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
            {Array.from({ length: 8 }).map((_, i) => {
              const height = voiceState === 'speaking' ? Math.max(4, (audioVolume % (i + 5)) * 3 + 6) : 3;
              return (
                <div
                  key={i}
                  style={{
                    width: 3,
                    height: `${height}px`,
                    borderRadius: 2,
                    background: voiceState === 'speaking' ? '#00ffcc' : 'rgba(255,255,255,0.2)',
                    transition: 'height 0.15s ease',
                  }}
                />
              );
            })}
            <span style={{ fontSize: 10, color: 'var(--ink-dim)', marginLeft: 6 }}>
              {voiceState === 'speaking' ? 'Voice Output Active' : 'Text & Voice Ready'}
            </span>
          </div>

          {/* Action Buttons */}
          <div style={{ display: 'flex', gap: 8 }}>
            {latestMessage.who === 'Aria' && onReplayVoice && (
              <button
                onClick={() => onReplayVoice(latestMessage.text)}
                style={{
                  background: 'rgba(255, 255, 255, 0.05)',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  color: 'var(--ink)',
                  borderRadius: 8,
                  padding: '4px 10px',
                  fontSize: 11,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 5,
                  transition: 'all 0.2s ease',
                }}
                title="Replay Voice Response"
              >
                <Volume2 size={12} style={{ color: '#00ffcc' }} />
                Replay Voice
              </button>
            )}

            <button
              onClick={handleCopy}
              style={{
                background: 'rgba(255, 255, 255, 0.05)',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                color: 'var(--ink)',
                borderRadius: 8,
                padding: '4px 10px',
                fontSize: 11,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 5,
                transition: 'all 0.2s ease',
              }}
              title="Copy response text"
            >
              {copied ? <Check size={12} style={{ color: '#00ffcc' }} /> : <Copy size={12} />}
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
