import React from 'react';

const PARTICLES = Array.from({ length: 18 }, (_, i) => ({
  id: i,
  x: Math.random() * 100,
  y: Math.random() * 100,
  size: Math.random() * 6 + 3, // Larger, cinematic size 3..9px
  dur: Math.random() * 20 + 15, // Slow movement
  delay: Math.random() * 8,
  color: ['#00d4ff', '#a855f7', '#00ffcc', '#ff006e'][i % 4],
  opacity: Math.random() * 0.4 + 0.15,
}));

export const BackgroundFX: React.FC = () => {
  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        overflow: 'hidden',
        pointerEvents: 'none',
        zIndex: 0,
        background: '#000000',
      }}
    >
      {/* Radial Gradient Aura Blobs */}
      {[
        { w: 650, h: 650, color: 'rgba(0, 212, 255, 0.07)', top: '-200px', left: '15%', dur: '18s', delay: '0s' },
        { w: 550, h: 550, color: 'rgba(168, 85, 247, 0.07)', bottom: '-150px', right: '15%', dur: '22s', delay: '4s' },
        { w: 450, h: 450, color: 'rgba(255, 0, 110, 0.04)', top: '35%', right: '5%', dur: '25s', delay: '8s' },
      ].map((b, i) => (
        <div
          key={i}
          style={{
            position: 'absolute',
            borderRadius: '50%',
            width: b.w,
            height: b.h,
            background: `radial-gradient(circle, ${b.color}, transparent 70%)`,
            filter: 'blur(80px)',
            ...('top' in b ? { top: b.top } : { bottom: b.bottom }),
            ...('left' in b ? { left: b.left } : { right: b.right }),
            animation: `ag-bg-pulse ${b.dur} ease-in-out infinite ${b.delay}`,
          }}
        />
      ))}

      {/* Cybernetic Subtle Grid Overlay */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage:
            'linear-gradient(rgba(0, 212, 255, 0.02) 1px, transparent 1px), linear-gradient(90deg, rgba(0, 212, 255, 0.02) 1px, transparent 1px)',
          backgroundSize: '64px 64px',
        }}
      />

      {/* 18 Cinematic Large Floating Particles */}
      {PARTICLES.map((p) => (
        <div
          key={p.id}
          style={{
            position: 'absolute',
            borderRadius: '50%',
            left: `${p.x}%`,
            top: `${p.y}%`,
            width: `${p.size}px`,
            height: `${p.size}px`,
            background: p.color,
            opacity: p.opacity,
            boxShadow: `0 0 ${p.size * 2}px ${p.color}`,
            animation: `ag-particle-float ${p.dur}s ease-in-out infinite ${p.delay}s`,
          }}
        />
      ))}
    </div>
  );
};
