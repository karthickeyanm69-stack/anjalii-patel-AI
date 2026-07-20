import React from 'react';
import {
  Home,
  MessageSquare,
  Mic,
  Database,
  FileText,
  BarChart3,
  Settings,
  User,
} from 'lucide-react';

export type NavTab = 'home' | 'chat' | 'voice' | 'memory' | 'docs' | 'analytics';

interface SidebarProps {
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  onOpenSettings: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ activeTab, onTabChange, onOpenSettings }) => {
  const navItems: { id: NavTab; Icon: React.ElementType; label: string }[] = [
    { id: 'home', Icon: Home, label: 'Home' },
    { id: 'chat', Icon: MessageSquare, label: 'AI Chat' },
    { id: 'voice', Icon: Mic, label: 'Voice' },
    { id: 'memory', Icon: Database, label: 'Memory' },
    { id: 'docs', Icon: FileText, label: 'Documents' },
    { id: 'analytics', Icon: BarChart3, label: 'Analytics' },
  ];

  return (
    <aside className="ag-sidebar-dock">
      {/* JARVIS Brand Logo Badge */}
      <div
        style={{
          width: 38,
          height: 38,
          background: 'linear-gradient(135deg, #00d4ff, #7c3aed)',
          borderRadius: 12,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: 16,
          fontWeight: 900,
          color: '#ffffff',
          marginBottom: 16,
          boxShadow: '0 0 20px rgba(0, 212, 255, 0.4)',
          cursor: 'pointer',
        }}
        onClick={() => onTabChange('home')}
        title="JARVIS Anti-Gravity OS"
      >
        J
      </div>

      {/* Nav Buttons */}
      {navItems.map((item) => {
        const isActive = activeTab === item.id;
        const IconComponent = item.Icon;
        return (
          <div
            key={item.id}
            className={`ag-nav-btn ${isActive ? 'active' : ''}`}
            onClick={() => onTabChange(item.id)}
          >
            <IconComponent size={18} />
            <span className="ag-tooltip">{item.label}</span>
            {isActive && (
              <div
                style={{
                  position: 'absolute',
                  right: -1,
                  width: 3,
                  height: '55%',
                  background: '#00d4ff',
                  borderRadius: 3,
                  boxShadow: '0 0 10px #00d4ff',
                }}
              />
            )}
          </div>
        );
      })}

      <div style={{ flex: 1 }} />

      {/* Bottom Action Icons */}
      <div className="ag-nav-btn" onClick={onOpenSettings}>
        <Settings size={18} />
        <span className="ag-tooltip">AI Settings</span>
      </div>

      <div className="ag-nav-btn" style={{ marginTop: 2 }}>
        <User size={18} />
        <span className="ag-tooltip">Profile</span>
      </div>
    </aside>
  );
};
