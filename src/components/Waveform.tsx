import React from 'react';

interface WaveformProps {
  isActive: boolean;
}

export const Waveform: React.FC<WaveformProps> = ({ isActive }) => {
  const barCount = 20;

  return (
    <div className={`waveform ${isActive ? 'active' : ''}`}>
      {Array.from({ length: barCount }).map((_, i) => (
        <div
          key={i}
          className="bar"
          style={{
            animationDelay: `${i * 0.05}s`,
            // Set slight height variations to look more natural when idle
            height: isActive ? undefined : `${5 + (i % 3) * 2}px`,
          }}
        />
      ))}
    </div>
  );
};
