import knowledgeBase from '../data/knowledgeBase';
import { useMemo } from 'react';
import './FilterBar.css';

interface Props {
  activeTypeFilters: string[];
  setActiveTypeFilters: (f: string[]) => void;
  activeSubdomainFilters: string[];
  setActiveSubdomainFilters: (f: string[]) => void;
}

const TYPE_COLORS: Record<string, string> = {
  Area: '#6366f1',
  Task: '#8b5cf6',
  Method: '#06b6d4',
  Component: '#10b981',
  Loss: '#f59e0b',
  Metric: '#ef4444',
  Dataset: '#ec4899',
  Trick: '#f97316',
  Architecture: '#3b82f6',
};

export default function FilterBar({
  activeTypeFilters,
  setActiveTypeFilters,
  activeSubdomainFilters,
  setActiveSubdomainFilters,
}: Props) {
  const types = useMemo(() => {
    const t = new Set<string>();
    knowledgeBase.nodes.forEach(n => t.add(n.type));
    return Array.from(t).sort();
  }, []);

  const subdomains = useMemo(() => {
    const s = new Set<string>();
    knowledgeBase.nodes.forEach(n => s.add(n.subdomain));
    return Array.from(s).sort();
  }, []);

  const toggleType = (type: string) => {
    if (activeTypeFilters.includes(type)) {
      setActiveTypeFilters(activeTypeFilters.filter(t => t !== type));
    } else {
      setActiveTypeFilters([...activeTypeFilters, type]);
    }
  };

  const toggleSubdomain = (sd: string) => {
    if (activeSubdomainFilters.includes(sd)) {
      setActiveSubdomainFilters(activeSubdomainFilters.filter(s => s !== sd));
    } else {
      setActiveSubdomainFilters([...activeSubdomainFilters, sd]);
    }
  };

  return (
    <div className="filter-bar">
      <div className="filter-group">
        <span className="filter-label">Type:</span>
        {types.map(type => (
          <button
            key={type}
            className={`filter-chip ${activeTypeFilters.includes(type) ? 'active' : ''}`}
            style={{
              borderColor: TYPE_COLORS[type] || '#475569',
              ...(activeTypeFilters.includes(type)
                ? { background: TYPE_COLORS[type], color: 'white' }
                : {}),
            }}
            onClick={() => toggleType(type)}
          >
            {type}
          </button>
        ))}
      </div>
      <div className="filter-group">
        <span className="filter-label">Topic:</span>
        {subdomains.map(sd => (
          <button
            key={sd}
            className={`filter-chip ${activeSubdomainFilters.includes(sd) ? 'active' : ''}`}
            onClick={() => toggleSubdomain(sd)}
          >
            {sd}
          </button>
        ))}
        {(activeTypeFilters.length > 0 || activeSubdomainFilters.length > 0) && (
          <button
            className="filter-chip clear"
            onClick={() => {
              setActiveTypeFilters([]);
              setActiveSubdomainFilters([]);
            }}
          >
            Clear all
          </button>
        )}
      </div>
    </div>
  );
}
