'use client';

import { useMemo, useState } from 'react';
import { Building2, CheckCircle2, ChevronDown, Clock3, DollarSign, Info, ShieldCheck, Sparkles, Utensils } from 'lucide-react';
import { clsx } from 'clsx';
import type { DisputeSelection, Physician, RiskTriageAssessment } from '@/lib/types';
import { createRiskTriage } from '@/lib/api';
import { DisputeRespondentPicker } from './DisputeNoticeModal';
import { RiskExplanationCard } from './RiskExplanationCard';

interface AuditCardProps { physician: Physician; auditToken: string; onDispute: (selection: DisputeSelection) => void; loadingDispute?: boolean; mobile?: boolean; riskAssessment?: RiskTriageAssessment; }

export function AuditCard({ physician, auditToken, onDispute, loadingDispute, mobile = false, riskAssessment }: AuditCardProps) {
  const [generatedAssessment, setGeneratedAssessment] = useState<RiskTriageAssessment | null>(null);
  const [triageError, setTriageError] = useState<string | null>(null);
  const [triagingPaymentId, setTriagingPaymentId] = useState<string | null>(null);

  const unreviewed = physician.payments.filter((payment) => !payment.reviewed);
  const modelOutliers = physician.payments.filter((payment) => (payment.risk_score ?? 0) > 0);
  // Mock/demo records predate model scores; live stored data always uses the
  // model-outlier set so a selected queue row opens only relevant payments.
  const reviewPayments = modelOutliers.length ? modelOutliers : unreviewed;
  const topManufacturers = useMemo(() => Object.values(physician.payments.reduce<Record<string, { name: string; total_amount: number }>>((groups, payment) => {
    const group = groups[payment.manufacturer] ?? { name: payment.manufacturer, total_amount: 0 };
    group.total_amount += payment.amount;
    groups[payment.manufacturer] = group;
    return groups;
  }, {})).sort((left, right) => right.total_amount - left.total_amount).slice(0, 2), [physician.payments]);
  const activeAssessment = riskAssessment ?? generatedAssessment;
  const explainPayment = async (payment: Physician['payments'][number]) => {
    setTriagingPaymentId(payment.id);
    setGeneratedAssessment(null);
    setTriageError(null);
    try {
      // In the live contract, payment.id is the immutable CMS record ID.
      setGeneratedAssessment(await createRiskTriage(payment.id, payment.payment_date));
    } catch {
      setTriageError('We could not prepare an evidence-backed explanation for this record. Please try again.');
    } finally {
      setTriagingPaymentId(null);
    }
  };

  const initials = `${physician.nppes.first_name.charAt(0)}${physician.nppes.last_name.charAt(0)}`;
  const registryLabel = physician.nppes.enriched_at ? (physician.nppes.verified ? 'NPPES verified' : 'NPPES record found') : 'CMS reported';

  return <div className={clsx('bg-surface', mobile ? 'min-h-[calc(100dvh-96px)]' : '')}>
    <div className="bg-hero px-5 py-5 text-on-hero">
      <div className="flex items-center gap-3.5">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white/15 text-sm font-semibold uppercase ring-1 ring-white/25">{initials}</span>
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-lg font-semibold tracking-[-.02em]">Dr. {physician.nppes.first_name} {physician.nppes.last_name}{physician.nppes.credential ? `, ${physician.nppes.credential}` : ''}</h2>
          <p className="mt-0.5 truncate text-[13px] opacity-80">{physician.nppes.primary_specialty} · NPI {physician.npi}</p>
        </div>
        <span className="hidden shrink-0 items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-medium ring-1 ring-white/20 sm:inline-flex"><ShieldCheck size={12} />{registryLabel}</span>
      </div>
    </div>
    <div className="space-y-5 p-5">
      <div className="grid grid-cols-3 gap-2.5"><Stat icon={<DollarSign size={14} />} label="Reported total" value={`$${physician.total_amount.toLocaleString()}`} /><Stat icon={<Utensils size={14} />} label="Meals" value={String(physician.meal_count)} /><Stat icon={<Clock3 size={14} />} label="To review" value={String(physician.unreviewed_count)} emphasize={physician.unreviewed_count > 0} /></div>
      <p className="flex items-start gap-2.5 rounded-xl bg-subtle px-3.5 py-3 text-[13px] leading-5 text-fg-2"><Info size={15} className="mt-0.5 shrink-0 text-accent" /><span>Compare each entry with your own records. A flagged payment is not a finding — it is a prompt to double-check.</span></p>
      {activeAssessment && <RiskExplanationCard assessment={activeAssessment} />}
      {triageError && <p role="alert" className="rounded-xl border border-danger-line bg-danger-soft px-3 py-2 text-xs text-danger-fg">{triageError}</p>}
      {reviewPayments.length > 0 ? <section aria-label="Flagged payments">
        <div className="mb-2.5 flex items-end justify-between"><h3 className="text-sm font-semibold text-fg">Flagged payments <span className="ml-1 rounded-full bg-warning-soft px-1.5 py-0.5 text-[11px] font-medium text-warning-fg tabular">{reviewPayments.length}</span></h3><span className="text-xs text-fg-3">{physician.nppes.address.city}, {physician.nppes.address.state}</span></div>
        <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line">{reviewPayments.map((payment) => <li key={payment.id} className="flex items-center justify-between gap-3 px-3.5 py-3">
          <div className="min-w-0"><p className="truncate text-sm font-medium text-fg">{payment.manufacturer}</p><p className="mt-0.5 text-xs text-fg-3">{payment.nature_of_payment} · {payment.payment_date}</p></div>
          <div className="flex shrink-0 items-center gap-3"><p className="text-sm font-semibold text-fg tabular">${payment.amount.toLocaleString()}</p><button onClick={() => void explainPayment(payment)} disabled={triagingPaymentId !== null} className="inline-flex items-center gap-1 rounded-md bg-accent-soft px-2 py-1 text-[11px] font-medium text-accent-soft-fg transition hover:brightness-95 disabled:opacity-50"><Sparkles size={11} />{triagingPaymentId === payment.id ? 'Explaining…' : 'Explain'}</button></div>
        </li>)}</ul>
      </section> : <div className="rounded-xl border border-line p-5 text-center"><CheckCircle2 size={20} className="mx-auto text-success" /><p className="mt-2 text-sm font-medium text-fg">No flagged payments await review.</p></div>}
      {auditToken && <DisputeRespondentPicker payments={physician.payments} onDispute={onDispute} loading={loadingDispute} />}
      {topManufacturers.length > 0 && <section aria-label="Reporting organizations"><h3 className="mb-2.5 flex items-center gap-1.5 text-sm font-semibold text-fg"><Building2 size={14} className="text-fg-3" />Top reporting companies</h3><div className="grid grid-cols-2 gap-2.5">{topManufacturers.map((manufacturer) => <div key={manufacturer.name} className="rounded-xl border border-line px-3.5 py-2.5"><p className="truncate text-xs text-fg-2">{manufacturer.name}</p><p className="mt-0.5 text-sm font-semibold text-fg tabular">${manufacturer.total_amount.toLocaleString()}</p></div>)}</div></section>}
      {physician.nppes.enriched_at && <RegistryDetails physician={physician} />}
    </div>
  </div>;
}

function Stat({ icon, label, value, emphasize = false }: { icon: React.ReactNode; label: string; value: string; emphasize?: boolean }) { return <div className={clsx('rounded-xl border px-3.5 py-3', emphasize ? 'border-transparent bg-warning-soft' : 'border-line')}><div className={clsx('flex items-center gap-1.5 text-[11px] font-medium', emphasize ? 'text-warning-fg' : 'text-fg-3')}>{icon}{label}</div><p className={clsx('mt-1 truncate text-lg font-semibold tabular', emphasize ? 'text-warning-fg' : 'text-fg')}>{value}</p></div>; }

function RegistryDetails({ physician }: { physician: Physician }) {
  const provider = physician.nppes;
  const details = [
    ['Credentials', provider.credential],
    ['Practice address', [provider.address.address_1, provider.address.city, provider.address.state, provider.address.postal_code].filter(Boolean).join(', ')],
    ['Practice phone', provider.telephone_number],
    ['Primary specialty', provider.primary_specialty],
    ['Registered specialties', provider.specialties?.join('; ')],
    ['Reported license', [provider.license_number, provider.license_state].filter(Boolean).join(' · ')],
    ['NPI status', provider.registry_status === 'A' ? 'Active' : provider.registry_status],
    ['Registered since', provider.enumeration_date],
    ['Registry last updated', provider.last_updated],
  ];
  return <details aria-label="NPPES registry details" className="group rounded-xl border border-line">
    <summary className="flex cursor-pointer list-none items-center justify-between px-3.5 py-3 text-sm font-semibold text-fg [&::-webkit-details-marker]:hidden">NPPES registry details<ChevronDown size={15} className="text-fg-3 transition group-open:rotate-180" /></summary>
    <dl className="grid gap-4 border-t border-line px-3.5 py-3.5 sm:grid-cols-2">
      {details.map(([label, value]) => <div key={label} className="min-w-0"><dt className="text-xs text-fg-3">{label}</dt><dd className="mt-0.5 break-words text-[13px] text-fg">{value || 'Not reported'}</dd></div>)}
    </dl>
  </details>;
}
