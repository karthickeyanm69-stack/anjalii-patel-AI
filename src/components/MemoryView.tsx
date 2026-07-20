import React from 'react';
import { Database } from 'lucide-react';

const MEMORY_CARDS = [
  {
    id: 1,
    tag: 'SYSTEM PREFERENCE',
    title: 'Voice Assistant Default Voice',
    summary: 'Configured female neural TTS synthesis with natural pitch dynamics.',
    score: '99.4%',
    time: 'Today, 10:14',
  },
  {
    id: 2,
    tag: 'USER CONTEXT',
    title: 'User Profile & Preferred Name',
    summary: 'Recognized user as Karthik. Custom greeting sequence initialized.',
    score: '98.8%',
    time: 'Yesterday, 18:30',
  },
  {
    id: 3,
    tag: 'MODEL METRICS',
    title: 'Gemini 1.5 Flash Neural Weights',
    summary: 'Response latency benchmarked at 240ms over SSL protocol.',
    score: '96.2%',
    time: '2 days ago',
  },
  {
    id: 4,
    tag: 'KNOWLEDGE BASE',
    title: 'Anti-Gravity OS Shell Architecture',
    summary: 'React 19 + TanStack Router + Vite + Web Speech API core pipeline.',
    score: '100%',
    time: '2 days ago',
  },
];

export const MemoryView: React.FC = () => {
  return (
    <div style={{ flex: 1, padding: '24px', overflowY: 'auto' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
        <Database size={22} color="#00d4ff" />
        <div>
          <h2 style={{ fontSize: 18, fontWeight: 700, color: '#ffffff' }}>Neural Memory Bank</h2>
          <p style={{ fontSize: 12, color: 'var(--ink-dim)' }}>
            Stored contextual embeddings and memory vectors
          </p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 14 }}>
        {MEMORY_CARDS.map((card) => (
          <div
            key={card.id}
            className="ag-holo-widget"
            style={{
              background: 'rgba(0, 212, 255, 0.025)',
              borderColor: 'rgba(0, 212, 255, 0.18)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <span
                style={{
                  fontSize: 9.5,
                  padding: '2px 8px',
                  borderRadius: 12,
                  background: 'rgba(0, 212, 255, 0.12)',
                  color: '#00d4ff',
                  fontWeight: 600,
                  letterSpacing: 1,
                }}
              >
                {card.tag}
              </span>
              <span style={{ fontSize: 10, color: 'var(--ink-dim)' }}>{card.time}</span>
            </div>
            <h3 style={{ fontSize: 13.5, fontWeight: 600, color: '#ffffff', marginBottom: 6 }}>
              {card.title}
            </h3>
            <p style={{ fontSize: 11.5, color: 'rgba(255,255,255,0.7)', lineHeight: 1.5, marginBottom: 12 }}>
              {card.summary}
            </p>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 10.5 }}>
              <span style={{ color: 'var(--ink-dim)' }}>Embedding Match</span>
              <span style={{ color: '#00ffcc', fontWeight: 600 }}>{card.score}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
