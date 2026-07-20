import React from 'react';
import { BarChart3, Activity, Zap, ShieldCheck, Clock } from 'lucide-react';

export const AnalyticsView: React.FC = () => {
  return (
    <div style={{ flex: 1, padding: '24px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <BarChart3 size={22} color="#00ffcc" />
        <div>
          <h2 style={{ fontSize: 18, fontWeight: 700, color: '#ffffff' }}>Telemetry & Analytics</h2>
          <p style={{ fontSize: 12, color: 'var(--ink-dim)' }}>Real-time system telemetry and AI request metrics</p>
        </div>
      </div>

      {/* Top Stat Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 12 }}>
        {[
          { label: 'TOTAL REQUESTS', val: '1,428', Icon: Zap, color: '#00d4ff' },
          { label: 'LATENCY (AVG)', val: '210 ms', Icon: Clock, color: '#00ffcc' },
          { label: 'UPTIME', val: '99.98%', Icon: ShieldCheck, color: '#a855f7' },
          { label: 'ACTIVE THREADS', val: '14', Icon: Activity, color: '#ff006e' },
        ].map((card) => (
          <div key={card.label} className="ag-holo-widget">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <span style={{ fontSize: 9, color: 'var(--ink-dim)', letterSpacing: 1 }}>{card.label}</span>
              <card.Icon size={14} color={card.color} />
            </div>
            <div style={{ fontSize: 22, fontWeight: 700, color: '#ffffff' }}>{card.val}</div>
          </div>
        ))}
      </div>

      {/* Hourly Requests Visualizer Chart Bars */}
      <div className="ag-holo-widget" style={{ padding: 18 }}>
        <div className="ag-w-label" style={{ marginBottom: 14 }}>
          24-Hour AI Request Throughput
        </div>
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8, height: 120, paddingTop: 10 }}>
          {[35, 42, 28, 60, 85, 92, 74, 55, 68, 80, 95, 100, 88, 70, 62, 78, 84, 90, 65, 50, 40, 30, 48, 60].map((h, i) => (
            <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
              <div
                style={{
                  width: '100%',
                  height: `${h}%`,
                  background: 'linear-gradient(to top, rgba(0, 212, 255, 0.3), #00d4ff)',
                  borderRadius: 3,
                  boxShadow: '0 0 6px rgba(0, 212, 255, 0.4)',
                }}
              />
              <span style={{ fontSize: 8, color: 'var(--ink-dim)' }}>{i % 4 === 0 ? `${i}h` : ''}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
