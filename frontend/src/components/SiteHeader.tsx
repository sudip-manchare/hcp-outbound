'use client';

import Image from 'next/image';
import Link from 'next/link';
import { PanelRightClose, PanelRightOpen } from 'lucide-react';

type SiteHeaderProps = {
  workspaceOpen?: boolean;
  onToggleWorkspace?: () => void;
};

export function SiteHeader({ workspaceOpen, onToggleWorkspace }: SiteHeaderProps) {
  const toggleLabel = workspaceOpen ? 'Hide review workspace' : 'Show review workspace';

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-canvas/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-8">
          <Link href="/" aria-label="FalsePay home" className="flex items-center gap-2.5">
            <Image src="/falsepay-fp-white.png" width={32} height={32} alt="" className="h-8 w-8 rounded-[9px] bg-[#14131f] p-0.5 ring-1 ring-white/10" priority />
            <span className="text-[15px] font-semibold tracking-[-.02em] text-fg">FalsePay</span>
          </Link>
          <nav aria-label="Primary" className="hidden items-center gap-6 text-sm text-fg-3 md:flex">
            <Link href="/#queue" className="transition hover:text-fg">Review queue</Link>
            <Link href="/#how-it-works" className="transition hover:text-fg">How it works</Link>
          </nav>
        </div>
        <div className="flex items-center gap-2 sm:gap-3">
          <Link href="/about" className="rounded-lg px-2.5 py-1.5 text-sm font-medium text-fg-2 transition hover:bg-subtle hover:text-fg">About us</Link>
          {onToggleWorkspace && (
            <button
              type="button"
              onClick={onToggleWorkspace}
              aria-expanded={workspaceOpen}
              aria-controls="review-workspace"
              aria-label={toggleLabel}
              title={toggleLabel}
              className="inline-flex items-center gap-1.5 rounded-lg border border-line px-2.5 py-1.5 text-xs font-medium text-fg-2 transition hover:border-line-strong hover:text-fg"
            >
              {workspaceOpen ? <PanelRightClose size={14} /> : <PanelRightOpen size={14} />}
              <span className="hidden sm:inline">{workspaceOpen ? 'Hide review' : 'Review workspace'}</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
