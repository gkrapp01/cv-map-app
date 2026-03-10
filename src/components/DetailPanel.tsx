import { useMemo } from 'react';
import knowledgeBase, { type KnowledgeNode } from '../data/knowledgeBase';
import './DetailPanel.css';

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

interface Props {
  node: KnowledgeNode;
  examMode: boolean;
  onNavigate: (nodeId: string) => void;
  onClose: () => void;
}

// Make keywords in text clickable if they match node titles
function renderLinkedText(text: string, onNavigate: (id: string) => void): React.ReactNode {
  // Build a lookup of title -> id, sorted by title length descending to match longer phrases first
  const titleMap = knowledgeBase.nodes
    .map(n => ({ title: n.title, id: n.id, synonyms: n.synonyms || [] }))
    .sort((a, b) => b.title.length - a.title.length);

  const allTerms: { term: string; id: string }[] = [];
  for (const entry of titleMap) {
    allTerms.push({ term: entry.title, id: entry.id });
    for (const syn of entry.synonyms) {
      allTerms.push({ term: syn, id: entry.id });
    }
  }

  // Simple approach: find all matches and create spans
  const parts: { text: string; nodeId?: string }[] = [];
  let remaining = text;

  while (remaining.length > 0) {
    let bestMatch: { term: string; id: string; index: number } | null = null;

    for (const { term, id } of allTerms) {
      const idx = remaining.toLowerCase().indexOf(term.toLowerCase());
      if (idx !== -1 && (!bestMatch || idx < bestMatch.index || (idx === bestMatch.index && term.length > bestMatch.term.length))) {
        bestMatch = { term, id, index: idx };
      }
    }

    if (bestMatch) {
      if (bestMatch.index > 0) {
        parts.push({ text: remaining.slice(0, bestMatch.index) });
      }
      parts.push({ text: remaining.slice(bestMatch.index, bestMatch.index + bestMatch.term.length), nodeId: bestMatch.id });
      remaining = remaining.slice(bestMatch.index + bestMatch.term.length);
    } else {
      parts.push({ text: remaining });
      break;
    }
  }

  return (
    <>
      {parts.map((p, i) =>
        p.nodeId ? (
          <button
            key={i}
            className="inline-link"
            onClick={() => onNavigate(p.nodeId!)}
          >
            {p.text}
          </button>
        ) : (
          <span key={i}>{p.text}</span>
        )
      )}
    </>
  );
}

export default function DetailPanel({ node, examMode, onNavigate, onClose }: Props) {
  const color = TYPE_COLORS[node.type] || '#6366f1';


  // Children (part-of this node)
  const children = useMemo(() => {
    return knowledgeBase.edges
      .filter(e => e.target_id === node.id && e.relation_type === 'part-of')
      .map(e => knowledgeBase.nodes.find(n => n.id === e.source_id))
      .filter(Boolean) as KnowledgeNode[];
  }, [node.id]);

  // Prerequisites
  const prereqs = useMemo(() => {
    return node.prerequisites
      .map(id => knowledgeBase.nodes.find(n => n.id === id))
      .filter(Boolean) as KnowledgeNode[];
  }, [node.prerequisites]);

  // Alternatives
  const alternatives = useMemo(() => {
    return knowledgeBase.edges
      .filter(e =>
        e.relation_type === 'alternative-to' &&
        (e.source_id === node.id || e.target_id === node.id)
      )
      .map(e => {
        const otherId = e.source_id === node.id ? e.target_id : e.source_id;
        return knowledgeBase.nodes.find(n => n.id === otherId);
      })
      .filter(Boolean) as KnowledgeNode[];
  }, [node.id]);

  return (
    <div className="detail-panel">
      <div className="detail-header">
        <div>
          <span className="detail-type" style={{ background: color }}>
            {node.type}
          </span>
          <span className="detail-subdomain">{node.subdomain}</span>
        </div>
        <button className="detail-close" onClick={onClose}>x</button>
      </div>

      <h2 className="detail-title">{node.title}</h2>

      <div className="detail-section">
        <p className="detail-definition">{node.short_definition}</p>
      </div>

      <div className="detail-section">
        <h3>Explanation</h3>
        <p>{renderLinkedText(node.long_explanation, onNavigate)}</p>
      </div>

      {node.formulas && node.formulas.length > 0 && (
        <div className="detail-section">
          <h3>Key Formulas</h3>
          <div className="formula-list">
            {node.formulas.map((f, i) => (
              <code key={i} className="formula">{f}</code>
            ))}
          </div>
        </div>
      )}

      <div className="detail-section why-matters">
        <h3>Why It Matters</h3>
        <p>{renderLinkedText(node.why_it_matters, onNavigate)}</p>
      </div>

      {examMode && node.exam_tips && node.exam_tips.length > 0 && (
        <div className="detail-section exam-section">
          <h3>Exam Tips</h3>
          <ul>
            {node.exam_tips.map((tip, i) => (
              <li key={i}>{renderLinkedText(tip, onNavigate)}</li>
            ))}
          </ul>
        </div>
      )}

      {prereqs.length > 0 && (
        <div className="detail-section">
          <h3>Prerequisites</h3>
          <div className="detail-links">
            {prereqs.map(n => (
              <button key={n.id} className="link-chip" onClick={() => onNavigate(n.id)}>
                <span className="link-dot" style={{ background: TYPE_COLORS[n.type] }} />
                {n.title}
              </button>
            ))}
          </div>
        </div>
      )}

      {children.length > 0 && (
        <div className="detail-section">
          <h3>Contains / Building Blocks</h3>
          <div className="detail-links">
            {children.map(n => (
              <button key={n.id} className="link-chip" onClick={() => onNavigate(n.id)}>
                <span className="link-dot" style={{ background: TYPE_COLORS[n.type] }} />
                {n.title}
              </button>
            ))}
          </div>
        </div>
      )}

      {alternatives.length > 0 && (
        <div className="detail-section">
          <h3>Alternatives</h3>
          <div className="detail-links">
            {alternatives.map(n => (
              <button key={n.id} className="link-chip" onClick={() => onNavigate(n.id)}>
                <span className="link-dot" style={{ background: TYPE_COLORS[n.type] }} />
                {n.title}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="detail-section">
        <h3>Sources</h3>
        <div className="source-list">
          {node.sources.map((s, i) => (
            <span key={i} className="source-tag">{s}</span>
          ))}
        </div>
      </div>

      {node.tags.length > 0 && (
        <div className="detail-section">
          <h3>Tags</h3>
          <div className="tag-list">
            {node.tags.map((t, i) => (
              <span key={i} className="tag">{t}</span>
            ))}
          </div>
        </div>
      )}

      {node.synonyms && node.synonyms.length > 0 && (
        <div className="detail-section">
          <h3>Also Known As</h3>
          <div className="tag-list">
            {node.synonyms.map((s, i) => (
              <span key={i} className="tag synonym">{s}</span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
