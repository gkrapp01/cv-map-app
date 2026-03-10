import './Legend.css';

const NODE_TYPES = [
  { label: 'Area / Topic', color: '#6366f1' },
  { label: 'Task', color: '#8b5cf6' },
  { label: 'Method', color: '#06b6d4' },
  { label: 'Component', color: '#10b981' },
  { label: 'Architecture', color: '#3b82f6' },
  { label: 'Loss', color: '#f59e0b' },
  { label: 'Trick / Pattern', color: '#f97316' },
];

const EDGE_TYPES = [
  { label: 'part-of', color: '#94a3b8', dash: false },
  { label: 'prerequisite', color: '#60a5fa', dash: false, animated: true },
  { label: 'uses', color: '#64748b', dash: false },
  { label: 'improves', color: '#34d399', dash: false },
  { label: 'alternative', color: '#fb923c', dash: true },
  { label: 'trains-with', color: '#fbbf24', dash: false },
];

export default function Legend() {
  return (
    <div className="legend">
      <div className="legend-section">
        <span className="legend-title">Nodes</span>
        <div className="legend-items">
          {NODE_TYPES.map(t => (
            <div key={t.label} className="legend-item">
              <span className="legend-dot" style={{ background: t.color }} />
              <span>{t.label}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="legend-divider" />
      <div className="legend-section">
        <span className="legend-title">Edges</span>
        <div className="legend-items">
          {EDGE_TYPES.map(t => (
            <div key={t.label} className="legend-item">
              <svg width="24" height="10" className="legend-edge-icon">
                <line
                  x1="0" y1="5" x2="24" y2="5"
                  stroke={t.color}
                  strokeWidth="2"
                  strokeDasharray={t.dash ? '4 3' : undefined}
                />
                {t.animated && (
                  <circle r="2" fill={t.color}>
                    <animateMotion dur="1.5s" repeatCount="indefinite" path="M0,5 L24,5" />
                  </circle>
                )}
              </svg>
              <span>{t.label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
