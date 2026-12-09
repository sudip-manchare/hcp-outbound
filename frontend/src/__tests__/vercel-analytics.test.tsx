import { describe, expect, it } from 'vitest';
import { redactAnalyticsEvent } from '@/components/VercelAnalytics';

describe('redactAnalyticsEvent', () => {
  it('redacts the audit token and strips query/hash from /audit/[token] URLs', () => {
    const result = redactAnalyticsEvent({
      type: 'pageview',
      url: 'https://falsepay.vercel.app/audit/secret-token-123?foo=bar#section',
    });

    expect(result).toEqual({
      type: 'pageview',
      url: 'https://falsepay.vercel.app/audit/[token]',
    });
    expect(result?.url).not.toContain('secret-token-123');
  });

  it('leaves non-audit URLs unchanged', () => {
    const event = {
      type: 'pageview' as const,
      url: 'https://falsepay.vercel.app/?npi=1234567890',
    };

    expect(redactAnalyticsEvent(event)).toBe(event);
  });

  it('drops unparseable URLs containing /audit/', () => {
    expect(
      redactAnalyticsEvent({
        type: 'pageview',
        url: '/audit/secret-token-123',
      }),
    ).toBeNull();
  });
});
