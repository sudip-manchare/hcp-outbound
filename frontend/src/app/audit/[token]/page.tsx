import type { Metadata } from 'next';
import Image from 'next/image';
import { AuditPageClient } from './AuditPageClient';

interface AuditPageProps {
  params: Promise<{ token: string }>;
}

export async function generateMetadata({ params }: AuditPageProps): Promise<Metadata> {
  await params;
  return {
    title: 'Secure Audit Portal | FalsePay',
    description: 'Review your CMS Open Payments entries and dispute any unauthorized charges.',
    robots: 'noindex,nofollow',
    referrer: 'no-referrer',
  };
}

/**
 * Standalone zero-login audit portal page.
 * When a physician opens their secure 1-click audit link,
 * this route renders the complete interactive Audit & Dispute flow.
 */
export default async function AuditPage({ params }: AuditPageProps) {
  const { token } = await params;

  return (
    <main
      className="flex min-h-[100dvh] flex-col max-w-xl mx-auto border-x border-line bg-surface"
    >
      {/* Mobile top bar */}
      <header className="sticky top-0 z-10 border-b border-line bg-surface/90 px-4 h-14 flex items-center gap-2 backdrop-blur">
        <Image src="/falsepay-fp-white.png" width={28} height={28} alt="" className="h-7 w-7 rounded-lg bg-[#14131f] p-0.5" priority />
        <span className="text-sm font-semibold tracking-[-.02em] text-fg">FalsePay</span>
        <span className="ml-auto text-[11px] text-fg-3 font-mono truncate">Secure review</span>
      </header>

      {/* Interactive mobile audit & dispute flow */}
      <AuditPageClient
        auditToken={token}
      />

      {/* Footer */}
      <footer className="border-t border-line bg-subtle px-4 py-3 text-center">
        <p className="text-xs text-fg-3">
          Secure review workspace · CMS Open Payments records
        </p>
      </footer>
    </main>
  );
}
