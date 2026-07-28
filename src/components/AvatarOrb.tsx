import React, { useEffect, useState } from 'react';
import type { VoiceState } from './StatusBadge';

interface AvatarOrbProps {
  state: VoiceState;
  audioVolume?: number; // Live mic volume 0..100
  onToggleListen?: () => void;
  size?: number; // Container size in px (default: 300)
}

export const AvatarOrb: React.FC<AvatarOrbProps> = ({
  state,
  audioVolume = 0,
  onToggleListen,
  size = 300,
}) => {
  // Cursor tracking for interactive eyes & orb parallax
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [isJumping, setIsJumping] = useState(false);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      const centerX = window.innerWidth / 2;
      const centerY = window.innerHeight / 2;
      const normX = (e.clientX - centerX) / centerX;
      const normY = (e.clientY - centerY) / centerY;
      setMousePos({ x: normX, y: normY });
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  // Trigger happy jump on click / tap
  const handleOrbClick = () => {
    setIsJumping(true);
    setTimeout(() => setIsJumping(false), 800);
    if (onToggleListen) onToggleListen();
  };

  // Trigger happy jump whenever speaking state starts (answering query)
  useEffect(() => {
    if (state === 'speaking') {
      setIsJumping(true);
      const timer = setTimeout(() => setIsJumping(false), 850);
      return () => clearTimeout(timer);
    }
  }, [state]);

  // Eye position offsets following cursor
  const eyeOffsetX = mousePos.x * 18;
  const eyeOffsetY = mousePos.y * 16;

  // Audio reactivity scale boost
  const scaleBoost = 1 + (audioVolume / 100) * 0.18;

  const getBackgroundGradient = () => {
    if (state === 'listening') {
      return 'conic-gradient(from 45deg, #ff0055, #ff5500, #ffcc00, #00ffaa, #00d4ff, #9900ff, #ff0055)';
    }
    if (state === 'thinking') {
      return 'conic-gradient(from 90deg, #9900ff, #ff00aa, #00d4ff, #00ffaa, #9900ff)';
    }
    // Matching 2nd uploaded image: Fiery orange top -> Red/Purple -> Electric Blue bottom -> Cyan/Green
    return 'conic-gradient(from 30deg, #ff5500, #ff0055, #a855f7, #0066ff, #00e5ff, #00ffaa, #ff5500)';
  };

  const getHaloGradient = () => {
    if (state === 'listening') {
      return 'radial-gradient(circle, rgba(0, 255, 170, 0.5) 0%, rgba(0, 212, 255, 0.3) 45%, transparent 75%)';
    }
    if (state === 'thinking') {
      return 'radial-gradient(circle, rgba(168, 85, 247, 0.5) 0%, rgba(255, 0, 110, 0.3) 45%, transparent 75%)';
    }
    return 'radial-gradient(circle, rgba(0, 102, 255, 0.45) 0%, rgba(0, 255, 170, 0.25) 50%, transparent 75%)';
  };

  const getEyeAnimation = (delay = '0s') => {
    if (isJumping) return `ag-eye-talk-bounce 0.35s ease-in-out infinite ${delay}`;
    if (state === 'speaking') return `ag-eye-talk-bounce 0.4s ease-in-out infinite ${delay}`;
    if (state === 'thinking') return `ag-eye-squint-think 1.2s ease-in-out infinite ${delay}`;
    if (state === 'listening') return `ag-eye-pulse-listen 1.5s ease-in-out infinite ${delay}`;
    return 'ag-eye-blink 4.5s ease-in-out infinite';
  };

  const getOrbBodyAnimation = () => {
    if (isJumping) return 'ag-super-spring-bounce 0.85s cubic-bezier(0.34, 1.56, 0.64, 1)';
    if (state === 'speaking') return 'ag-speech-jelly-bounce 0.5s ease-in-out infinite';
    if (state === 'listening') return 'ag-listening-soft-bounce 1.2s ease-in-out infinite';
    if (state === 'thinking') return 'ag-thinking-float-bounce 1.5s ease-in-out infinite';
    return 'ag-idle-jelly-bounce 3.5s ease-in-out infinite';
  };

  const eyeHeight = state === 'speaking' ? 42 : state === 'listening' ? 38 : 34;

  return (
    <div
      style={{
        position: 'relative',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: size,
        height: size,
        margin: '0 auto',
        perspective: 1000, // Enables realistic 3D perspective for mouse tracking
      }}
    >
      {/* SVG Liquid Filter for organic fluid plasma displacement */}
      <svg style={{ position: 'absolute', width: 0, height: 0 }}>
        <defs>
          <filter id="ag-liquid-filter-v2">
            <feTurbulence type="fractalNoise" baseFrequency="0.012" numOctaves="3" result="noise" />
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="28" xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </defs>
      </svg>

      {/* Volumetric Soft Halo Light Spill */}
      <div
        style={{
          position: 'absolute',
          inset: -30,
          borderRadius: '50%',
          background: getHaloGradient(),
          filter: 'blur(40px)',
          opacity: 0.85,
          transform: `scale(${scaleBoost})`,
          transition: 'all 0.4s ease',
        }}
      />

      {/* MAIN LIVING LIQUID AVATAR ORB BODY (EXACT MOUSE ARROW 3D ANGLE TRACKING) */}
      <div
        onClick={handleOrbClick}
        style={{
          position: 'relative',
          width: Math.round(size * 0.76),
          height: Math.round(size * 0.76),
          borderRadius: '50%',
          cursor: 'pointer',
          zIndex: 5,
          transform: `scale(${scaleBoost}) rotateX(${-mousePos.y * 10}deg) rotateY(${mousePos.x * 12}deg)`,
          transition: 'transform 0.15s ease-out',
          animation: getOrbBodyAnimation(),
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {/* Thick Fluid Rainbow Liquid Plasma Swirl Ring Layer */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: 'inherit',
            background: getBackgroundGradient(),
            animation: 'ag-fluid-plasma-spin 7s linear infinite, ag-orb-morph 8s ease-in-out infinite',
            filter: 'url(#ag-liquid-filter-v2) blur(4px)',
            opacity: 0.95,
          }}
        />

        {/* Inner Colored Face Cavity (Emerald Green / Teal Liquid Atmosphere) */}
        <div
          style={{
            position: 'absolute',
            inset: 22, // Proportional liquid rainbow border ring
            borderRadius: '50%',
            background:
              'radial-gradient(circle at 50% 45%, #0f6650 0%, #0a4738 40%, #052c22 70%, #021a14 100%)',
            boxShadow:
              'inset 0 0 45px rgba(0, 255, 170, 0.45), inset 0 0 80px rgba(0, 150, 255, 0.3), 0 0 25px rgba(0, 0, 0, 0.85)',
            overflow: 'hidden',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {/* Subtle Inner Liquid Shimmer */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background:
                'radial-gradient(circle at 35% 30%, rgba(0, 255, 204, 0.25) 0%, transparent 60%)',
              mixBlendMode: 'screen',
            }}
          />

          {/* Glass Highlight Gloss */}
          <div
            style={{
              position: 'absolute',
              top: '10%',
              left: '20%',
              width: '35%',
              height: '22%',
              background: 'rgba(255, 255, 255, 0.22)',
              borderRadius: '50%',
              filter: 'blur(7px)',
            }}
          />
        </div>

        {/* FLOATING CUTE SPARKLE PARTICLES AROUND FACE */}
        <div
          style={{
            position: 'absolute',
            top: -15,
            left: 20,
            fontSize: 22,
            zIndex: 12,
            animation: 'ag-cute-sparkle-float-1 3.5s ease-in-out infinite',
            filter: 'drop-shadow(0 0 10px #ff66cc)',
            pointerEvents: 'none',
          }}
        >
          ✨
        </div>
        <div
          style={{
            position: 'absolute',
            top: -10,
            right: 25,
            fontSize: 20,
            zIndex: 12,
            animation: 'ag-cute-sparkle-float-2 4s ease-in-out infinite 0.5s',
            filter: 'drop-shadow(0 0 10px #00ffff)',
            pointerEvents: 'none',
          }}
        >
          💖
        </div>
        <div
          style={{
            position: 'absolute',
            bottom: 15,
            right: 15,
            fontSize: 16,
            zIndex: 12,
            animation: 'ag-cute-sparkle-float-1 3.2s ease-in-out infinite 1s',
            filter: 'drop-shadow(0 0 8px #ffcc00)',
            pointerEvents: 'none',
          }}
        >
          ✦
        </div>

        {/* LIVING CUTE EXPRESSIVE FACE CONTAINER */}
        <div
          style={{
            position: 'relative',
            zIndex: 10,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            transform: `translate(${eyeOffsetX}px, ${eyeOffsetY}px)`,
            transition: 'transform 0.15s ease-out',
          }}
        >
          {/* TWIN WHITE SHINY EYES WITH CATCHLIGHT SPARKLES */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 36,
            }}
          >
            {/* Left Eye */}
            <div
              style={{
                position: 'relative',
                width: 22,
                height: eyeHeight,
                background: '#ffffff',
                borderRadius: 14,
                boxShadow:
                  '0 0 20px #ffffff, 0 0 45px rgba(255, 255, 255, 0.95), 0 0 65px rgba(0, 255, 204, 0.7)',
                animation: getEyeAnimation('0s'),
                transition: 'all 0.25s ease',
                overflow: 'hidden',
              }}
            >
              {/* Cute Eye Catchlight Sparkle */}
              <div
                style={{
                  position: 'absolute',
                  top: 3,
                  right: 3,
                  width: 6,
                  height: 6,
                  borderRadius: '50%',
                  background: '#ffffff',
                  boxShadow: '0 0 6px rgba(255,255,255,1)',
                }}
              />
            </div>

            {/* Right Eye */}
            <div
              style={{
                position: 'relative',
                width: 22,
                height: eyeHeight,
                background: '#ffffff',
                borderRadius: 14,
                boxShadow:
                  '0 0 20px #ffffff, 0 0 45px rgba(255, 255, 255, 0.95), 0 0 65px rgba(0, 255, 204, 0.7)',
                animation: getEyeAnimation('0.1s'),
                transition: 'all 0.25s ease',
                overflow: 'hidden',
              }}
            >
              {/* Cute Eye Catchlight Sparkle */}
              <div
                style={{
                  position: 'absolute',
                  top: 3,
                  right: 3,
                  width: 6,
                  height: 6,
                  borderRadius: '50%',
                  background: '#ffffff',
                  boxShadow: '0 0 6px rgba(255,255,255,1)',
                }}
              />
            </div>
          </div>

          {/* ROSY CUTE BLUSHING CHEEKS */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              width: 104,
              marginTop: -6,
              zIndex: 9,
              pointerEvents: 'none',
            }}
          >
            {/* Left Blush Pad */}
            <div
              style={{
                width: 26,
                height: 12,
                borderRadius: '50%',
                background: 'radial-gradient(circle, rgba(255, 102, 178, 0.85) 0%, rgba(255, 51, 153, 0.4) 70%, transparent 100%)',
                filter: 'blur(3px)',
                boxShadow: '0 0 12px rgba(255, 102, 178, 0.8)',
                animation: 'ag-cute-blush-pulse 3s ease-in-out infinite',
              }}
            />
            {/* Right Blush Pad */}
            <div
              style={{
                width: 26,
                height: 12,
                borderRadius: '50%',
                background: 'radial-gradient(circle, rgba(255, 102, 178, 0.85) 0%, rgba(255, 51, 153, 0.4) 70%, transparent 100%)',
                filter: 'blur(3px)',
                boxShadow: '0 0 12px rgba(255, 102, 178, 0.8)',
                animation: 'ag-cute-blush-pulse 3s ease-in-out infinite 0.2s',
              }}
            />
          </div>

          {/* CUTE ANIMATED MOUTH / SMILE */}
          <div
            style={{
              marginTop: 4,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              animation: state === 'speaking' ? 'ag-mouth-talk-bounce 0.35s ease-in-out infinite' : 'ag-mouth-smile-wiggle 3s ease-in-out infinite',
            }}
          >
            {state === 'speaking' ? (
              /* Talking Mouth (Cute Open Talking Mouth) */
              <div
                style={{
                  width: 16,
                  height: 14,
                  borderRadius: '30% 30% 50% 50%',
                  background: 'linear-gradient(to bottom, #ff3388, #ff0055)',
                  border: '2px solid #ffffff',
                  boxShadow: '0 0 12px rgba(255, 51, 136, 0.9), 0 0 20px #ffffff',
                }}
              />
            ) : state === 'listening' ? (
              /* Happy Wide Cute Smile Arc */
              <svg width="28" height="14" viewBox="0 0 28 14" fill="none">
                <path
                  d="M 4 3 Q 14 14 24 3"
                  stroke="#ffffff"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  filter="drop-shadow(0 0 6px #00ffff)"
                />
              </svg>
            ) : state === 'thinking' ? (
              /* Cute Inquisitive Small 'o' Mouth */
              <div
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: '50%',
                  border: '3px solid #ffffff',
                  background: '#a855f7',
                  boxShadow: '0 0 10px #a855f7',
                }}
              />
            ) : (
              /* Default Cute Smile Arc */
              <svg width="24" height="12" viewBox="0 0 24 12" fill="none">
                <path
                  d="M 4 2 Q 12 11 20 2"
                  stroke="#ffffff"
                  strokeWidth="3"
                  strokeLinecap="round"
                  filter="drop-shadow(0 0 5px rgba(255, 255, 255, 0.8))"
                />
              </svg>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
