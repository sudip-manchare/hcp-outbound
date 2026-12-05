import { AlertTriangle, CheckCircle2, ClipboardList } from 'lucide-react';
import { clsx } from 'clsx';
import type { RiskTriageAssessment } from '@/lib/types';

interface RiskExplanationCardProps {
  assessment: RiskTriageAssessment;
}

const levelLabel = {
  low: 'No priority signals',
  review: 'Review recommended',
  high_priority_review: 'High-priority review',
} as const;

/** Renders only the evidence-grounded explanation supplied by risk triage. */
export function RiskExplanationCard({ assessment }: RiskExplanationCardProps) {
  const needsReview = assessment.review_recommended;
  const ai = assessment.ai_explanation;
  const analysis = ai?.status === 'generated' ? ai.analysis : undefined;
  return (
    <section aria-label="Why this record needs review" className={clsx(
      'rounded-xl border p-4',
      needsReview ? 'border-transparent bg-warning-soft' : 'border-transparent bg-success-soft',
    )}>
      <div className="flex items-start gap-2.5">
        {needsReview
          ? <AlertTriangle size={17} className="mt-0.5 shrink-0 text-warning-fg" />
          : <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-success-fg" />}
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-semibold text-fg">Why this payment was flagged</h3>
            <span className={clsx('rounded-full px-2 py-0.5 text-[10px] font-semibold', needsReview ? 'bg-surface text-warning-fg' : 'bg-surface text-success-fg')}>
              {levelLabel[assessment.risk_level]} · {assessment.risk_score}/100
            </span>
          </div>
          {assessment.payment && <p className="mt-1 text-xs text-fg-3">CMS record {assessment.payment.raw_cms_record_id}</p>}
          <p className="mt-3 text-xs font-semibold text-fg">Anomaly model (Isolation Forest)</p>
          <p className="mt-1.5 text-xs leading-5 text-fg-2">{assessment.plain_language_explanation}</p>
        </div>
      </div>
      {assessment.signals.length > 0 && (
        <div className="mt-3 space-y-2 border-t border-line pt-3">
          {assessment.signals.map((signal) => (
            <div key={signal.code} className="flex gap-2 text-xs leading-5 text-fg-2">
              <ClipboardList size={14} className="mt-0.5 shrink-0 text-fg-3" />
              <p><span className="font-semibold text-fg">{signal.title}:</span> {signal.plain_explanation}</p>
            </div>
          ))}
        </div>
      )}
      {analysis && <div className="mt-4 space-y-3 border-t border-line pt-3">
        <h4 className="text-sm font-semibold text-fg">Gemini qualitative analysis</h4>
        <p className="text-xs leading-5 text-fg-2">{analysis.summary}</p>
        <p className="text-xs leading-5 text-fg-2"><strong>Model interpretation:</strong> {analysis.isolation_forest_interpretation}</p>
        {([
          ['Payment context', analysis.qualitative_context],
          ['Possible benign explanations', analysis.possible_benign_explanations],
          ['Suggested checks', analysis.suggested_checks],
          ['Limitations', analysis.limitations],
        ] as const).map(([title, items]) => <div key={title}>
          <h5 className="text-xs font-semibold text-fg">{title}</h5>
          <ul className="mt-1 list-disc space-y-1 pl-4 text-xs leading-5 text-fg-2">{items.map((item, index) => <li key={index}>{item}</li>)}</ul>
        </div>)}
        <p className="text-[11px] text-fg-3">AI-generated interpretation · {ai?.model} · Based on the supplied record, without web research.</p>
      </div>}
      {ai && ai.status !== 'generated' && <p role="status" className="mt-3 text-xs leading-5 text-fg-2">{ai.message}</p>}
      <p className="mt-3 text-[11px] leading-4 text-fg-3">Based on CMS-reported data and comparison records. This is not a determination of fraud or wrongdoing.</p>
    </section>
  );
}
