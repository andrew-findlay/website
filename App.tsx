import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDownToLine,
  ArrowUpRight,
  Briefcase,
  CircleDot,
  ExternalLink,
  FileCode2,
  Globe2,
  GraduationCap,
  Mail,
  MapPin,
  Moon,
  Phone,
  Sun,
  Table2,
  TerminalSquare,
  Zap,
} from 'lucide-react';
import dashboard from './.snapshots/dashboard.json';
import relations from './.snapshots/index.json';
import avatar from './public/avatar.jpg';
import type { DashboardSnapshot } from './data/snapshot';
import { descriptions } from './data/descriptions';

const cv: DashboardSnapshot = dashboard;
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

type AppTab = 'dashboard' | 'data-explorer' | 'export';
type ExplorerSection = 'warehouse' | 'file_explorer';
type ExplorerInspectorTab = 'code' | 'preview';
type ThemeMode = 'dark' | 'light';
type ExplorerLayer = 'stg' | 'int' | 'mart';

interface ExplorerNode {
  id: string;
  name: string;
  relationName: string;
  description: string;
  section: ExplorerSection;
  layer?: ExplorerLayer;
}

// ─── Constants ───────────────────────────────────────────────────────────────

const APP_TABS: Array<{ id: AppTab; label: string }> = [
  { id: 'dashboard',     label: 'Dashboard' },
  { id: 'data-explorer', label: 'Data Explorer' },
  { id: 'export',        label: 'Export' },
];

const CV_PDF_URL = new URL('./docs/assets/Andrew-Findlay-CV.pdf', import.meta.url).href;
const THEME_STORAGE_KEY = 'careeros-theme-mode';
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

// ─── Helpers ─────────────────────────────────────────────────────────────────


function parseDateValue(value: unknown): Date | null {
  if (!value) return null;
  if (value instanceof Date) return value;
  const d = new Date(String(value));
  return isNaN(d.getTime()) ? null : d;
}

function monthDiff(a: Date, b: Date): number {
  return (b.getUTCFullYear() - a.getUTCFullYear()) * 12 + (b.getUTCMonth() - a.getUTCMonth());
}

function monthSpanInclusive(a: Date, b: Date): number {
  return monthDiff(a, b) + 1;
}

function formatMonthYear(date: Date): string {
  return date.toLocaleDateString('en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' });
}

function formatRolePeriod(start: unknown, end: unknown, isCurrent: boolean): string {
  const s = parseDateValue(start);
  const e = parseDateValue(end);
  const startStr = s ? formatMonthYear(s) : '?';
  const endStr = isCurrent ? 'Present' : (e ? formatMonthYear(e) : '?');
  return `${startStr} – ${endStr}`;
}

function contactIcon(kind: string) {
  if (kind === 'email')   return <Mail size={13} />;
  if (kind === 'phone')   return <Phone size={13} />;
  if (kind === 'website') return <Globe2 size={13} />;
  return <Globe2 size={13} />;
}

function toContactHref(kind: string, value: string): string | undefined {
  if (kind === 'email')   return `mailto:${value}`;
  if (kind === 'phone')   return `tel:${value}`;
  if (kind === 'website') return value;
  return undefined;
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function InfoLine({ icon, label, href }: { icon: React.ReactNode; label: string; href?: string }) {
  const cls = 'flex items-center gap-1.5 truncate max-w-[220px]';
  const opensNewTab = /^https?:\/\//i.test(href ?? '');
  return href ? (
    <a
      href={href}
      className={`${cls} hover:text-primary transition-colors`}
      aria-label={opensNewTab ? `${label} (opens in a new tab)` : undefined}
      {...(opensNewTab ? { target: '_blank', rel: 'noreferrer' } : {})}
    >
      {icon}<span className="truncate">{label}</span>
    </a>
  ) : (
    <span className={cls}>{icon}<span className="truncate">{label}</span></span>
  );
}

function AnimatedCounter({ target, suffix = '' }: { target: number; suffix?: string }) {
  const [display, setDisplay] = useState(0);
  const startRef = useRef<number | null>(null);
  const rafRef = useRef<number>(0);
  const duration = 1200;

  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setDisplay(target);
      return;
    }
    startRef.current = null;
    const animate = (now: number) => {
      if (startRef.current === null) startRef.current = now;
      const elapsed = now - startRef.current;
      const progress = Math.min(elapsed / duration, 1);
      // ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(eased * target));
      if (progress < 1) rafRef.current = requestAnimationFrame(animate);
    };
    rafRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafRef.current);
  }, [target]);

  return <>{display}{suffix}</>;
}

function MetricCard({ label, value, subtitle, icon }: {
  label: string;
  value: number;
  subtitle: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="group relative overflow-hidden rounded-xl border border-border-subtle bg-panel-bg/80 p-4 transition-all hover:border-primary/50 hover:bg-panel-bg">
      {/* Subtle glow on hover */}
      <div className="pointer-events-none absolute inset-0 rounded-xl opacity-0 transition-opacity group-hover:opacity-100"
           style={{ background: 'radial-gradient(circle at 50% 0%, rgba(60,131,246,0.08) 0%, transparent 70%)' }} />
      <div className="relative">
        <div className="mb-3 flex items-center justify-between">
          <span className="font-mono text-[10px] uppercase tracking-[0.15em] text-text-dim">{label}</span>
          <span className="text-text-dim/60">{icon}</span>
        </div>
        <p className="font-mono text-3xl font-bold tabular-nums text-text-main">
          <AnimatedCounter target={value} />
        </p>
        <p className="mt-1 text-xs text-text-dim">{subtitle}</p>
      </div>
    </div>
  );
}

function SkillPill({ skill, category }: { skill: string; category: string }) {
  const colorMap: Record<string, string> = {
    'Programming Languages': 'bg-orange-500/10 text-orange-300 border-orange-500/20',
    'Warehousing':           'bg-blue-500/10 text-blue-300 border-blue-500/20',
    'Analytics Engineering': 'bg-emerald-500/10 text-emerald-300 border-emerald-500/20',
    'Ingestion':             'bg-purple-500/10 text-purple-300 border-purple-500/20',
    'IaC':                   'bg-yellow-500/10 text-yellow-300 border-yellow-500/20',
    'AI & Automation':       'bg-pink-500/10 text-pink-300 border-pink-500/20',
  };
  const cls = colorMap[category] ?? 'bg-text-dim/10 text-text-dim border-border-subtle';
  return (
    <span className={`inline-flex items-center rounded border px-1.5 py-0.5 font-mono text-[10px] ${cls}`}>
      {skill}
    </span>
  );
}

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

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('dashboard');
  const [themeMode, setThemeMode] = useState<ThemeMode>(() => {
    try { return (localStorage.getItem(THEME_STORAGE_KEY) as ThemeMode) ?? 'dark'; } catch { return 'dark'; }
  });
  const [showPreHistory, setShowPreHistory] = useState(false);
  const [explorerSearch, setExplorerSearch] = useState('');
  const [activeExplorerNode, setActiveExplorerNode] = useState<ExplorerNode>(DEFAULT_EXPLORER_NODE);
  const [explorerInspectorTab, setExplorerInspectorTab] = useState<ExplorerInspectorTab>('code');
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', themeMode);
    try { localStorage.setItem(THEME_STORAGE_KEY, themeMode); } catch { /* ignore */ }
  }, [themeMode]);

  const experienceRows = useMemo(() => cv.experience.map((row) => ({
    ...row,
    id: `${row.employer}-${row.title}-${row.start_date}`,
    timelineStart: new Date(row.start_date),
    timelineEnd: row.is_current ? new Date() : new Date(row.end_date),
  })).sort((a, b) => b.timelineStart.getTime() - a.timelineStart.getTime()), []);
  const skillRows = cv.skills;

  const skillsByCategory = useMemo(() => {
    const map = new Map<string, typeof skillRows>();
    skillRows.forEach((s) => {
      const cat = String(s.category ?? 'Other');
      if (!map.has(cat)) map.set(cat, []);
      map.get(cat)!.push(s);
    });
    return map;
  }, [skillRows]);

  // ── Timeline bounds ──
  const currentRole = useMemo(() => experienceRows.find((r) => r.is_current) ?? experienceRows[0] ?? null, [experienceRows]);

  // Pre-TotallyMoney history toggle (keeping same UX pattern)
  const earlyRows = useMemo(() => {
    const tmStart = experienceRows.find((r) => r.employer.toLowerCase().includes('totallymoney'))?.timelineStart;
    if (!tmStart) return [];
    return experienceRows.filter((r) => r.timelineStart < tmStart);
  }, [experienceRows]);

  const visibleRows = useMemo(() => {
    const tmStart = experienceRows.find((r) => r.employer.toLowerCase().includes('totallymoney'))?.timelineStart;
    if (!tmStart || showPreHistory) return experienceRows;
    return experienceRows.filter((r) => r.timelineStart >= tmStart);
  }, [experienceRows, showPreHistory]);

  const timelineBounds = useMemo(() => {
    if (visibleRows.length === 0) { const now = new Date(); return { min: now, max: now, spanMonths: 1 }; }
    const min = new Date(Math.min(...visibleRows.map((r) => r.timelineStart.getTime())));
    const max = new Date(Math.max(...visibleRows.map((r) => r.timelineEnd.getTime())));
    return { min, max, spanMonths: Math.max(1, monthSpanInclusive(min, max)) };
  }, [visibleRows]);

  const yearsExperience = useMemo(() => {
    const dataStart = experienceRows.filter((r) => !earlyRows.includes(r)).at(-1)?.timelineStart ?? new Date();
    const now = new Date();
    const years = now.getFullYear() - dataStart.getFullYear();
    const monthAdjust = now.getMonth() < dataStart.getMonth() ||
      (now.getMonth() === dataStart.getMonth() && now.getDate() < dataStart.getDate()) ? 1 : 0;
    return years - monthAdjust;
  }, [earlyRows, experienceRows]);

  // ── Explorer ──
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

  function selectNode(node: ExplorerNode) {
    setActiveExplorerNode(node);
    setExplorerInspectorTab('code');
  }

  // ─── Render ────────────────────────────────────────────────────────────────
  return (
    <>

      <div className="min-h-screen bg-app-bg text-text-main">
        {/* ── Dot-grid background ── */}
        <div
          className="pointer-events-none fixed inset-0 z-0 opacity-[0.035]"
          style={{ backgroundImage: 'radial-gradient(circle, currentColor 1px, transparent 1px)', backgroundSize: '28px 28px' }}
        />

        {/* ── Header ── */}
        <header className="sticky top-0 z-30 border-b border-border-subtle/80 bg-app-bg/95 backdrop-blur">
          <div className="mx-auto flex w-full max-w-[1400px] flex-wrap items-center justify-between gap-2 px-4 py-2 lg:h-14 lg:flex-nowrap md:px-6">
            {/* Brand */}
            <div className="flex items-center gap-2">
              <div className="flex h-6 w-6 items-center justify-center rounded border border-primary/50 bg-primary/10">
                <TerminalSquare size={13} className="text-primary" />
              </div>
              <span className="font-mono text-sm font-semibold tracking-tight">CareerOS</span>
              <span className="hidden font-mono text-[11px] text-text-dim sm:inline">// Andrew Findlay</span>
            </div>

            {/* Nav */}
            <nav aria-label="Portfolio views" className="order-last flex w-full justify-center lg:order-none lg:w-auto items-center gap-1 rounded-lg border border-border-subtle bg-panel-bg/70 p-1">
              {APP_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  aria-pressed={activeTab === tab.id}
                  className={`rounded-md px-2 sm:px-3 py-1.5 text-sm transition ${
                    activeTab === tab.id
                      ? 'bg-panel-highlight text-text-main shadow-[inset_0_0_0_1px_rgba(60,131,246,0.4)]'
                      : 'text-text-dim hover:text-text-main'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </nav>

            {/* Controls */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setThemeMode((p) => p === 'dark' ? 'light' : 'dark')}
                className="inline-flex items-center gap-1.5 rounded-md border border-border-subtle bg-panel-bg px-2.5 py-1.5 text-xs text-text-main transition hover:border-primary"
              >
                {themeMode === 'dark' ? <Sun size={12} /> : <Moon size={12} />}
                {themeMode === 'dark' ? 'Light' : 'Dark'}
              </button>
            </div>
          </div>
        </header>

        <main className="relative z-10 mx-auto w-full max-w-[1400px] px-4 py-6 md:px-6">

          {/* ══════════════════════════════════════════
              DASHBOARD TAB
          ══════════════════════════════════════════ */}
          {activeTab === 'dashboard' && (
            <section className="space-y-6" aria-label="Dashboard">

              {/* Profile hero */}
              <article className="relative overflow-hidden rounded-xl border border-border-subtle bg-panel-bg/80 p-6">
                {/* Background accent */}
                <div className="pointer-events-none absolute right-0 top-0 h-48 w-48 rounded-full opacity-10"
                     style={{ background: 'radial-gradient(circle, #3c83f6 0%, transparent 70%)', transform: 'translate(30%, -30%)' }} />
                <div className="relative grid gap-5 lg:grid-cols-[auto_minmax(0,1fr)_auto] lg:items-start">
                  {/* Avatar */}
                  <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl border-2 border-primary/30">
                    <img src={avatar} alt={cv.person.name} className="h-full w-full object-cover object-top" />
                  </div>
                  {/* Bio */}
                  <div>
                    <h1 className="text-2xl font-bold leading-tight tracking-tight">{cv.person.name}</h1>
                    <p className="mt-1 font-mono text-sm text-primary">{cv.person.headline}</p>
                    <p className="mt-2 max-w-2xl text-sm leading-relaxed text-text-dim">{cv.person.summary}</p>
                  </div>
                  {/* Contact */}
                  <div className="flex flex-col gap-2 text-xs text-text-dim">
                    <InfoLine icon={<MapPin size={13} />} label={cv.person.location} />
                    {cv.contact_methods.map((m) => (
                      <InfoLine
                        key={m.kind}
                        icon={contactIcon(m.kind)}
                        label={m.kind === 'website' ? 'Portfolio website' : m.value}
                        href={toContactHref(m.kind, m.value)}
                      />
                    ))}
                    {cv.social_profiles.map((s) => (
                      <InfoLine key={s.platform} icon={<ExternalLink size={13} />} label={s.platform} href={s.url} />
                    ))}
                  </div>
                </div>
              </article>

              {/* Metric cards */}
              <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <MetricCard label="Experience" value={yearsExperience} subtitle="years in data" icon={<Briefcase size={15} />} />
                <MetricCard label="Roles"       value={experienceRows.length} subtitle="positions tracked" icon={<CircleDot size={15} />} />
                <MetricCard label="Current tenure" value={currentRole?.tenure_months ?? 0} subtitle={`months at ${currentRole.employer}`} icon={<Zap size={15} />} />
                <MetricCard label="Skills" value={skillRows.length} subtitle="tracked across roles" icon={<Table2 size={15} />} />
              </section>

              {/* Main grid: Timeline + right sidebar */}
              <section className="grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">

                {/* ── Experience timeline ── */}
                <article className="rounded-xl border border-border-subtle bg-panel-bg/80">
                  <div className="flex items-center justify-between border-b border-border-subtle px-5 py-3.5">
                    <h2 className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-[0.12em] text-text-dim">
                      <CircleDot size={14} className="text-primary" />
                      Experience Log
                    </h2>
                    <div className="flex items-center gap-2">
                      {earlyRows.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setShowPreHistory((p) => !p)}
                          className="rounded border border-border-subtle bg-panel-highlight/40 px-2 py-1 font-mono text-[10px] text-text-dim hover:border-primary hover:text-text-main"
                        >
                          {showPreHistory ? 'Collapse' : `+${earlyRows.length} earlier`}
                        </button>
                      )}
                      <button type="button" onClick={() => setActiveTab('data-explorer')} className="flex items-center gap-1 text-xs text-primary hover:text-blue-300">
                        Explore <ArrowUpRight size={11} />
                      </button>
                    </div>
                  </div>

                  {/* Timeline axis */}
                  <div className="px-5 pb-0 pt-4">
                    <div className="relative mb-4 h-6">
                      <div className="absolute left-0 right-0 top-3 h-px bg-border-subtle" />
                      {[timelineBounds.min.getUTCFullYear(), timelineBounds.max.getUTCFullYear()].map((yr, i) => {
                        const left = i === 0 ? 0 : 100;
                        return (
                          <div key={yr} className="absolute -translate-x-1/2" style={{ left: `${left}%` }}>
                            <div className="h-3 w-px bg-border-subtle mx-auto" />
                            <p className="mt-0.5 font-mono text-[9px] text-text-dim">{yr}</p>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Role cards */}
                  <div className="space-y-3 px-5 pb-5">
                    {visibleRows.map((row) => {
                      const offsetMonths = monthDiff(timelineBounds.min, row.timelineStart);
                      const durMonths = Math.max(1, monthSpanInclusive(row.timelineStart, row.timelineEnd));
                      const left = (offsetMonths / timelineBounds.spanMonths) * 100;
                      const width = (durMonths / timelineBounds.spanMonths) * 100;

                      return (
                        <article
                          key={row.id}
                          className={`group rounded-lg border bg-panel-highlight/20 p-4 transition-all hover:bg-panel-highlight/40 ${
                            row.is_current
                              ? 'border-primary/30 shadow-[0_0_0_1px_rgba(60,131,246,0.1)]'
                              : 'border-border-subtle'
                          }`}
                        >
                          {/* Role header */}
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                              <div className="flex items-center gap-2">
                                <p className="font-semibold">{row.title}</p>
                                {row.is_current && (
                                  <span className="flex items-center gap-1 rounded-full border border-emerald-800/60 bg-emerald-950/60 px-2 py-0.5 font-mono text-[9px] text-emerald-400">
                                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                                    Current
                                  </span>
                                )}
                              </div>
                              <p className="font-mono text-xs text-primary">{row.employer}</p>
                            </div>
                            <div className="text-right">
                              <span className="rounded border border-border-subtle bg-app-bg px-2 py-0.5 font-mono text-[10px] text-text-dim">
                                {formatRolePeriod(row.start_date, row.end_date, row.is_current)}
                              </span>
                              <p className="mt-1 font-mono text-[10px] text-text-dim">{row.employment_type}</p>
                            </div>
                          </div>

                          {/* Mini timeline bar */}
                          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-app-bg">
                            <div
                              className={`h-full rounded-full transition-all ${row.is_current ? 'bg-primary' : 'bg-primary/40'}`}
                              style={{ marginLeft: `${left}%`, width: `${Math.max(width, 2)}%` }}
                            />
                          </div>

                          {/* Summary */}
                          <p className="mt-3 text-xs leading-relaxed text-text-dim">{row.summary}</p>

                          {/* Achievements */}
                          {row.achievements.length > 0 && (
                            <ul className="mt-3 space-y-1.5">
                              {row.achievements.map((a) => (
                                <li key={a} className="flex gap-2 text-xs text-text-dim">
                                  <span className="mt-0.5 shrink-0 text-primary">▸</span>
                                  <span>{a}</span>
                                </li>
                              ))}
                            </ul>
                          )}

                          {/* Skills used in this role — the key new addition */}
                          {row.skills_used.length > 0 && (
                            <div className="mt-3 flex flex-wrap gap-1.5">
                              {row.skills_used.map((s) => (
                                <SkillPill key={s.skill} skill={s.skill} category={s.category} />
                              ))}
                            </div>
                          )}
                        </article>
                      );
                    })}
                  </div>
                </article>

                {/* ── Right sidebar ── */}
                <div className="space-y-6">

                  {/* Skills matrix */}
                  <article className="rounded-xl border border-border-subtle bg-panel-bg/80">
                    <div className="border-b border-border-subtle px-5 py-3.5">
                      <h2 className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-text-dim flex items-center gap-2">
                        <Zap size={14} className="text-primary" />
                        Skills Matrix
                      </h2>
                    </div>
                    <div className="p-5 space-y-4">
                      {Array.from(skillsByCategory.entries()).map(([cat, skills]) => (
                        <div key={cat}>
                          <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.12em] text-text-dim">{cat}</p>
                          <div className="flex flex-wrap gap-2">
                            {skills.map((s) => (
                              <span
                                key={String(s.skill)}
                                className="rounded-md border border-border-subtle bg-panel-highlight/30 px-2.5 py-1.5 text-sm text-text-main transition-colors hover:border-primary/50 hover:bg-panel-highlight/60"
                              >
                                {String(s.skill)}
                              </span>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </article>

                  {/* Education */}
                  <article className="rounded-xl border border-border-subtle bg-panel-bg/80">
                    <div className="border-b border-border-subtle px-5 py-3.5">
                      <h2 className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-text-dim flex items-center gap-2">
                        <GraduationCap size={14} className="text-primary" />
                        Education
                      </h2>
                    </div>
                    <div className="space-y-3 p-5">
                      {cv.education.map((edu) => (
                        <div key={edu.institution + edu.credential} className="rounded-lg border border-border-subtle bg-panel-highlight/20 p-3">
                          <p className="text-sm font-semibold leading-snug">{edu.institution}</p>
                          <p className="mt-0.5 text-xs text-text-dim">{edu.credential} · {edu.field_of_study}</p>
                          <p className="mt-1 font-mono text-[10px] text-text-dim">{[edu.start_year, edu.end_year].filter(Boolean).join('–')}</p>
                        </div>
                      ))}
                    </div>
                  </article>
                </div>
              </section>
            </section>
          )}

          {/* ══════════════════════════════════════════
              DATA EXPLORER TAB
          ══════════════════════════════════════════ */}
          {activeTab === 'data-explorer' && (
            <section className="flex h-[calc(100dvh-10rem)] min-h-[500px] flex-col md:flex-row lg:h-[calc(100vh-8rem)] overflow-hidden rounded-xl border border-border-subtle bg-panel-bg/60">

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
                      <React.Fragment key={layer}>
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
                      </React.Fragment>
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
                        onClick={() => setExplorerInspectorTab(t)}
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
          )}

          {/* ══════════════════════════════════════════
              EXPORT TAB
          ══════════════════════════════════════════ */}
          {activeTab === 'export' && (
            <section className="mx-auto max-w-2xl space-y-6">
              <div className="rounded-xl border border-border-subtle bg-panel-bg/80 p-8 text-center">
                <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-primary/30 bg-primary/10">
                  <ArrowDownToLine size={22} className="text-primary" />
                </div>
                <h2 className="text-xl font-bold">Export CV</h2>
                <p className="mt-2 text-sm text-text-dim">
                  Download the PDF CV or view the full profile on LinkedIn.
                </p>
                <div className="mt-8 grid gap-3 sm:grid-cols-2">
                  {[
                    { label: 'PDF CV',   sub: 'Best for sharing with hiring teams.', href: CV_PDF_URL,                                    icon: <ArrowDownToLine size={16} /> },
                    { label: 'LinkedIn', sub: 'View full profile.',                   href: 'https://linkedin.com/in/andrew-findlay',      icon: <ExternalLink size={16} /> },
                  ].map((opt) => (
                    <a
                      key={opt.label}
                      href={opt.href}
                      {...(opt.label === 'LinkedIn' ? { target: '_blank', rel: 'noreferrer' } : {})}
                      className="flex flex-col items-center gap-2 rounded-lg border border-border-subtle bg-panel-highlight/30 p-5 text-center transition hover:border-primary hover:bg-panel-highlight/60"
                    >
                      <span className="text-primary">{opt.icon}</span>
                      <span className="font-semibold">{opt.label}</span>
                      <span className="text-xs text-text-dim">{opt.sub}</span>
                    </a>
                  ))}
                </div>
              </div>
            </section>
          )}
        </main>
      </div>
    </>
  );
}
