'use client';

import { useState } from 'react';
import { FileText, CheckCircle, ChevronRight, Calendar, User, Building } from 'lucide-react';
import type { CmsPayment, DisputeNotice, DisputeSelection } from '@/lib/types';

interface DisputeRespondentPickerProps {
  payments: CmsPayment[];
  onDispute: (selection: DisputeSelection) => void;
  loading?: boolean;
}

export function DisputeRespondentPicker({ payments, onDispute, loading }: DisputeRespondentPickerProps) {
  const [manufacturerId, setManufacturerId] = useState('');
  const respondents = new Map<string, { name: string; payments: CmsPayment[] }>();
  const unreviewed = payments.filter((payment) => !payment.reviewed);
  for (const payment of unreviewed) {
    const id = payment.manufacturer_id;
    if (!id?.trim() || !payment.id?.trim()) continue;
    const respondent = respondents.get(id) ?? { name: payment.manufacturer, payments: [] };
    respondent.payments.push(payment);
    respondents.set(id, respondent);
  }

  if (!unreviewed.length) return null;
  if (!respondents.size) {
    return <p className="text-xs text-fg-3">No unreviewed payments have both a manufacturer ID and a CMS record ID for drafting.</p>;
  }

  const selected = respondents.get(manufacturerId);
  const draftPayments = selected?.payments.slice(0, 50) ?? [];
  return (
    <section aria-label="Prepare a dispute draft" className="space-y-2 rounded-xl border border-line p-3">
      <label className="block text-sm font-semibold text-fg">
        Respondent manufacturer
        <select
          className="mt-1 block w-full rounded-md border border-line bg-surface p-2 text-sm font-normal"
          value={manufacturerId}
          onChange={(event) => setManufacturerId(event.target.value)}
          disabled={loading}
        >
          <option value="">Choose one respondent</option>
          {[...respondents].map(([id, respondent]) => <option key={id} value={id}>{respondent.name} ({id})</option>)}
        </select>
      </label>
      {selected && (
        <p className="text-xs text-fg-3">
          {selected.payments.length > draftPayments.length
            ? 'Only the first 50 eligible payments for this respondent will be included.'
            : `${draftPayments.length} eligible payment(s) will be included for this respondent.`}
        </p>
      )}
      <button
        type="button"
        disabled={loading || !draftPayments.length}
        onClick={() => onDispute({
          manufacturer_id: manufacturerId,
          payment_records: draftPayments.map(({ id, payment_date }) => ({ raw_cms_record_id: id, payment_date })),
        })}
        className="rounded-md bg-accent px-3 py-2 text-sm font-semibold text-on-accent disabled:opacity-50"
      >
        {loading ? 'Preparing draft…' : 'Prepare dispute draft'}
      </button>
    </section>
  );
}

interface DisputeNoticeModalProps {
  notice: DisputeNotice;
  onContinue: () => void;
  onDraftAnother: () => void;
  inline?: boolean;
}

export function DisputeNoticeModal({ notice, onContinue, onDraftAnother, inline = false }: DisputeNoticeModalProps) {
  const formattedDate = new Date(notice.generated_at).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const content = (
    <div className="flex flex-col h-full overflow-auto">
      {/* Success header */}
      <div className="bg-hero text-on-hero px-4 pt-4 pb-5 flex-shrink-0">
        <div className="flex items-center gap-2 mb-2">
          <CheckCircle size={16} className="opacity-85" />
          <span className="text-xs opacity-85 font-medium">Notice prepared for review</span>
        </div>
        <h3 className="font-semibold text-sm leading-tight">
          42 CFR § 403.908 Formal Dispute Notice
        </h3>
        <p className="opacity-85 text-xs mt-1">
          Notice ID: <span className="font-mono">{notice.notice_id}</span>
        </p>
      </div>

      {/* Notice body - styled like a formal legal document */}
      <div className="flex-1 overflow-auto bg-subtle px-4 py-4 space-y-4">
        {/* Document header */}
        <div className="text-center border-b border-line pb-3">
          <div className="flex items-center justify-center gap-1.5 mb-1">
            <FileText size={14} className="text-fg-2" />
            <span className="text-xs font-bold text-fg uppercase tracking-wider">
              CMS Open Payments Dispute Notice
            </span>
          </div>
          <p className="text-xs text-fg-3 font-mono">Pursuant to {notice.legal_citation}</p>
          <p className="text-xs text-fg-3">Date: {formattedDate}</p>
        </div>

        {/* Physician info */}
        <Section icon={<User size={12} />} title="Disputing Physician">
          <Field label="Name" value={notice.physician_name} />
          <Field label="NPI" value={notice.physician_npi} mono />
          <Field label="Specialty" value={`${notice.physician_specialty}, ${notice.physician_credential}`} />
          <Field label="Address" value={notice.physician_address} />
        </Section>

        {/* Manufacturer info */}
        <Section icon={<Building size={12} />} title="Respondent Manufacturer">
          <Field label="Name" value={notice.manufacturer_name} />
          <Field label="Manufacturer ID" value={notice.manufacturer_id} mono />
          <Field label="Compliance Contact" value={notice.manufacturer_contact} />
        </Section>

        {/* Disputed payments */}
        <Section icon={<Calendar size={12} />} title={`Disputed Payments (${notice.disputed_payments.length})`}>
          <ul>
            {notice.disputed_payments.map((p) => (
              <li key={`${p.id}-${p.payment_date}`} className="flex justify-between gap-2 text-xs py-1 border-b border-line last:border-0">
                <div className="min-w-0">
                  <p className="text-fg font-medium">{p.nature_of_payment}</p>
                  <p className="text-fg-3">{p.payment_date}</p>
                  <p className="text-fg-3 break-all">CMS record ID: <span className="font-mono">{p.id}</span></p>
                </div>
                <span className="text-fg font-bold font-mono">${p.amount.toLocaleString()}</span>
              </li>
            ))}
          </ul>
          <div className="flex justify-between pt-2 text-xs font-bold">
            <span className="text-fg-2">Total Disputed</span>
            <span className="text-fg font-mono">${notice.total_disputed_amount.toLocaleString()}</span>
          </div>
        </Section>

        {/* Legal notice text */}
        <div className="bg-surface border border-line rounded-lg p-3">
          <p className="text-xs text-fg-2 leading-relaxed">
            This notice is submitted pursuant to {notice.legal_citation} requesting correction of the above-listed payment records. The reporting entity has 45 days to correct or contest this dispute through the CMS Open Payments system.
          </p>
        </div>
      </div>

      {/* CTA */}
      <div className="bg-surface px-4 py-4 flex-shrink-0 border-t border-line">
        <button
          onClick={onContinue}
          className="w-full py-3 rounded-xl bg-accent hover:bg-accent-hover text-on-accent font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
        >
          Start ongoing monitoring
          <ChevronRight size={16} />
        </button>
        <p className="text-center text-xs text-fg-3 mt-2">
          Keep a secure record and receive future review signals
        </p>
        <button
          type="button"
          onClick={onDraftAnother}
          className="mt-2 w-full rounded-lg border border-line px-3 py-2 text-sm font-semibold text-fg hover:bg-subtle"
        >
          Draft for another manufacturer
        </button>
      </div>
    </div>
  );

  if (inline) return <div className="h-full">{content}</div>;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="card rounded-2xl w-[440px] max-h-[90vh] overflow-hidden">
        {content}
      </div>
    </div>
  );
}

function Section({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="flex items-center gap-1.5 mb-2">
        <span className="text-fg-3">{icon}</span>
        <p className="text-xs font-bold text-fg-2 uppercase tracking-wider">{title}</p>
      </div>
      <div className="pl-2 space-y-1">{children}</div>
    </div>
  );
}

function Field({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex gap-2 text-xs">
      <span className="text-fg-3 w-20 flex-shrink-0">{label}:</span>
      <span className={`text-fg ${mono ? 'font-mono' : ''}`}>{value}</span>
    </div>
  );
}
