import { useState, useEffect, useMemo, useRef } from 'react';
import MiniSearch from 'minisearch';
import knowledgeBase, { type KnowledgeNode } from '../data/knowledgeBase';
import './SearchBar.css';

interface Props {
  onSelect: (nodeId: string) => void;
  query: string;
  setQuery: (q: string) => void;
}

interface EnrichedResult {
  id: string;
  node: KnowledgeNode;
  relatedNodes: KnowledgeNode[];
  score: number;
}

export default function SearchBar({ onSelect, query, setQuery }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const miniSearch = useMemo(() => {
    const ms = new MiniSearch({
      fields: ['title', 'short_definition', 'long_explanation', 'tags_str', 'synonyms_str', 'type', 'subdomain'],
      storeFields: ['title'],
      searchOptions: {
        boost: { title: 3, tags_str: 2, synonyms_str: 2 },
        fuzzy: 0.2,
        prefix: true,
      },
    });

    const docs = knowledgeBase.nodes.map(n => ({
      id: n.id,
      title: n.title,
      short_definition: n.short_definition,
      long_explanation: n.long_explanation,
      tags_str: n.tags.join(' '),
      synonyms_str: (n.synonyms || []).join(' '),
      type: n.type,
      subdomain: n.subdomain,
    }));

    ms.addAll(docs);
    return ms;
  }, []);

  const enrichedResults: EnrichedResult[] = useMemo(() => {
    if (!query.trim()) return [];
    const raw = miniSearch.search(query).slice(0, 12);

    return raw
      .map(r => {
        const node = knowledgeBase.nodes.find(n => n.id === r.id);
        if (!node) return null;

        const relatedEdges = knowledgeBase.edges.filter(
          e => e.source_id === r.id || e.target_id === r.id
        );
        const relatedIds = relatedEdges.map(e =>
          e.source_id === r.id ? e.target_id : e.source_id
        );
        const relatedNodes = relatedIds
          .map(id => knowledgeBase.nodes.find(n => n.id === id))
          .filter((n): n is KnowledgeNode => n !== undefined)
          .slice(0, 4);

        return { id: r.id as string, node, relatedNodes, score: r.score };
      })
      .filter((r): r is EnrichedResult => r !== null);
  }, [query, miniSearch]);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as HTMLElement)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  return (
    <div className="search-bar" ref={containerRef}>
      <input
        type="text"
        placeholder="Search concepts (e.g., dilation, U-Net, backprop)..."
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setIsOpen(true);
        }}
        onFocus={() => setIsOpen(true)}
        className="search-input"
      />
      {isOpen && enrichedResults.length > 0 && (
        <div className="search-results">
          {enrichedResults.map(r => (
            <button
              key={r.id}
              className="search-result"
              onClick={() => {
                onSelect(r.id);
                setIsOpen(false);
              }}
            >
              <div className="search-result-header">
                <span className="search-result-title">{r.node.title}</span>
                <span className={`search-result-type type-${r.node.type.toLowerCase()}`}>
                  {r.node.type}
                </span>
              </div>
              <div className="search-result-snippet">
                {r.node.short_definition}
              </div>
              {r.node.sources.length > 0 && (
                <div className="search-result-source">
                  {r.node.sources[0]}
                </div>
              )}
              {r.relatedNodes.length > 0 && (
                <div className="search-result-related">
                  Related: {r.relatedNodes.map(n => n.title).join(', ')}
                </div>
              )}
            </button>
          ))}
        </div>
      )}
      {isOpen && query.trim() && enrichedResults.length === 0 && (
        <div className="search-results">
          <div className="search-no-results">No results for "{query}"</div>
        </div>
      )}
    </div>
  );
}
