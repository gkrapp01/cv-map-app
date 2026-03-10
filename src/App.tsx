import { useState, useCallback, useMemo } from 'react';
import { ReactFlowProvider } from '@xyflow/react';
import GraphView from './components/GraphView';
import DetailPanel from './components/DetailPanel';
import SearchBar from './components/SearchBar';
import FilterBar from './components/FilterBar';
import knowledgeBase from './data/knowledgeBase';
import './App.css';

function App() {
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTypeFilters, setActiveTypeFilters] = useState<string[]>([]);
  const [activeSubdomainFilters, setActiveSubdomainFilters] = useState<string[]>([]);
  const [examMode, setExamMode] = useState(false);
  const [expandedNodes, setExpandedNodes] = useState<Set<string>>(() => {
    return new Set(knowledgeBase.nodes.filter(n => n.type === 'Area').map(n => n.id));
  });

  const selectedNode = useMemo(() => {
    if (!selectedNodeId) return null;
    return knowledgeBase.nodes.find(n => n.id === selectedNodeId) || null;
  }, [selectedNodeId]);

  const handleNodeClick = useCallback((nodeId: string) => {
    setSelectedNodeId(nodeId);
  }, []);

  const handleNodeNavigate = useCallback((nodeId: string) => {
    setSelectedNodeId(nodeId);
    setExpandedNodes(prev => {
      const next = new Set(prev);
      next.add(nodeId);
      knowledgeBase.edges
        .filter(e => e.source_id === nodeId && e.relation_type === 'part-of')
        .forEach(e => next.add(e.target_id));
      return next;
    });
  }, []);

  const handleToggleExpand = useCallback((nodeId: string) => {
    setExpandedNodes(prev => {
      const next = new Set(prev);
      if (next.has(nodeId)) {
        next.delete(nodeId);
      } else {
        next.add(nodeId);
      }
      return next;
    });
  }, []);

  const handleSearchSelect = useCallback((nodeId: string) => {
    setSelectedNodeId(nodeId);
    setExpandedNodes(prev => {
      const next = new Set(prev);
      next.add(nodeId);
      knowledgeBase.edges
        .filter(e => e.source_id === nodeId && e.relation_type === 'part-of')
        .forEach(e => next.add(e.target_id));
      return next;
    });
  }, []);

  return (
    <ReactFlowProvider>
      <div className={`app ${examMode ? 'exam-mode' : ''}`}>
        <header className="app-header">
          <div className="header-left">
            <h1>CV Knowledge Map</h1>
          </div>
          <div className="header-controls">
            <SearchBar
              onSelect={handleSearchSelect}
              query={searchQuery}
              setQuery={setSearchQuery}
            />
            <button
              className={`exam-toggle ${examMode ? 'active' : ''}`}
              onClick={() => setExamMode(!examMode)}
            >
              {examMode ? 'Exit Exam Mode' : 'Exam Mode'}
            </button>
          </div>
        </header>
        <FilterBar
          activeTypeFilters={activeTypeFilters}
          setActiveTypeFilters={setActiveTypeFilters}
          activeSubdomainFilters={activeSubdomainFilters}
          setActiveSubdomainFilters={setActiveSubdomainFilters}
        />
        <div className="app-body">
          <div className="graph-container">
            <GraphView
              onNodeClick={handleNodeClick}
              onToggleExpand={handleToggleExpand}
              selectedNodeId={selectedNodeId}
              expandedNodes={expandedNodes}
              activeTypeFilters={activeTypeFilters}
              activeSubdomainFilters={activeSubdomainFilters}
            />
          </div>
          {selectedNode && (
            <DetailPanel
              node={selectedNode}
              examMode={examMode}
              onNavigate={handleNodeNavigate}
              onClose={() => setSelectedNodeId(null)}
            />
          )}
        </div>
      </div>
    </ReactFlowProvider>
  );
}

export default App;
