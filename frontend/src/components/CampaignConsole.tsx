'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, DollarSign, Flag, RefreshCw, Search, Users } from 'lucide-react';
import { clsx } from 'clsx';
import type { Physician } from '@/lib/types';
import { getDoctors, pullLatestCmsData } from '@/lib/api';
import { DoctorTable, type QueueSort, type QueueSortKey } from './DoctorTable';
import { Spinner } from './Spinner';

interface CampaignConsoleProps {
  onSelectPhysician?: (physician: Physician) => void;
  selectedNpi?: string | null;
}

const filters = [
  { id: 'all', label: 'All' },
  { id: 'needs-review', label: 'Needs review' },
] as const;
type FilterId = typeof filters[number]['id'];
const PAGE_SIZE = 10;

export function CampaignConsole({ onSelectPhysician, selectedNpi: controlledNpi }: CampaignConsoleProps) {
  const [physicians, setPhysicians] = useState<Physician[]>([]);
  const [internalNpi, setInternalNpi] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<FilterId>('all');
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<QueueSort>({ key: 'total_amount', direction: 'desc' });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [ingesting, setIngesting] = useState(false);
  const [ingestionMessage, setIngestionMessage] = useState<string | null>(null);
  const [ingestionError, setIngestionError] = useState<string | null>(null);

  const activeNpi = controlledNpi !== undefined ? controlledNpi : internalNpi;

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await getDoctors();
      setPhysicians(data.physicians);
    } catch {
      setLoadError('Could not load the review queue. Check the API connection and try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => { void loadRecords(); }, 0);
    return () => window.clearTimeout(timer);
  }, [loadRecords]);

  const filteredPhysicians = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return physicians.filter((physician) => {
      const matchesQuery = !normalized || [physician.npi, physician.nppes.legal_name, physician.nppes.primary_specialty].some((value) => value.toLowerCase().includes(normalized));
      const outlierScore = physician.risk_score ?? 0;
      const matchesFilter = filter === 'all' || outlierScore > 0;
      return matchesQuery && matchesFilter;
    });
  }, [filter, physicians, query]);
  const sortedPhysicians = useMemo(() => {
    const { key, direction } = sort;
    return [...filteredPhysicians].sort((a, b) => {
      const comparison = key === 'name'
        ? a.nppes.last_name.localeCompare(b.nppes.last_name)
        : (a[key] ?? 0) - (b[key] ?? 0);
      return direction === 'asc' ? comparison : -comparison;
    });
  }, [filteredPhysicians, sort]);
  const totalPages = Math.max(1, Math.ceil(filteredPhysicians.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageStart = (currentPage - 1) * PAGE_SIZE;
  const visiblePhysicians = sortedPhysicians.slice(pageStart, pageStart + PAGE_SIZE);
  const firstVisible = filteredPhysicians.length ? pageStart + 1 : 0;
  const lastVisible = Math.min(pageStart + PAGE_SIZE, filteredPhysicians.length);
  const selectFilter = (nextFilter: FilterId) => {
    setFilter(nextFilter);
    setPage(1);
  };
  const updateQuery = (nextQuery: string) => {
    setQuery(nextQuery);
    setPage(1);
  };
  const handleSort = (key: QueueSortKey) => {
    setSort((current) => ({
      key,
      direction: key === current.key && current.direction === 'desc' ? 'asc' : 'desc',
    }));
    setPage(1);
  };

  const handleSelect = useCallback((physician: Physician) => { setInternalNpi(physician.npi); onSelectPhysician?.(physician); }, [onSelectPhysician]);
  const handlePullLatest = async () => {
    setIngesting(true);
    setIngestionError(null);
    setIngestionMessage(null);
    try {
      const result = await pullLatestCmsData();
      await loadRecords();
      const invalidated = result.risk_assessments_invalidated;
      setIngestionMessage(`${result.records_inserted} new CMS records loaded. Isolation Forest reviewed ${result.risk_assessments_created} retained payments and flagged ${result.risk_assessments_flagged} for review.${invalidated ? ` ${invalidated} prior assessment${invalidated === 1 ? '' : 's'} retained as history.` : ''}`);
    } catch {
      setIngestionError('Could not pull the latest CMS data. Your current review queue has not changed.');
    } finally {
      setIngesting(false);
    }
  };

  const flaggedCount = physicians.filter((physician) => (physician.risk_score ?? 0) > 0).length;
  const reportedTotal = physicians.reduce((sum, physician) => sum + physician.total_amount, 0);
  const counts: Record<FilterId, number> = { all: physicians.length, 'needs-review': flaggedCount };

  return <div className="space-y-4">
    <div className="grid grid-cols-3 gap-3">
      <Kpi icon={<Users size={15} />} label="Clinicians" value={loading ? '—' : physicians.length.toLocaleString()} />
      <Kpi icon={<Flag size={15} />} label="Need review" value={loading ? '—' : flaggedCount.toLocaleString()} tone="warning" />
      <Kpi icon={<DollarSign size={15} />} label="Total reported" value={loading ? '—' : formatCompactCurrency(reportedTotal)} />
    </div>

    <div className="card">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
        <div>
          <h2 className="text-base font-semibold text-fg">Review queue</h2>
          <p className="mt-0.5 text-xs text-fg-3">Clinicians with CMS-reported payments, sorted by amount.</p>
        </div>
        <button onClick={() => void handlePullLatest()} disabled={ingesting} className="inline-flex h-9 items-center gap-2 rounded-lg bg-accent px-3.5 text-sm font-medium text-on-accent shadow-sm transition hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-60">
          <RefreshCw size={14} className={ingesting ? 'animate-spin' : ''} />
          {ingesting ? 'Syncing…' : 'Sync CMS data'}
        </button>
      </div>

      <div className="space-y-4 p-5">
        {ingestionMessage && <p role="status" className="rounded-lg border border-line bg-success-soft px-3 py-2 text-xs leading-5 text-success-fg">{ingestionMessage}</p>}
        {ingestionError && <p role="alert" className="rounded-lg border border-danger-line bg-danger-soft px-3 py-2 text-xs text-danger-fg">{ingestionError}</p>}
        {loadError && <div role="alert" className="flex items-center justify-between gap-3 rounded-lg border border-danger-line bg-danger-soft px-3 py-2 text-xs text-danger-fg"><span>{loadError}</span><button onClick={() => void loadRecords()} className="shrink-0 rounded-md border border-danger-line px-2 py-1 font-semibold hover:bg-surface">Retry</button></div>}

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div role="group" aria-label="Review filter" className="inline-flex rounded-lg border border-line bg-subtle p-0.5">
            {filters.map((option) => <button key={option.id} type="button" aria-pressed={filter === option.id} onClick={() => selectFilter(option.id)} className={clsx('inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition', filter === option.id ? 'bg-surface text-fg shadow-sm' : 'text-fg-3 hover:text-fg')}>{option.label}<span className={clsx('rounded-full px-1.5 text-[10px] tabular', filter === option.id ? 'bg-accent-soft text-accent-soft-fg' : 'bg-line text-fg-3')}>{loading ? '…' : counts[option.id]}</span></button>)}
          </div>
          <label htmlFor="physician-search" className="relative block sm:w-64">
            <span className="sr-only">Search by name, NPI, or specialty</span>
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-fg-3" />
            <input id="physician-search" value={query} onChange={(event) => updateQuery(event.target.value)} placeholder="Search name, NPI, specialty" aria-label="Search by name, NPI, or specialty" className="h-9 w-full rounded-lg border border-line bg-surface pl-9 pr-3 text-sm text-fg placeholder:text-fg-3 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20" />
          </label>
        </div>

        {loading ? <div className="grid min-h-72 place-items-center rounded-xl border border-dashed border-line"><div className="text-center"><Spinner size={22} className="mx-auto" /><p className="mt-3 text-xs text-fg-3">Loading records…</p></div></div> : <>
          <DoctorTable physicians={visiblePhysicians} selectedNpi={activeNpi} onSelect={handleSelect} sort={sort} onSort={handleSort} />
          {filteredPhysicians.length > 0 && <nav aria-label="Review queue pagination" className="flex items-center justify-between gap-3 text-xs">
            <p className="text-fg-3">Showing <span className="font-medium text-fg-2">{firstVisible}–{lastVisible}</span> of {filteredPhysicians.length}</p>
            <div className="flex items-center gap-1.5">
              <button onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={currentPage === 1} aria-label="Previous" className="grid h-8 w-8 place-items-center rounded-lg border border-line text-fg-2 transition hover:bg-subtle disabled:cursor-not-allowed disabled:opacity-40"><ChevronLeft size={15} /></button>
              <span className="px-1.5 text-fg-3 tabular">{currentPage} / {totalPages}</span>
              <button onClick={() => setPage((current) => Math.min(totalPages, current + 1))} disabled={currentPage === totalPages} aria-label="Next" className="grid h-8 w-8 place-items-center rounded-lg border border-line text-fg-2 transition hover:bg-subtle disabled:cursor-not-allowed disabled:opacity-40"><ChevronRight size={15} /></button>
            </div>
          </nav>}
        </>}
      </div>
    </div>
  </div>;
}

function Kpi({ icon, label, value, tone }: { icon: React.ReactNode; label: string; value: string; tone?: 'warning' }) {
  return <div className="card px-4 py-3.5">
    <div className="flex items-center gap-1.5 text-xs font-medium text-fg-3"><span className={tone === 'warning' ? 'text-warning' : 'text-accent'}>{icon}</span>{label}</div>
    <p className="mt-1.5 text-2xl font-semibold tracking-[-.02em] text-fg tabular">{value}</p>
  </div>;
}

function formatCompactCurrency(value: number) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', notation: 'compact', maximumFractionDigits: 1 }).format(value);
}
