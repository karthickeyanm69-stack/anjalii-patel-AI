import React, { useState } from 'react';
import { Mic } from 'lucide-react';

interface MicButtonProps {
  isListening: boolean;
  onClick: () => void;
}

export const MicButton: React.FC<MicButtonProps> = ({ isListening, onClick }) => {
  const [rippleActive, setRippleActive] = useState(false);

  const handlePress = () => {
    setRippleActive(true);
    setTimeout(() => setRippleActive(false), 900); // Duration matches CSS keyframe rippleAnim
    onClick();
  };

  return (
    <div className="mic-wrap">
      <button 
        className={`mic-btn ${isListening ? 'holding' : ''}`}
        onClick={handlePress}
        aria-label="Hold to speak"
      >
        <Mic size={28} style={{ color: '#06140f' }} />
        <div className={`ripple ${rippleActive ? 'active' : ''}`} />
      </button>
      <div className="mic-label">
        {isListening ? 'Listening...' : 'Tap to speak'}
      </div>
    </div>
  );
};
