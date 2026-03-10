import { useMemo, useCallback, useRef } from 'react';
import {
  ReactFlow,
  type Node,
  type Edge,
  type NodeChange,
  useNodesState,
  useEdgesState,
  Background,
  Controls,
  MiniMap,
  MarkerType,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import knowledgeBase from '../data/knowledgeBase';
import ConceptNode from './ConceptNode';
import Legend from './Legend';
import { useEffect } from 'react';

const STORAGE_KEY = 'cv-map-node-positions';

const nodeTypes = { concept: ConceptNode };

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

const RELATION_STYLES: Record<string, { stroke: string; strokeDasharray?: string }> = {
  'uses': { stroke: '#64748b' },
  'is-a': { stroke: '#a78bfa', strokeDasharray: '5 5' },
  'improves': { stroke: '#34d399' },
  'alternative-to': { stroke: '#fb923c', strokeDasharray: '8 4' },
  'prerequisite-for': { stroke: '#60a5fa' },
  'part-of': { stroke: '#94a3b8' },
  'evaluates': { stroke: '#f472b6' },
  'trains-with': { stroke: '#fbbf24' },
};

interface Props {
  onNodeClick: (nodeId: string) => void;
  onToggleExpand: (nodeId: string) => void;
  selectedNodeId: string | null;
  expandedNodes: Set<string>;
  activeTypeFilters: string[];
  activeSubdomainFilters: string[];
}

function getHierarchyLevel(nodeId: string): number {
  const kb = knowledgeBase;
  const node = kb.nodes.find(n => n.id === nodeId);
  if (!node) return 2;
  if (node.type === 'Area') return 0;
  const parentEdges = kb.edges.filter(e => e.source_id === nodeId && e.relation_type === 'part-of');
  for (const edge of parentEdges) {
    const parent = kb.nodes.find(n => n.id === edge.target_id);
    if (parent?.type === 'Area') return 1;
  }
  return 2;
}

function getChildCount(nodeId: string): number {
  return knowledgeBase.edges.filter(
    e => e.target_id === nodeId && e.relation_type === 'part-of'
  ).length;
}

function loadSavedPositions(): Record<string, { x: number; y: number }> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch { /* ignore */ }
  return {};
}

function savePositions(positions: Record<string, { x: number; y: number }>) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(positions));
  } catch { /* ignore */ }
}

// Column-based layout: independent tracks sit side-by-side
// Each column is a vertical pipeline that grows downward
interface TrackStep { areaId: string; column: number; row: number }

const TRACK_LAYOUT: TrackStep[] = [
  // Col 0: Classical CV (linear pipeline)
  { areaId: 'image-filtering', column: 0, row: 0 },
  { areaId: 'edge-detection', column: 0, row: 1 },
  { areaId: 'interest-point-detection', column: 0, row: 2 },
  { areaId: 'feature-description', column: 0, row: 3 },

  // Col 1: Deep Learning — classification, architectures, segmentation, detection
  { areaId: 'image-classification', column: 1, row: 0 },
  { areaId: 'cnn-architectures', column: 1, row: 1 },
  { areaId: 'image-segmentation', column: 1, row: 2 },
  { areaId: 'object-detection', column: 1, row: 3 },

  // Col 2: Training & Multi-modal
  { areaId: 'training-strategies', column: 2, row: 0 },
  { areaId: 'vision-and-language', column: 2, row: 1 },

  // Col 3: Specialized topics
  { areaId: 'motion-estimation', column: 3, row: 0 },
  { areaId: 'camera-model', column: 3, row: 1 },
];

const COLUMN_LABELS = [
  'Classical CV Pipeline',
  'Deep Learning',
  'Training & Multi-modal',
  'Specialized Topics',
];

function getColumnChildSpan(
  areaId: string,
  visibleNodeIds: Set<string>,
  expandedNodes: Set<string>,
): number {
  const kb = knowledgeBase;
  if (!expandedNodes.has(areaId)) return 0;

  const children = kb.edges
    .filter(e => e.target_id === areaId && e.relation_type === 'part-of')
    .map(e => e.source_id)
    .filter(id => visibleNodeIds.has(id));

  if (children.length === 0) return 0;

  const CHILD_SPACING_X = 280;
  let maxSpread = (children.length - 1) * CHILD_SPACING_X;

  // Check grandchildren for even wider spread
  for (const childId of children) {
    if (expandedNodes.has(childId)) {
      const grandchildren = kb.edges
        .filter(e => e.target_id === childId && e.relation_type === 'part-of')
        .map(e => e.source_id)
        .filter(id => visibleNodeIds.has(id));
      if (grandchildren.length > 0) {
        const gcSpacing = CHILD_SPACING_X * 0.8;
        const gcSpread = (grandchildren.length - 1) * gcSpacing;
        maxSpread = Math.max(maxSpread, gcSpread);
      }
    }
  }

  return maxSpread;
}

function layoutNodes(
  visibleNodeIds: Set<string>,
  expandedNodes: Set<string>,
  savedPositions: Record<string, { x: number; y: number }>,
): {
  positions: Record<string, { x: number; y: number }>;
  groups: { label: string; x: number; y: number; width: number; height: number }[];
} {
  const positions: Record<string, { x: number; y: number }> = {};
  const kb = knowledgeBase;

  const CHILD_SPACING_X = 280;
  const CHILD_SPACING_Y = 220;
  const AREA_GAP = 100;
  const COLUMN_GAP = 200; // minimum gap between column group boxes
  const NODE_WIDTH = 280; // approximate max node width

  // Group steps by column
  const columnRows: Record<number, TrackStep[]> = {};
  for (const step of TRACK_LAYOUT) {
    if (!columnRows[step.column]) columnRows[step.column] = [];
    columnRows[step.column].push(step);
  }

  // PASS 1: Compute the required width for each column
  const columnWidths: Record<number, number> = {};
  const allCols = Object.keys(columnRows).map(Number).sort((a, b) => a - b);

  for (const col of allCols) {
    const steps = columnRows[col];
    let maxSpan = NODE_WIDTH; // minimum column width = one node
    for (const step of steps) {
      if (!visibleNodeIds.has(step.areaId)) continue;
      const span = getColumnChildSpan(step.areaId, visibleNodeIds, expandedNodes);
      maxSpan = Math.max(maxSpan, span + NODE_WIDTH); // add node width to span
    }
    columnWidths[col] = maxSpan;
  }

  // PASS 2: Compute column center X positions with gaps
  const columnCenterX: Record<number, number> = {};
  let cumulativeX = 0;
  for (const col of allCols) {
    const halfWidth = columnWidths[col] / 2;
    columnCenterX[col] = cumulativeX + halfWidth;
    cumulativeX += columnWidths[col] + COLUMN_GAP;
  }

  const columnExtents: Record<number, { minX: number; maxX: number; minY: number; maxY: number }> = {};

  function updateExtent(col: number, x: number, y: number) {
    if (!columnExtents[col]) {
      columnExtents[col] = { minX: x, maxX: x, minY: y, maxY: y };
    } else {
      columnExtents[col].minX = Math.min(columnExtents[col].minX, x);
      columnExtents[col].maxX = Math.max(columnExtents[col].maxX, x);
      columnExtents[col].minY = Math.min(columnExtents[col].minY, y);
      columnExtents[col].maxY = Math.max(columnExtents[col].maxY, y);
    }
  }

  // PASS 3: Place nodes using dynamic column centers
  for (const col of allCols) {
    const steps = columnRows[col].sort((a, b) => a.row - b.row);
    let currentY = 0;
    const colX = columnCenterX[col];

    for (const step of steps) {
      if (!visibleNodeIds.has(step.areaId)) continue;

      positions[step.areaId] = { x: colX, y: currentY };
      updateExtent(col, colX, currentY);

      let bottomY = currentY;

      if (expandedNodes.has(step.areaId)) {
        const children = kb.edges
          .filter(e => e.target_id === step.areaId && e.relation_type === 'part-of')
          .map(e => e.source_id)
          .filter(id => visibleNodeIds.has(id));

        if (children.length > 0) {
          const childTotalWidth = (children.length - 1) * CHILD_SPACING_X;
          const childStartX = colX - childTotalWidth / 2;

          children.forEach((childId, i) => {
            if (!positions[childId]) {
              const cx = childStartX + i * CHILD_SPACING_X;
              const cy = currentY + CHILD_SPACING_Y;
              positions[childId] = { x: cx, y: cy };
              updateExtent(col, cx, cy);
              if (cy > bottomY) bottomY = cy;
            }

            if (expandedNodes.has(childId)) {
              const grandchildren = kb.edges
                .filter(e => e.target_id === childId && e.relation_type === 'part-of')
                .map(e => e.source_id)
                .filter(id => visibleNodeIds.has(id) && !positions[id]);

              if (grandchildren.length > 0) {
                const childPos = positions[childId];
                const gcSpacing = CHILD_SPACING_X * 0.8;
                const gcTotalWidth = (grandchildren.length - 1) * gcSpacing;
                const gcStartX = childPos.x - gcTotalWidth / 2;
                grandchildren.forEach((gcId, j) => {
                  const gx = gcStartX + j * gcSpacing;
                  const gy = childPos.y + CHILD_SPACING_Y * 0.8;
                  positions[gcId] = { x: gx, y: gy };
                  updateExtent(col, gx, gy);
                  if (gy > bottomY) bottomY = gy;
                });
              }
            }
          });
        }
      }

      currentY = bottomY + CHILD_SPACING_Y + AREA_GAP;
    }
  }

  // Orphans
  let orphanX = 0;
  for (const nodeId of visibleNodeIds) {
    if (!positions[nodeId]) {
      positions[nodeId] = { x: orphanX * CHILD_SPACING_X - 500, y: 2200 };
      orphanX++;
    }
  }

  // Override with saved user-dragged positions
  for (const nodeId of visibleNodeIds) {
    if (savedPositions[nodeId]) {
      positions[nodeId] = savedPositions[nodeId];
    }
  }

  // Column group boxes
  const groups: { label: string; x: number; y: number; width: number; height: number }[] = [];
  const PAD = 120;
  for (const col of Object.keys(columnExtents).map(Number)) {
    const ext = columnExtents[col];
    groups.push({
      label: COLUMN_LABELS[col] || '',
      x: ext.minX - PAD - 60,
      y: ext.minY - PAD + 10,
      width: (ext.maxX - ext.minX) + PAD * 2 + 280,
      height: (ext.maxY - ext.minY) + PAD * 2 + 100,
    });
  }

  return { positions, groups };
}

export default function GraphView({
  onNodeClick,
  onToggleExpand,
  selectedNodeId,
  expandedNodes,
  activeTypeFilters,
  activeSubdomainFilters,
}: Props) {
  const kb = knowledgeBase;
  const savedPositionsRef = useRef<Record<string, { x: number; y: number }>>(loadSavedPositions());

  const visibleNodeIds = useMemo(() => {
    const visible = new Set<string>();
    for (const node of kb.nodes) {
      if (activeTypeFilters.length > 0 && !activeTypeFilters.includes(node.type)) continue;
      if (activeSubdomainFilters.length > 0 && !activeSubdomainFilters.includes(node.subdomain)) continue;
      if (node.type === 'Area') { visible.add(node.id); continue; }
      const parentEdges = kb.edges.filter(e => e.source_id === node.id && e.relation_type === 'part-of');
      const hasExpandedParent = parentEdges.some(e => expandedNodes.has(e.target_id));
      if (hasExpandedParent || expandedNodes.has(node.id)) visible.add(node.id);
    }
    return visible;
  }, [kb, activeTypeFilters, activeSubdomainFilters, expandedNodes]);

  const { positions, groups } = useMemo(
    () => layoutNodes(visibleNodeIds, expandedNodes, savedPositionsRef.current),
    [visibleNodeIds, expandedNodes]
  );

  const flowNodes: Node[] = useMemo(() => {
    const groupNodes: Node[] = groups.map((g, i) => ({
      id: `group-${i}`,
      type: 'group',
      position: { x: g.x, y: g.y },
      data: { label: g.label },
      style: {
        width: g.width,
        height: g.height,
        background: 'rgba(99, 102, 241, 0.03)',
        border: '1px solid rgba(99, 102, 241, 0.10)',
        borderRadius: '20px',
        fontSize: '15px',
        fontWeight: '700',
        color: 'rgba(99, 102, 241, 0.30)',
        padding: '10px 18px',
        pointerEvents: 'none' as const,
      },
      selectable: false,
      draggable: false,
    }));

    const conceptNodes: Node[] = Array.from(visibleNodeIds).map(id => {
      const node = kb.nodes.find(n => n.id === id)!;
      const hasChildren = kb.edges.some(
        e => e.target_id === id && e.relation_type === 'part-of' &&
          (activeTypeFilters.length === 0 || activeTypeFilters.includes(kb.nodes.find(n => n.id === e.source_id)?.type || ''))
      );
      const isExpanded = expandedNodes.has(id);
      const pos = positions[id] || { x: 0, y: 0 };
      const hierarchyLevel = getHierarchyLevel(id);
      const childCount = getChildCount(id);

      return {
        id,
        type: 'concept',
        position: pos,
        data: {
          label: node.title,
          nodeType: node.type,
          color: TYPE_COLORS[node.type] || '#6366f1',
          selected: selectedNodeId === id,
          hasChildren,
          isExpanded,
          onToggleExpand: () => onToggleExpand(id),
          subdomain: node.subdomain,
          hierarchyLevel,
          childCount: hasChildren ? childCount : undefined,
        },
        zIndex: hierarchyLevel === 0 ? 10 : hierarchyLevel === 1 ? 5 : 1,
      };
    });

    return [...groupNodes, ...conceptNodes];
  }, [visibleNodeIds, positions, groups, selectedNodeId, expandedNodes, kb, activeTypeFilters, onToggleExpand]);

  const flowEdges: Edge[] = useMemo(() => {
    return kb.edges
      .filter(e => visibleNodeIds.has(e.source_id) && visibleNodeIds.has(e.target_id))
      .map((e, i) => {
        const style = RELATION_STYLES[e.relation_type] || { stroke: '#475569' };
        const isPartOf = e.relation_type === 'part-of';
        const isPrereq = e.relation_type === 'prerequisite-for';
        return {
          id: `e-${i}`,
          source: e.source_id,
          target: e.target_id,
          type: 'default',
          animated: isPrereq,
          label: e.label || (isPartOf ? '' : e.relation_type),
          labelStyle: { fill: '#64748b', fontSize: 9, fontWeight: 500 },
          labelBgStyle: { fill: '#1a1b2e', fillOpacity: 0.85 },
          labelBgPadding: [4, 2] as [number, number],
          labelBgBorderRadius: 3,
          style: {
            stroke: style.stroke,
            strokeWidth: isPartOf ? 1.5 : isPrereq ? 2 : 1.2,
            strokeDasharray: style.strokeDasharray,
            opacity: isPartOf ? 0.7 : 0.55,
          },
          markerEnd: {
            type: MarkerType.ArrowClosed,
            color: style.stroke,
            width: isPartOf ? 12 : 14,
            height: isPartOf ? 12 : 14,
          },
        };
      });
  }, [kb, visibleNodeIds]);

  const [nodes, setNodes, defaultOnNodesChange] = useNodesState(flowNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(flowEdges);

  const onNodesChange = useCallback((changes: NodeChange[]) => {
    defaultOnNodesChange(changes);
    for (const change of changes) {
      if (change.type === 'position' && change.position) {
        const nodeId = change.id;
        if (!nodeId.startsWith('group-')) {
          savedPositionsRef.current[nodeId] = { x: change.position.x, y: change.position.y };
          // Persist to localStorage only when drag ends (not every frame)
          if (!change.dragging) {
            savePositions(savedPositionsRef.current);
          }
        }
      }
    }
  }, [defaultOnNodesChange]);

  // Track which deps require a full position reset (layout changed)
  // vs a data-only update (e.g. selectedNodeId changed)
  const layoutKeyRef = useRef('');
  const layoutKey = useMemo(
    () => JSON.stringify([...visibleNodeIds].sort()) + '|' + JSON.stringify([...expandedNodes].sort()),
    [visibleNodeIds, expandedNodes]
  );

  useEffect(() => {
    const isLayoutChange = layoutKeyRef.current !== layoutKey;
    layoutKeyRef.current = layoutKey;

    if (isLayoutChange) {
      // Layout actually changed (expand/collapse/filter) — full reset
      setNodes(flowNodes);
    } else {
      // Only data changed (selection, etc.) — preserve current positions
      setNodes(prev => {
        const flowNodeMap = new Map(flowNodes.map(n => [n.id, n]));
        const prevIds = new Set(prev.map(n => n.id));
        const newIds = new Set(flowNodes.map(n => n.id));

        // Update existing nodes' data, keep their positions
        const updated = prev
          .filter(n => newIds.has(n.id))
          .map(n => {
            const fresh = flowNodeMap.get(n.id);
            if (!fresh) return n;
            return { ...n, data: fresh.data, style: fresh.style, zIndex: fresh.zIndex };
          });

        // Add any brand new nodes
        const added = flowNodes.filter(n => !prevIds.has(n.id));

        return [...updated, ...added];
      });
    }
  }, [flowNodes, setNodes, layoutKey]);

  useEffect(() => { setEdges(flowEdges); }, [flowEdges, setEdges]);

  const handleNodeClick = useCallback(
    (_: React.MouseEvent, node: Node) => {
      if (node.id.startsWith('group-')) return;
      onNodeClick(node.id);
    },
    [onNodeClick]
  );

  return (
    <div style={{ width: '100%', height: '100%', position: 'relative' }}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onNodeClick={handleNodeClick}
        nodeTypes={nodeTypes}
        fitView
        fitViewOptions={{ padding: 0.3 }}
        minZoom={0.05}
        maxZoom={2}
        proOptions={{ hideAttribution: true }}
      >
        <Background color="#2a2d4a" gap={24} />
        <Controls position="bottom-left" />
        <MiniMap
          nodeColor={(n) => {
            if (n.id.startsWith('group-')) return 'transparent';
            return n.data?.color as string || '#6366f1';
          }}
          maskColor="rgba(0,0,0,0.7)"
          style={{ background: '#12132a' }}
        />
      </ReactFlow>
      <Legend />
    </div>
  );
}
