import React, { useEffect, useRef } from 'react';

export interface Message {
  id: string;
  who: 'You' | 'Aria';
  text: string;
  isSpeaking?: boolean;
}

interface TranscriptPanelProps {
  messages: Message[];
}

export const TranscriptPanel: React.FC<TranscriptPanelProps> = ({ messages }) => {
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (panelRef.current) {
      panelRef.current.scrollTop = panelRef.current.scrollHeight;
    }
  }, [messages]);

  return (
    <div className="transcript" ref={panelRef}>
      {messages.length === 0 ? (
        <div className="msg aria" style={{ opacity: 0.5 }}>
          <span className="who">Aria:</span> "Tap the mic or select a command above — your conversation will appear here."
        </div>
      ) : (
        messages.map((msg) => (
          <div key={msg.id} className={`msg ${msg.who === 'You' ? 'user' : 'aria'}`}>
            <span className="who">{msg.who}:</span> "{msg.text}"
            {msg.isSpeaking && <span className="speaking-tag font-display">〰️ speaking</span>}
          </div>
        ))
      )}
    </div>
  );
};
