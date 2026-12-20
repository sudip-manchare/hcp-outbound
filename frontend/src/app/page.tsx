'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Database, ExternalLink, FileCheck2, Loader2, MousePointerClick, PanelRightClose, PanelRightOpen, Sparkles, X } from 'lucide-react';
import { clsx } from 'clsx';
import type { DisputeNotice, DisputeSelection, Physician, PortalStep } from '@/lib/types';
import { CampaignConsole } from '@/components/CampaignConsole';
import { AuditCard } from '@/components/AuditCard';
import { DisputeNoticeModal } from '@/components/DisputeNoticeModal';
import { EnrollmentConfirmation } from '@/components/EnrollmentConfirmation';
import { SiteHeader } from '@/components/SiteHeader';
import { enrichNpi, generateDispute } from '@/lib/api';

export default function Home() {
  const workspaceRef = useRef<HTMLElement>(null);
  const hideWorkspaceButtonRef = useRef<HTMLButtonElement>(null);
  const showWorkspaceButtonRef = useRef<HTMLButtonElement>(null);
  const [selectedPhysician, setSelectedPhysician] = useState<Physician | null>(null);
  const [auditToken, setAuditToken] = useState<string | null>(null);
  const [step, setStep] = useState<PortalStep>('audit');
  const [disputeNotice, setDisputeNotice] = useState<DisputeNotice | null>(null);
  const [loadingDispute, setLoadingDispute] = useState(false);
  const [workflowError, setWorkflowError] = useState<string | null>(null);
  const [registryError, setRegistryError] = useState<string | null>(null);
  const [registryLoading, setRegistryLoading] = useState(false);
  const [workspaceOpen, setWorkspaceOpen] = useState(true);
  const selectedNpi = selectedPhysician?.npi;

  useEffect(() => {
    if (!selectedNpi) return;
    let cancelled = false;
    void enrichNpi(selectedNpi).then((enrichment) => {
      if (cancelled) return;
      setSelectedPhysician((current) => current?.npi === selectedNpi
        ? { ...current, nppes: enrichment }
        : current);
    }).catch(() => {
      if (!cancelled) setRegistryError('Registry details are unavailable. Showing the retained CMS information.');
    }).finally(() => {
      if (!cancelled) setRegistryLoading(false);
    });
    return () => { cancelled = true; };
  }, [selectedNpi]);

  const scrollToWorkspace = useCallback(() => {
    if (window.matchMedia?.('(min-width: 1280px)').matches) return;
    workspaceRef.current?.scrollIntoView?.({
      behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
      block: 'start',
    });
  }, []);

  useEffect(() => {
    if (!workspaceOpen || !selectedNpi) return;
    scrollToWorkspace();
  }, [selectedNpi, workspaceOpen, scrollToWorkspace]);

  const selectPhysician = useCallback((physician: Physician) => {
    if (workspaceOpen && physician.npi === selectedNpi) scrollToWorkspace();
    setWorkspaceOpen(true);
    if (physician.npi === selectedNpi) return;
    setRegistryLoading(true);
    setRegistryError(null);
    setSelectedPhysician(physician);
    setAuditToken(null);
    setStep('audit');
    setDisputeNotice(null);
    setWorkflowError(null);
  }, [scrollToWorkspace, selectedNpi, workspaceOpen]);

  const handleDispute = useCallback(async (selection: DisputeSelection) => {
    if (!selectedPhysician || !auditToken) return;
    setWorkflowError(null);
    setLoadingDispute(true);
    try {
      const notice = await generateDispute(selectedPhysician.npi, auditToken, selection);
      setDisputeNotice(notice);
      setStep('notice');
    } catch {
      setWorkflowError('The dispute notice could not be prepared from the API response.');
    } finally {
      setLoadingDispute(false);
    }
  }, [auditToken, selectedPhysician]);

  const handleEnroll = useCallback(() => {
    setStep('enrolled');
  }, []);

  const hideWorkspace = () => {
    setWorkspaceOpen(false);
    window.setTimeout(() => showWorkspaceButtonRef.current?.focus(), 0);
  };

  const showWorkspace = () => {
    setWorkspaceOpen(true);
    window.setTimeout(() => hideWorkspaceButtonRef.current?.focus(), 0);
  };

  const resetWorkspace = () => {
    setRegistryLoading(false);
    setRegistryError(null);
    setSelectedPhysician(null);
    setAuditToken(null);
    setDisputeNotice(null);
    setStep('audit');
  };

  const activeToken = auditToken;

  return (
    <main className="min-h-screen bg-canvas text-fg">
      <SiteHeader />

      <Hero />

      <div className={clsx('mx-auto grid max-w-7xl items-start gap-6 px-4 pb-16 sm:px-6', workspaceOpen ? 'xl:grid-cols-[minmax(0,7fr)_minmax(0,6fr)]' : 'xl:grid-cols-[minmax(0,1fr)_3.25rem]')}>
        <section id="queue" aria-label="Campaign review queue" className="min-w-0 scroll-mt-20"><CampaignConsole onSelectPhysician={selectPhysician} selectedNpi={selectedPhysician?.npi ?? null} /></section>
        <section id="review-workspace" ref={workspaceRef} aria-label="Physician audit workspace" className="min-w-0 scroll-mt-20 xl:sticky xl:top-20">
          <div id="review-workspace-panel" className={clsx('card overflow-hidden', !workspaceOpen && 'hidden')}>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-fg-3">Review workspace</p>
                  <p className="mt-0.5 truncate text-sm font-semibold text-fg">{selectedPhysician ? `Dr. ${selectedPhysician.nppes.first_name} ${selectedPhysician.nppes.last_name}` : 'No clinician selected'}</p>
                </div>
                <div className="flex items-center gap-1.5">
                  {selectedPhysician && activeToken && <Link href={`/audit/${activeToken}`} target="_blank" className="inline-flex items-center gap-1.5 rounded-lg border border-line px-2.5 py-1.5 text-xs font-medium text-fg-2 transition hover:border-line-strong hover:text-fg"><ExternalLink size={13} />Open portal</Link>}
                  {selectedPhysician && <button onClick={resetWorkspace} className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-fg-2 transition hover:bg-subtle hover:text-fg"><X size={13} />Clear</button>}
                  <button ref={hideWorkspaceButtonRef} type="button" onClick={hideWorkspace} aria-expanded="true" aria-controls="review-workspace-panel" aria-label="Hide review workspace" className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-fg-2 transition hover:bg-subtle hover:text-fg"><PanelRightClose size={13} />Hide</button>
                </div>
              </div>
              {selectedPhysician && <WorkflowSteps step={step} />}
              {selectedPhysician && registryLoading && <p role="status" className="flex items-center justify-center gap-2 border-b border-line bg-subtle px-5 py-2.5 text-xs text-fg-2"><Loader2 size={13} className="animate-spin" />Loading NPPES registry details…</p>}
              {selectedPhysician && registryError && <p role="alert" className="border-b border-line bg-warning-soft px-5 py-2.5 text-center text-xs text-warning-fg">{registryError}</p>}
              {workflowError && <p role="alert" className="mx-5 mt-4 rounded-lg border border-danger-line bg-danger-soft px-3 py-2 text-xs text-danger-fg">{workflowError}</p>}
              <div className="xl:max-h-[calc(100vh-11rem)] xl:overflow-y-auto"><AnimatePresence mode="wait">{!selectedPhysician ? <EmptyWorkspace key="empty" /> : <motion.div key={`${selectedPhysician.npi}-${step}`} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: .16 }} className="w-full min-w-0">{step === 'audit' && <AuditCard physician={selectedPhysician} auditToken={activeToken ?? ''} onDispute={handleDispute} loadingDispute={loadingDispute} />}{step === 'notice' && disputeNotice && <DisputeNoticeModal notice={disputeNotice} onContinue={handleEnroll} onDraftAnother={() => setStep('audit')} inline />}{step === 'enrolled' && <EnrollmentConfirmation physician={selectedPhysician} />}</motion.div>}</AnimatePresence></div>
          </div>
          <div className={clsx('flex justify-end', workspaceOpen && 'hidden')}>
            <button ref={showWorkspaceButtonRef} type="button" onClick={showWorkspace} aria-expanded="false" aria-controls="review-workspace-panel" aria-label="Show review workspace" className="inline-flex items-center gap-2 rounded-xl border border-line bg-surface px-3 py-2 text-fg-2 shadow-sm transition hover:border-line-strong hover:text-fg xl:h-72 xl:w-full xl:flex-col xl:justify-center xl:px-0">
              <PanelRightOpen size={15} />
              <span className="text-xs font-medium xl:rotate-180 xl:[writing-mode:vertical-rl]">Review workspace</span>
            </button>
          </div>
        </section>
      </div>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-7xl flex-col gap-1 px-4 py-6 text-xs text-fg-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>Data from CMS Open Payments and the NPPES NPI Registry.</p>
          <p>Flags are prompts for review, not findings of wrongdoing.</p>
        </div>
      </footer>
    </main>
  );
}

const HOW_IT_WORKS = [
  { icon: Database, title: 'Sync CMS records', body: 'Import the latest Open Payments data reported by manufacturers.' },
  { icon: Sparkles, title: 'AI flags outliers', body: 'An anomaly model scores every payment. Gemini explains the unusual ones.' },
  { icon: FileCheck2, title: 'Review and dispute', body: 'Open a clinician, check flagged payments, and prepare a dispute notice.' },
] as const;

function Hero() {
  return <section id="how-it-works" className="bg-glow scroll-mt-16">
    <div className="mx-auto max-w-7xl px-4 pb-6 pt-7 sm:px-6 sm:pt-8">
      <div className="grid gap-7 xl:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] xl:items-center">
        <div className="max-w-3xl">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1 text-xs font-medium text-fg-2 shadow-sm"><span className="h-1.5 w-1.5 rounded-full bg-accent" />Open Payments review, powered by AI</span>
          <h1 className="font-display mt-4 text-4xl leading-[1.05] text-fg sm:text-5xl">Helping physicians find the CMS Open Payments records worth a second look.</h1>
          <p className="mt-4 max-w-2xl text-base leading-7 text-fg-2">FalsePay helps physicians review industry payments reported under their name, understand why specific records stand out, and prepare a correction or dispute when something looks wrong.</p>
        </div>
        <ol className="grid gap-3 sm:grid-cols-3 xl:grid-cols-1">
          {HOW_IT_WORKS.map(({ icon: Icon, title, body }, index) => <li key={title} className="card flex gap-3.5 p-4">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-accent-soft text-accent-soft-fg"><Icon size={17} /></span>
            <div><p className="text-sm font-semibold text-fg"><span className="mr-1.5 text-fg-3 tabular">0{index + 1}</span>{title}</p><p className="mt-1 text-[13px] leading-5 text-fg-2">{body}</p></div>
          </li>)}
        </ol>
      </div>
    </div>
  </section>;
}

function WorkflowSteps({ step }: { step: PortalStep }) {
  const items: { label: string; step: PortalStep }[] = [{ label: 'Review', step: 'audit' }, { label: 'Notice', step: 'notice' }, { label: 'Monitoring', step: 'enrolled' }];
  const activeIndex = items.findIndex((item) => item.step === step);
  return <ol aria-label="Review progress" className="flex items-center gap-2 border-b border-line px-5 py-3">{items.map((item, index) => <li className="flex items-center gap-2" key={item.step}><span className={clsx('grid h-5 w-5 place-items-center rounded-full text-[10px] font-semibold', index < activeIndex ? 'bg-success text-white' : index === activeIndex ? 'bg-accent text-on-accent' : 'border border-line-strong text-fg-3')}>{index < activeIndex ? <Check size={11} strokeWidth={3} /> : index + 1}</span><span className={clsx('text-xs font-medium', index === activeIndex ? 'text-fg' : 'text-fg-3')}>{item.label}</span>{index < items.length - 1 && <span className="mx-1 h-px w-6 bg-line-strong" />}</li>)}</ol>;
}

function EmptyWorkspace() {
  return <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex w-full items-center justify-center px-6 py-16">
    <div className="flex max-w-xs flex-col items-center text-center">
      <div className="mb-4 grid h-11 w-11 place-items-center rounded-xl bg-accent-soft text-accent-soft-fg"><MousePointerClick size={20} /></div>
      <h2 className="text-base font-semibold text-fg">Select a clinician to start</h2>
      <p className="mt-1.5 text-sm leading-6 text-fg-2">Pick anyone from the queue to see their reported payments and the entries flagged for review.</p>
    </div>
  </motion.div>;
}
