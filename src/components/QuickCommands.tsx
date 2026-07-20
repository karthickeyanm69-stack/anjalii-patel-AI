import React from 'react';

interface QuickCommandsProps {
  onSelectCommand: (command: string) => void;
}

export const QuickCommands: React.FC<QuickCommandsProps> = ({ onSelectCommand }) => {
  const commands = ['Weather', 'Play music', 'Set timer', 'Notes'];

  return (
    <div className="quick-commands">
      {commands.map((cmd) => (
        <button
          key={cmd}
          className="chip font-display"
          onClick={() => onSelectCommand(cmd)}
        >
          {cmd}
        </button>
      ))}
    </div>
  );
};
