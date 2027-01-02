import { Fragment, useRef, useEffect, useMemo, useState } from 'react';
import { FileCode2, Table2 } from 'lucide-react';
import CvOverview from './CvOverview';
import relations from './.snapshots/index.json';
import { descriptions } from './data/descriptions';

const assets = import.meta.glob<string>(
  ['/.snapshots/*.json', '!/.snapshots/dashboard.json', '!/.snapshots/index.json'],
  { eager: true, query: '?url&no-inline', import: 'default' }
);

const sampleUrls = new Map(Object.entries(assets).map(([path, url]) => [
  path.slice(path.lastIndexOf('/') + 1), url
]));

interface Sample {
  code: string;
  columns: Record<string, string>;
  rows: Record<string, unknown>[];
}

type ExplorerSection = 'warehouse' | 'file_explorer';
type ExplorerInspectorTab = 'code' | 'preview';
type ExplorerLayer = 'stg' | 'int' | 'mart';

interface ExplorerNode {
  id: string;
  name: string;
  relationName: string;
  description: string;
  section: ExplorerSection;
  layer?: ExplorerLayer;
}

type ExplorerNavigation =
  | { kind: 'overview' }
  | { kind: 'detail'; node: ExplorerNode; tab: ExplorerInspectorTab };

const EXPLORER_LAYER_LABELS: Record<ExplorerLayer, string> = {
  stg:  'staging',
  int:  'intermediate',
  mart: 'mart',
};

const LAYER_COLORS: Record<ExplorerLayer, string> = {
  stg:  'text-yellow-400',
  int:  'text-orange-400',
  mart: 'text-emerald-400',
};

function Inspector({ relation, tab }: { relation: string; tab: ExplorerInspectorTab }) {
  const [sample, setSample] = useState<Sample | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const timeout = setTimeout(() => {
      controller.abort();
      setFailed(true);
    }, 15000);
    async function load() {
      try {
        const url = sampleUrls.get(`${relation}.json`);
        if (!url) throw new Error('Unknown sample');
        const response = await fetch(url, { signal: controller.signal });
        if (!response.ok) throw new Error('Sample unavailable');
        const value: Sample = await response.json();
        if (!value.code || !value.columns || !Array.isArray(value.rows)) throw new Error('Invalid sample');
        if (!controller.signal.aborted) setSample(value);
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      } finally {
        clearTimeout(timeout);
      }
    }
    void load();
    return () => {
      clearTimeout(timeout);
      controller.abort();
    };
  }, [relation, attempt]);

  if (failed) return (
    <div role="alert" className="p-4 text-sm">
      Could not load the sample.
      <button type="button" className="ml-2 text-primary underline" onClick={() => {
        setFailed(false);
        setAttempt((n) => n + 1);
      }}>Retry</button>
    </div>
  );
  if (!sample) return <p role="status" className="p-4 text-sm">Loading sample…</p>;
  if (tab === 'code') return (
    <pre aria-label="Definition" tabIndex={0} className="flex-1 overflow-auto p-4 font-mono text-xs leading-6">
      <code>{sample.code}</code>
    </pre>
  );
  const columns = Object.keys(sample.columns);
  return (
    <div className="flex-1 overflow-auto" tabIndex={0} aria-label="Preview results">
      <table className="w-full font-mono text-xs">
        <thead className="sticky top-0 bg-panel-bg">
          <tr>
            {columns.map((col) => (
              <th key={col} className="border-b border-border-subtle px-3 py-2 text-left font-medium text-text-dim">
                {col}
                <span className="ml-1 text-[9px] text-text-dim">{sample.columns[col].split('(')[0]}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sample.rows.map((row, i) => (
            <tr key={i} className={i % 2 === 0 ? 'bg-app-bg/30' : ''}>
              {columns.map((col) => (
                <td key={col} className="border-b border-border-subtle/50 px-3 py-1.5 text-text-dim">
                  {row[col] != null && typeof row[col] === 'object' ? JSON.stringify(row[col]) : String(row[col] ?? '')}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="border-t border-border-subtle px-3 py-2 font-mono text-[10px] text-text-dim">
        {sample.rows.length} rows · snapshot
        {sample.rows.length === 0 && ' · No rows to display'}
      </div>
    </div>
  );
}

// ─── Explorer node builder ────────────────────────────────────────────────────

const EXPLORER_NODES: ExplorerNode[] = relations.map(({ name, layer }) => ({
  id: name,
  name: layer === 'raw' ? name : name + '.sql',
  relationName: name,
  description: descriptions[name] ?? '',
  section: layer === 'raw' ? 'warehouse' : 'file_explorer',
  layer: layer === 'raw' ? undefined : layer === 'staging' ? 'stg' : layer === 'intermediate' ? 'int' : 'mart',
}));
const DEFAULT_EXPLORER_NODE = EXPLORER_NODES.find((n) => n.id === 'person') ?? EXPLORER_NODES[0];

export default function Explorer({ active }: { active: boolean }) {
  const [explorerSearch, setExplorerSearch] = useState('');
  const [navigation, setNavigation] = useState<ExplorerNavigation>({ kind: 'overview' });
  const origin = useRef('cv-browse');
  const focusTarget = useRef<string | null>(null);

  useEffect(() => {
    if (active && focusTarget.current) {
      document.getElementById(focusTarget.current)?.focus();
      focusTarget.current = null;
    }
  }, [active, navigation.kind]);

  function openInput(relation: string | null) {
    origin.current = 'cv-' + (relation ?? 'browse');
    focusTarget.current = 'cv-back';
    const node = EXPLORER_NODES.find(item => item.id === relation) ?? DEFAULT_EXPLORER_NODE;
    setExplorerSearch('');
    selectNode(node, relation && relation !== 'mart__cv' ? 'preview' : 'code');
  }

  const filteredNodes = useMemo(() => {
    const q = explorerSearch.trim().toLowerCase();
    if (!q) return EXPLORER_NODES;
    return EXPLORER_NODES.filter((n) => n.name.toLowerCase().includes(q) || n.description.toLowerCase().includes(q));
  }, [explorerSearch]);

  const warehouseNodes = filteredNodes.filter((n) => n.section === 'warehouse');
  const fileNodes      = filteredNodes.filter((n) => n.section === 'file_explorer');
  const nodesByLayer   = {
    stg:  fileNodes.filter((n) => n.layer === 'stg'),
    int:  fileNodes.filter((n) => n.layer === 'int'),
    mart: fileNodes.filter((n) => n.layer === 'mart'),
  };

  function selectNode(node: ExplorerNode, tab: ExplorerInspectorTab = 'code') {
    setNavigation({ kind: 'detail', node, tab });
  }

  if (!active) return null;
  if (navigation.kind === 'overview') return <CvOverview open={openInput} />;
  const { node: activeExplorerNode, tab: explorerInspectorTab } = navigation;

  return (
    <>
    <button id="cv-back" className="mb-3 scroll-mt-32 text-sm text-text-main hover:underline"
      onClick={() => {
        focusTarget.current = origin.current;
        setNavigation({ kind: 'overview' });
      }}>← Back to diagram</button>
    <section className="flex h-[calc(100dvh-12rem)] min-h-[500px] flex-col md:flex-row lg:h-[calc(100vh-10rem)] overflow-hidden rounded-xl border border-border-subtle bg-panel-bg/60">

      {/* Left sidebar: object browser */}
      <nav aria-label="Tables and models" className="flex h-44 md:h-auto md:w-64 shrink-0 flex-col border-b md:border-b-0 md:border-r border-border-subtle">
        <div className="p-3">
          <input
            type="search"
            aria-label="Search tables and models"
            placeholder="Search tables & models…"
            value={explorerSearch}
            onChange={(e) => setExplorerSearch(e.target.value)}
            className="w-full rounded border border-border-subtle bg-app-bg px-3 py-1.5 font-mono text-xs text-text-main placeholder:text-text-dim focus:ring-2 focus:ring-primary"
          />
        </div>
        <div className="flex-1 overflow-y-auto">
          {/* Source tables */}
          <div className="px-3 py-1.5">
            <p className="font-mono text-[9px] uppercase tracking-[0.15em] text-text-dim">Data Warehouse</p>
          </div>
          {warehouseNodes.map((node) => (
            <button
              key={node.id}
              type="button"
              aria-pressed={activeExplorerNode.id === node.id}
              onClick={() => selectNode(node)}
              className={`flex w-full items-center gap-2 px-3 py-1.5 text-left font-mono text-xs transition ${
                activeExplorerNode.id === node.id ? 'bg-primary/10 text-text-main' : 'text-text-dim hover:bg-panel-highlight hover:text-text-main'
              }`}
            >
              <Table2 size={11} className={activeExplorerNode.id === node.id ? 'text-primary' : 'text-text-dim'} />
              <span className="truncate">{node.name}</span>
            </button>
          ))}

          {/* File explorer layers */}
          {(['stg', 'int', 'mart'] as ExplorerLayer[]).map((layer) => (
            nodesByLayer[layer].length > 0 && (
              <Fragment key={layer}>
                <div className="mt-3 px-3 py-1">
                  <p className={`font-mono text-[9px] uppercase tracking-[0.15em] ${LAYER_COLORS[layer]}`}>
                    {EXPLORER_LAYER_LABELS[layer]}
                  </p>
                </div>
                {nodesByLayer[layer].map((node) => (
                  <button
                    key={node.id}
                    type="button"
                    aria-pressed={activeExplorerNode.id === node.id}
                    onClick={() => selectNode(node)}
                    className={`flex w-full items-center gap-2 px-3 py-1.5 text-left font-mono text-xs transition ${
                      activeExplorerNode.id === node.id ? 'bg-primary/10 text-text-main' : 'text-text-dim hover:bg-panel-highlight hover:text-text-main'
                    }`}
                  >
                    <FileCode2 size={11} className={activeExplorerNode.id === node.id ? 'text-primary' : 'text-text-dim'} />
                    <span className="truncate">{node.name}</span>
                  </button>
                ))}
              </Fragment>
            )
          ))}
        </div>
      </nav>

      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle px-4 py-3 [overflow-wrap:anywhere]">
          <div>
            <p className="font-mono text-sm font-semibold">{activeExplorerNode.name}</p>
            <p className="mt-0.5 text-xs text-text-dim">{activeExplorerNode.description}</p>
          </div>
          <div className="flex gap-1">
            {(['code', 'preview'] as const).map((t) => (
              <button
                key={t}
                type="button"
                aria-pressed={explorerInspectorTab === t}
                onClick={() => selectNode(activeExplorerNode, t)}
                className={`rounded px-3 py-1.5 font-mono text-xs transition ${
                  explorerInspectorTab === t ? 'bg-primary/15 text-primary' : 'text-text-dim hover:text-text-main'
                }`}
              >
                {t === 'code' ? 'Code' : 'Preview'}
              </button>
            ))}
          </div>
        </div>

        <Inspector key={activeExplorerNode.id} relation={activeExplorerNode.relationName} tab={explorerInspectorTab} />
      </div>
    </section>
    </>
  );
}
