import React, { useEffect, useRef } from 'react';
import type { Message } from './TranscriptPanel';

interface ChatViewProps {
  messages: Message[];
}

export const ChatView: React.FC<ChatViewProps> = ({ messages }) => {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  return (
    <div
      style={{
        flex: 1,
        overflowY: 'auto',
        padding: '20px 24px 90px',
        display: 'flex',
        flexDirection: 'column',
        gap: 6,
      }}
    >
      {messages.length === 0 && (
        <div
          style={{
            textAlign: 'center',
            color: 'var(--ink-dim)',
            fontSize: 13,
            marginTop: 80,
            letterSpacing: 0.5,
          }}
        >
          No messages yet — speak or type a prompt for JARVIS.
        </div>
      )}

      {messages.map((m) => {
        const isUser = m.who === 'You';
        return (
          <div
            key={m.id}
            className={isUser ? 'ag-chat-msg-user' : 'ag-chat-msg-ai'}
          >
            <div className={isUser ? 'ag-bubble-user' : 'ag-bubble-ai'}>
              <div
                style={{
                  fontSize: 10,
                  color: isUser ? '#00d4ff' : 'var(--purple-accent)',
                  fontWeight: 600,
                  marginBottom: 4,
                  letterSpacing: 1,
                  textTransform: 'uppercase',
                }}
              >
                {m.who}
              </div>
              <div>{m.text}</div>
            </div>
          </div>
        );
      })}

      <div ref={bottomRef} />
    </div>
  );
};
