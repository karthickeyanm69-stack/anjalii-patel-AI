import React from 'react';

export type VoiceState = 'idle' | 'listening' | 'speaking' | 'thinking';

interface StatusBadgeProps {
  state: VoiceState;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ state }) => {
  return (
    <div className="status-badge">
      <div className={`status-dot ${state}`} />
      <span style={{ fontSize: '11px', fontWeight: 500 }}>{state}</span>
    </div>
  );
};
