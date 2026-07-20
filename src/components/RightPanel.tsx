import React, { useEffect, useRef, useState } from 'react';
import {
  Cpu,
  Monitor,
  Wifi,
  Play,
  Pause,
  SkipForward,
  SkipBack,
  Shield,
  Zap,
  Activity,
} from 'lucide-react';

const SCHEDULE = [
  { time: '09:00', title: 'System Diagnostics', status: 'done' },
  { time: '11:30', title: 'Gemini Model Sync', status: 'active' },
  { time: '14:00', title: 'Security Scan', status: 'upcoming' },
  { time: '16:30', title: 'Data Backup', status: 'upcoming' },
];

const NOTIFS = [
  { id: 1, Icon: Shield, color: '#00d4ff', text: 'Security scan nominal', time: '2m' },
  { id: 2, Icon: Zap, color: '#a855f7', text: 'Gemini 1.5 Flash ready', time: '5m' },
  { id: 3, Icon: Activity, color: '#ff006e', text: 'Core temperature 34°C', time: '12m' },
];

const MUSIC_MARKS = ['0:00', '0:30', '1:00', '1:30', '2:00', '2:14', '2:30', '3:00', '3:30', '4:00'];

export const RightPanel: React.FC = () => {
  // Clock state
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // System metrics state
  const [metrics, setMetrics] = useState({ cpu: 42, ram: 58, net: 84 });
  useEffect(() => {
    const timer = setInterval(() => {
      setMetrics({
        cpu: Math.max(15, Math.min(92, Math.round(42 + (Math.random() - 0.5) * 20))),
        ram: Math.max(30, Math.min(85, Math.round(58 + (Math.random() - 0.5) * 8))),
        net: Math.max(20, Math.min(99, Math.round(84 + (Math.random() - 0.5) * 15))),
      });
    }, 2500);
    return () => clearInterval(timer);
  }, []);

  // Music state
  const [isPlaying, setIsPlaying] = useState(false);
  const [trackIdx, setTrackIdx] = useState(5);
  const musicTimer = useRef<number | null>(null);

  const togglePlay = () => {
    if (!isPlaying) {
      musicTimer.current = window.setInterval(() => {
        setTrackIdx((prev) => (prev < MUSIC_MARKS.length - 1 ? prev + 1 : 0));
      }, 1500);
      setIsPlaying(true);
    } else {
      if (musicTimer.current) clearInterval(musicTimer.current);
      setIsPlaying(false);
    }
  };

  const musicPct = Math.round((trackIdx / (MUSIC_MARKS.length - 1)) * 100);

  const metricRows = [
    { label: 'CPU', Icon: Cpu, val: metrics.cpu, color: '#00d4ff' },
    { label: 'RAM', Icon: Monitor, val: metrics.ram, color: '#a855f7' },
    { label: 'NET', Icon: Wifi, val: metrics.net, color: '#00ffcc' },
  ];

  return (
    <aside
      className="ag-right-panel-drawer"
      style={{
        width: 270,
        flexShrink: 0,
        overflowY: 'auto',
        padding: '14px 12px',
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
        borderLeft: '1px solid rgba(0, 212, 255, 0.08)',
        background: 'rgba(0, 0, 0, 0.2)',
        zIndex: 10,
      }}
    >
      {/* 1. Clock Widget */}
      <div
        className="ag-holo-widget"
        style={{
          background: 'rgba(0, 212, 255, 0.03)',
          borderColor: 'rgba(0, 212, 255, 0.15)',
          animation: 'ag-float-1 6s ease-in-out infinite',
        }}
      >
        <div
          style={{
            fontSize: 32,
            fontWeight: 700,
            letterSpacing: 2,
            fontVariantNumeric: 'tabular-nums',
            color: '#ffffff',
            textShadow: '0 0 20px rgba(0, 212, 255, 0.5)',
          }}
        >
          {now.toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: false,
          })}
        </div>
        <div style={{ fontSize: 10, color: 'var(--ink-dim)', marginTop: 4, letterSpacing: 1.2 }}>
          {now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }).toUpperCase()}
        </div>
      </div>

      {/* 2. Weather Widget */}
      <div
        className="ag-holo-widget"
        style={{
          background: 'rgba(168, 85, 247, 0.03)',
          borderColor: 'rgba(168, 85, 247, 0.15)',
          animation: 'ag-float-2 7s ease-in-out infinite 0.5s',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <div
              style={{
                fontSize: 9.5,
                color: 'var(--ink-dim)',
                letterSpacing: 1.5,
                marginBottom: 4,
                textTransform: 'uppercase',
              }}
            >
              Chennai, IN
            </div>
            <div style={{ fontSize: 28, fontWeight: 700, color: '#ffffff' }}>32°C</div>
            <div style={{ fontSize: 11, color: 'rgba(255, 255, 255, 0.5)', marginTop: 2 }}>
              Partly Clear
            </div>
          </div>
          <div style={{ fontSize: 34, lineHeight: 1 }}>🌤️</div>
        </div>
        <div
          style={{
            display: 'flex',
            gap: 6,
            marginTop: 10,
            paddingTop: 10,
            borderTop: '1px solid rgba(255, 255, 255, 0.05)',
          }}
        >
          {[
            ['MON', '30°'],
            ['TUE', '33°'],
            ['WED', '29°'],
            ['THU', '31°'],
          ].map(([d, t]) => (
            <div key={d} style={{ flex: 1, textAlign: 'center' }}>
              <div style={{ fontSize: 9, color: 'var(--ink-dim)' }}>{d}</div>
              <div style={{ fontSize: 11, color: '#ffffff', marginTop: 1 }}>{t}</div>
            </div>
          ))}
        </div>
      </div>

      {/* 3. Metrics Widget */}
      <div
        className="ag-holo-widget"
        style={{
          animation: 'ag-float-3 6.5s ease-in-out infinite 1s',
        }}
      >
        <div className="ag-w-label">System Performance</div>
        {metricRows.map((row) => {
          const IconComp = row.Icon;
          return (
            <div key={row.label} style={{ marginBottom: 10 }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  marginBottom: 4,
                  alignItems: 'center',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <IconComp size={12} color={row.color} />
                  <span style={{ fontSize: 10.5, color: 'var(--ink-dim)' }}>{row.label}</span>
                </div>
                <span style={{ fontSize: 10.5, color: row.color, fontWeight: 600 }}>{row.val}%</span>
              </div>
              <div style={{ height: 4, background: 'rgba(255, 255, 255, 0.06)', borderRadius: 2 }}>
                <div
                  style={{
                    height: '100%',
                    width: `${row.val}%`,
                    background: `linear-gradient(to right, ${row.color}55, ${row.color})`,
                    borderRadius: 2,
                    transition: 'width 1s ease',
                    boxShadow: `0 0 6px ${row.color}66`,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* 4. Music Widget */}
      <div
        className="ag-holo-widget"
        style={{
          background: 'rgba(255, 0, 110, 0.03)',
          borderColor: 'rgba(255, 0, 110, 0.15)',
          animation: 'ag-float-4 8s ease-in-out infinite 1.5s',
        }}
      >
        <div className="ag-w-label">Audio Stream</div>
        <div style={{ fontSize: 13, fontWeight: 600, color: '#ffffff' }}>Interstellar Soundtrack</div>
        <div style={{ fontSize: 10.5, color: 'var(--ink-dim)', marginTop: 2 }}>Hans Zimmer</div>

        <div style={{ height: 3, background: 'rgba(255, 255, 255, 0.08)', borderRadius: 2, marginTop: 10 }}>
          <div
            style={{
              height: '100%',
              width: `${musicPct}%`,
              background: 'linear-gradient(to right, rgba(255, 0, 110, 0.6), #ff006e)',
              borderRadius: 2,
              transition: 'width 0.4s ease',
            }}
          />
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 3 }}>
          <span style={{ fontSize: 9.5, color: 'var(--ink-dim)' }}>{MUSIC_MARKS[trackIdx]}</span>
          <span style={{ fontSize: 9.5, color: 'var(--ink-dim)' }}>4:00</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 16, marginTop: 8 }}>
          <SkipBack size={14} color="var(--ink-dim)" style={{ cursor: 'pointer' }} />
          <div
            onClick={togglePlay}
            style={{
              width: 32,
              height: 32,
              borderRadius: '50%',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'rgba(255, 0, 110, 0.18)',
              border: '1.5px solid rgba(255, 0, 110, 0.4)',
              color: '#ff006e',
            }}
          >
            {isPlaying ? <Pause size={14} /> : <Play size={14} />}
          </div>
          <SkipForward size={14} color="var(--ink-dim)" style={{ cursor: 'pointer' }} />
        </div>
      </div>

      {/* 5. Schedule Widget */}
      <div
        className="ag-holo-widget"
        style={{
          background: 'rgba(0, 255, 204, 0.02)',
          borderColor: 'rgba(0, 255, 204, 0.12)',
          animation: 'ag-float-5 7.5s ease-in-out infinite 2s',
        }}
      >
        <div className="ag-w-label">Schedule</div>
        {SCHEDULE.map((s, i) => (
          <div
            key={i}
            style={{
              display: 'flex',
              gap: 8,
              alignItems: 'flex-start',
              marginBottom: i < SCHEDULE.length - 1 ? 8 : 0,
              opacity: s.status === 'done' ? 0.4 : 1,
            }}
          >
            <div
              style={{
                width: 6,
                height: 6,
                borderRadius: '50%',
                flexShrink: 0,
                marginTop: 4,
                background:
                  s.status === 'active'
                    ? '#00d4ff'
                    : s.status === 'done'
                    ? 'rgba(255,255,255,0.3)'
                    : '#a855f7',
                boxShadow: s.status === 'active' ? '0 0 8px #00d4ff' : 'none',
              }}
            />
            <div>
              <div
                style={{
                  fontSize: 11,
                  color: s.status === 'active' ? '#ffffff' : 'rgba(255, 255, 255, 0.7)',
                  fontWeight: s.status === 'active' ? 600 : 400,
                }}
              >
                {s.title}
              </div>
              <div style={{ fontSize: 9.5, color: 'var(--ink-dim)' }}>
                {s.time}
                {s.status === 'active' ? ' · Active' : ''}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* 6. Notifications Widget */}
      <div
        className="ag-holo-widget"
        style={{
          animation: 'ag-float-1 8s ease-in-out infinite 2.5s',
        }}
      >
        <div className="ag-w-label">System Feed</div>
        {NOTIFS.map((n) => {
          const IconComp = n.Icon;
          return (
            <div
              key={n.id}
              style={{
                display: 'flex',
                gap: 8,
                alignItems: 'center',
                marginBottom: 8,
              }}
            >
              <div
                style={{
                  width: 26,
                  height: 26,
                  borderRadius: 7,
                  flexShrink: 0,
                  background: `${n.color}18`,
                  border: `1px solid ${n.color}35`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <IconComp size={12} color={n.color} />
              </div>
              <div style={{ flex: 1, fontSize: 10.5, color: 'rgba(255, 255, 255, 0.75)' }}>{n.text}</div>
              <div style={{ fontSize: 9, color: 'var(--ink-dim)' }}>{n.time}</div>
            </div>
          );
        })}
      </div>
    </aside>
  );
};
