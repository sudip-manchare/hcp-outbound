'use client';

import { Analytics, type BeforeSendEvent } from '@vercel/analytics/next';

export function redactAnalyticsEvent(
  event: BeforeSendEvent,
): BeforeSendEvent | null {
  try {
    const parsed = new URL(event.url);
    if (/^\/audit\//i.test(parsed.pathname)) {
      parsed.pathname = parsed.pathname.replace(
        /^\/audit\/[^/]+/i,
        '/audit/[token]',
      );
      parsed.search = '';
      parsed.hash = '';
      return { ...event, url: parsed.toString() };
    }
    return event;
  } catch {
    if (/\/audit\//i.test(event.url)) {
      return null;
    }
    return event;
  }
}

export function VercelAnalytics() {
  return <Analytics beforeSend={redactAnalyticsEvent} />;
}
