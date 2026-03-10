import { Handle, Position } from '@xyflow/react';
import { memo } from 'react';
import './ConceptNode.css';

interface ConceptNodeData {
  label: string;
  nodeType: string;
  color: string;
  selected: boolean;
  hasChildren: boolean;
  isExpanded: boolean;
  onToggleExpand: () => void;
  subdomain: string;
  hierarchyLevel: number; // 0 = area, 1 = child, 2 = grandchild
  childCount?: number;
}

function ConceptNode({ data }: { data: ConceptNodeData }) {
  const {
    label,
    nodeType,
    color,
    selected,
    hasChildren,
    isExpanded,
    onToggleExpand,
    subdomain,
    hierarchyLevel,
    childCount,
  } = data;

  const sizeClass = hierarchyLevel === 0 ? 'node-area' : hierarchyLevel === 1 ? 'node-method' : 'node-leaf';

  return (
    <div
      className={`concept-node ${sizeClass} ${selected ? 'selected' : ''}`}
      style={{
        borderColor: color,
        boxShadow: selected
          ? `0 0 20px ${color}50, 0 0 40px ${color}20`
          : hierarchyLevel === 0
            ? `0 4px 20px rgba(0,0,0,0.4)`
            : 'none',
      }}
    >
      <Handle type="target" position={Position.Top} style={{ background: color, width: hierarchyLevel === 0 ? 10 : 7, height: hierarchyLevel === 0 ? 10 : 7 }} />

      <div className="concept-node-header">
        <span className="concept-node-type" style={{ background: color }}>
          {nodeType}
        </span>
        {hasChildren && (
          <button
            className="expand-btn"
            onClick={(e) => {
              e.stopPropagation();
              onToggleExpand();
            }}
            title={isExpanded ? 'Collapse' : 'Expand'}
          >
            {isExpanded ? '−' : `+ ${childCount || ''}`}
          </button>
        )}
      </div>

      <div className="concept-node-label">{label}</div>

      {hierarchyLevel === 0 && (
        <div className="concept-node-subdomain">{subdomain}</div>
      )}

      <Handle type="source" position={Position.Bottom} style={{ background: color, width: hierarchyLevel === 0 ? 10 : 7, height: hierarchyLevel === 0 ? 10 : 7 }} />
    </div>
  );
}

export default memo(ConceptNode);
