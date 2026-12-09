import type { Metadata } from 'next';
import Image from 'next/image';
import { Award, ExternalLink, FileCheck2, ShieldCheck, Sparkles, UserRoundCheck } from 'lucide-react';
import { SiteHeader } from '@/components/SiteHeader';

export const metadata: Metadata = {
  title: 'About us — FalsePay',
  description: 'The story behind FalsePay, a physician-first CMS Open Payments review platform.',
};

const WORKFLOWS = [
  'Live NPI enrichment from the CMS NPPES Registry',
  'Physician-level Open Payments review and history',
  'Evidence-based risk triage for unusual payment patterns',
  'Secure, time-limited audit links with scoped access',
  'Reviewable dispute drafts and explicit monitoring opt-in',
] as const;

export default function AboutPage() {
  return (
    <main className="min-h-screen bg-canvas text-fg">
      <SiteHeader />

      <section className="bg-glow">
        <div className="mx-auto max-w-7xl px-4 pb-10 pt-10 text-center sm:px-6 sm:pt-12">
          <div className="mx-auto max-w-3xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1 text-xs font-medium text-fg-2 shadow-sm"><Award size={13} className="text-accent-soft-fg" />VTHacks 14 · Impiricus HCP Engagement Challenge winner</span>
            <h1 className="font-display mt-4 text-4xl leading-[1.05] text-fg sm:text-5xl">Physician-first transparency for public payment data.</h1>
            <p className="mx-auto mt-4 max-w-2xl text-base leading-7 text-fg-2">FalsePay began with a simple observation: outreach is more useful when it starts with evidence, context, and control for the physician—not another generic sales message.</p>
            <a href="https://devpost.com/software/falsepay" target="_blank" rel="noreferrer" className="mt-6 inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-on-accent transition hover:bg-accent-hover">Read the Devpost submission<ExternalLink size={15} /></a>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-4 pb-12 sm:px-6">
        <div className="card overflow-hidden">
          <StorySection icon={Sparkles} title="Our inspiration">
            <p>Every year, pharmaceutical and medical-device manufacturers report transfers of value—meals, travel, consulting fees, and research payments—under physicians’ names through the CMS Open Payments program. An incorrect or unfamiliar record can become a reputational and administrative burden, especially inside a limited review and dispute window.</p>
            <p>We saw an opportunity to turn a traditionally low-conversion cold-outbound problem into a genuinely useful, physician-first experience: help healthcare professionals review public payment activity associated with their NPI, understand why a record may deserve attention, and prepare a reviewable dispute draft when something looks inaccurate or unrelated to their specialty.</p>
          </StorySection>
          <StorySection icon={ShieldCheck} title="What FalsePay does">
            <p>FalsePay is an HCP engagement and Open Payments audit platform. It helps teams identify records that may merit review, enriches physician information from the live CMS NPPES Registry, and gives physicians a secure, low-friction audit experience.</p>
            <ul className="mx-auto mt-4 grid max-w-xl gap-2.5 text-left">
              {WORKFLOWS.map((item) => <li key={item} className="flex gap-2.5 text-sm leading-6 text-fg-2"><FileCheck2 size={16} className="mt-1 shrink-0 text-accent-soft-fg" />{item}</li>)}
            </ul>
          </StorySection>
          <StorySection icon={UserRoundCheck} title="How we think about trust" border={false}>
            <p>Payment spikes and specialty mismatches are review signals, not proof of fraud. FalsePay is intentionally designed around evidence, uncertainty, and human control: the product explains why a record stands out, generates a draft for review, and never treats an automated flag as a filed dispute or a determination of wrongdoing.</p>
            <p>That principle shapes the product’s next phase too—stronger clinician identity verification, explicit consent controls, record lineage, compliance review, observability, and physician-centered notification preferences.</p>
          </StorySection>
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-3">
          <div className="card p-5 text-center">
            <p className="text-xs font-medium uppercase tracking-[.12em] text-fg-3">Hackathon recognition</p>
            <p className="mt-2 text-lg font-semibold text-fg">1st place</p>
            <p className="mt-1 text-sm leading-6 text-fg-2">Winner of the Impiricus “Build the Next HCP Engagement Tool” challenge at VTHacks 14.</p>
          </div>
          <div className="card p-5 text-center">
            <p className="text-xs font-medium uppercase tracking-[.12em] text-fg-3">Created by</p>
            <div className="mt-3 grid gap-3 text-sm">
              <div className="flex items-center justify-center gap-3 text-left">
                <Image src="https://avatars.githubusercontent.com/u/108133292?v=4" alt="Sudip Manchare's GitHub profile" width={80} height={80} className="h-10 w-10 rounded-full border border-line object-cover" />
                <div><p className="font-semibold text-fg">Sudip Manchare</p><p className="mt-0.5 text-fg-2">Frontend and deployment</p></div>
              </div>
              <div className="flex items-center justify-center gap-3 text-left">
                <Image src="https://avatars.githubusercontent.com/u/136230950?v=4" alt="Jaideep Manupati's GitHub profile" width={80} height={80} className="h-10 w-10 rounded-full border border-line object-cover" />
                <div><p className="font-semibold text-fg">Jaideep Manupati</p><p className="mt-0.5 text-fg-2">Backend and databases</p></div>
              </div>
            </div>
          </div>
          <a href="https://devpost.com/software/falsepay" target="_blank" rel="noreferrer" className="card group flex items-center justify-between gap-3 p-5 text-left transition hover:border-line-strong">
            <div><p className="text-sm font-semibold text-fg">FalsePay on Devpost</p><p className="mt-1 text-xs text-fg-3">Full story, technical details, and submission history</p></div>
            <ExternalLink size={16} className="shrink-0 text-fg-3 transition group-hover:text-fg" />
          </a>
        </div>
      </section>

      <section className="border-t border-line">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-medium uppercase tracking-[.12em] text-fg-3">Project posts</p>
            <h2 className="font-display mt-2 text-3xl text-fg">Follow the build story</h2>
          </div>
          <div className="mt-6 grid gap-6">
            <iframe src="https://www.linkedin.com/embed/feed/update/urn:li:share:7508168476390322176" height="1760" width="504" frameBorder="0" allowFullScreen title="FalsePay LinkedIn post" className="w-full rounded-xl border border-line bg-white" />
            <iframe src="https://www.linkedin.com/embed/feed/update/urn:li:ugcPost:7511090429128228864" height="796" width="504" frameBorder="0" allowFullScreen title="FalsePay project update on LinkedIn" className="w-full rounded-xl border border-line bg-white" />
          </div>
        </div>
      </section>
    </main>
  );
}

function StorySection({ icon: Icon, title, children, border = true }: {
  icon: typeof Sparkles;
  title: string;
  children: React.ReactNode;
  border?: boolean;
}) {
  return (
    <section className={border ? 'border-b border-line p-6 text-center sm:p-7' : 'p-6 text-center sm:p-7'}>
      <div className="flex items-center justify-center gap-3">
        <span className="grid h-9 w-9 place-items-center rounded-lg bg-accent-soft text-accent-soft-fg"><Icon size={17} /></span>
        <h2 className="font-display text-2xl text-fg">{title}</h2>
      </div>
      <div className="mt-4 grid gap-4 text-[15px] leading-7 text-fg-2">{children}</div>
    </section>
  );
}
