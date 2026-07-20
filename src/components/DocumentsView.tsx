import React, { useState } from 'react';
import { FileText, Search, FileCode, FileSpreadsheet } from 'lucide-react';

const DOCUMENTS = [
  { id: 1, name: 'jarvis-core-config.json', category: 'Config', size: '12 KB', date: 'Jul 20, 2026', type: 'code' },
  { id: 2, name: 'system_architecture_report.pdf', category: 'Reports', size: '1.4 MB', date: 'Jul 19, 2026', type: 'doc' },
  { id: 3, name: 'ai_model_training_logs.csv', category: 'Analytics', size: '340 KB', date: 'Jul 18, 2026', type: 'sheet' },
  { id: 4, name: 'voice_recognition_tokens.dat', category: 'Memory', size: '512 KB', date: 'Jul 15, 2026', type: 'code' },
];

export const DocumentsView: React.FC = () => {
  const [search, setSearch] = useState('');
  const filtered = DOCUMENTS.filter((d) => d.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <div style={{ flex: 1, padding: '24px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <FileText size={22} color="#a855f7" />
          <div>
            <h2 style={{ fontSize: 18, fontWeight: 700, color: '#ffffff' }}>System Documents</h2>
            <p style={{ fontSize: 12, color: 'var(--ink-dim)' }}>Manage logs, configurations, and export files</p>
          </div>
        </div>

        {/* Search bar */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            background: 'rgba(255, 255, 255, 0.04)',
            border: '1px solid rgba(0, 212, 255, 0.2)',
            borderRadius: 20,
            padding: '6px 14px',
            width: 220,
          }}
        >
          <Search size={14} color="var(--ink-dim)" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search documents..."
            style={{
              background: 'transparent',
              border: 'none',
              outline: 'none',
              color: '#ffffff',
              fontSize: 12,
              width: '100%',
            }}
          />
        </div>
      </div>

      {/* File Table */}
      <div className="ag-holo-widget" style={{ padding: 0, overflow: 'hidden' }}>
        {filtered.map((doc, i) => (
          <div
            key={doc.id}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '14px 18px',
              borderBottom: i < filtered.length - 1 ? '1px solid rgba(255, 255, 255, 0.05)' : 'none',
              background: i % 2 === 0 ? 'transparent' : 'rgba(255, 255, 255, 0.01)',
              transition: 'background 0.2s ease',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              {doc.type === 'code' ? (
                <FileCode size={18} color="#00d4ff" />
              ) : doc.type === 'sheet' ? (
                <FileSpreadsheet size={18} color="#00ffcc" />
              ) : (
                <FileText size={18} color="#a855f7" />
              )}
              <div>
                <div style={{ fontSize: 13, fontWeight: 500, color: '#ffffff' }}>{doc.name}</div>
                <div style={{ fontSize: 10, color: 'var(--ink-dim)' }}>{doc.category}</div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 20, alignItems: 'center', fontSize: 11, color: 'var(--ink-dim)' }}>
              <span>{doc.size}</span>
              <span>{doc.date}</span>
              <button
                style={{
                  background: 'rgba(0, 212, 255, 0.1)',
                  border: '1px solid rgba(0, 212, 255, 0.3)',
                  color: '#00d4ff',
                  borderRadius: 6,
                  padding: '4px 10px',
                  fontSize: 10,
                  cursor: 'pointer',
                }}
              >
                Open
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
