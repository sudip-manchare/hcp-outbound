'use client';

import { ArrowUpDown, BadgeCheck, ChevronDown, ChevronUp } from 'lucide-react';
import { clsx } from 'clsx';
import type { Physician } from '@/lib/types';

export type QueueSortKey = 'name' | 'total_amount' | 'outlier_count';
export type QueueSort = { key: QueueSortKey; direction: 'asc' | 'desc' };

interface DoctorTableProps {
  physicians: Physician[];
  selectedNpi: string | null;
  onSelect: (physician: Physician) => void;
  sort: QueueSort;
  onSort: (key: QueueSortKey) => void;
}

export function DoctorTable({ physicians, selectedNpi, onSelect, sort, onSort }: DoctorTableProps) {
  if (!physicians.length) return <div className="grid min-h-56 place-items-center rounded-xl border border-dashed border-line px-6 text-center"><div><p className="text-sm font-medium text-fg">No clinicians match this view.</p><p className="mt-1 text-xs text-fg-3">Try another filter or search term.</p></div></div>;

  return <div className="overflow-x-auto rounded-xl border border-line"><table className="w-full min-w-[560px] border-collapse text-left"><thead><tr className="border-b border-line bg-subtle"><SortHeader label="Clinician" col="name" onSort={onSort} active={sort.key === 'name'} direction={sort.direction} /><th scope="col" className="px-4 py-2.5 text-xs font-medium text-fg-3">Specialty</th><SortHeader label="Reported" col="total_amount" onSort={onSort} active={sort.key === 'total_amount'} direction={sort.direction} align="right" /><SortHeader label="Status" col="outlier_count" onSort={onSort} active={sort.key === 'outlier_count'} direction={sort.direction} /></tr></thead><tbody>{physicians.map((physician) => {
    const selected = physician.npi === selectedNpi;
    const outlierCount = physician.outlier_count ?? 0;
    const initials = `${physician.nppes.first_name.charAt(0)}${physician.nppes.last_name.charAt(0)}`;
    return <tr key={physician.npi} onClick={() => onSelect(physician)} className={clsx('group cursor-pointer border-b border-line align-middle transition last:border-b-0', selected ? 'bg-selected shadow-[inset_3px_0_0_var(--accent)]' : 'hover:bg-hover')} aria-selected={selected}>
      <td className="px-4 py-3"><div className="flex items-center gap-3"><span className={clsx('grid h-8 w-8 shrink-0 place-items-center rounded-full text-[11px] font-semibold uppercase', selected ? 'bg-accent text-on-accent' : 'bg-accent-soft text-accent-soft-fg')}>{initials}</span><div className="min-w-0"><p className="truncate text-sm font-medium text-fg">{physician.nppes.first_name} {physician.nppes.last_name}{physician.nppes.credential ? `, ${physician.nppes.credential}` : ''}</p><p className="mt-0.5 flex items-center gap-1 font-mono text-[11px] text-fg-3">{physician.nppes.verified && <BadgeCheck size={11} className="text-success" aria-label="NPPES verified" />}NPI {physician.npi}</p></div></div></td>
      <td className="px-4 py-3 text-[13px] text-fg-2">{physician.nppes.primary_specialty || '—'}</td>
      <td className="px-4 py-3 text-right text-sm font-medium text-fg tabular">${physician.total_amount.toLocaleString()}</td>
      <td className="px-4 py-3">{outlierCount ? <span className="inline-flex items-center gap-1.5 rounded-full bg-warning-soft px-2 py-0.5 text-xs font-medium text-warning-fg"><span className="h-1.5 w-1.5 rounded-full bg-warning" />{outlierCount} flagged</span> : <span className="inline-flex items-center gap-1.5 rounded-full bg-subtle px-2 py-0.5 text-xs font-medium text-fg-3"><span className="h-1.5 w-1.5 rounded-full bg-success" />Clear</span>}</td>
    </tr>;
  })}</tbody></table></div>;
}

function SortHeader({ label, col, onSort, active, direction, align }: { label: string; col: QueueSortKey; onSort: (key: QueueSortKey) => void; active: boolean; direction: QueueSort['direction']; align?: 'right' }) {
  return <th scope="col" className={clsx('px-4 py-2.5', align === 'right' && 'text-right')}><button onClick={() => onSort(col)} className={clsx('inline-flex items-center gap-1 text-xs font-medium transition hover:text-fg', active ? 'text-fg' : 'text-fg-3')}>{label}{active ? direction === 'desc' ? <ChevronDown size={13} /> : <ChevronUp size={13} /> : <ArrowUpDown size={12} className="opacity-50" />}</button></th>;
}
