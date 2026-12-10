import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { AuditPageClient } from '@/app/audit/[token]/AuditPageClient';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it('sends only eligible records belonging to the explicitly selected respondent', async () => {
  const payment = {
    payment_date: '2025-07-24', manufacturer: 'Example Co', amount: 10,
    nature_of_payment: 'Food and Beverage', reviewed: false,
  };
  const physician = {
    npi: '1234567890',
    nppes: { first_name: 'Example', last_name: 'Doctor', address: {} },
    total_amount: 50,
    unreviewed_count: 4,
    payments: [
      { ...payment, id: 'other-manufacturer', manufacturer_id: 'm-a' },
      { ...payment, id: 'selected', manufacturer_id: 'm-b' },
      { ...payment, id: 'no-manufacturer', manufacturer_id: null },
      { ...payment, id: 'blank-manufacturer', manufacturer_id: ' ' },
      { ...payment, id: 'reviewed', manufacturer_id: 'm-b', reviewed: true },
    ],
  };
  const notice = {
    manufacturer_id: 'm-b', manufacturer_name: 'Example Co', disputed_payments: [],
    total_disputed_amount: 10, generated_at: '2025-07-25', notice_id: 'notice-1',
  };
  const fetchMock = vi.fn()
    .mockResolvedValueOnce({ ok: true, json: async () => ({ physician }) })
    .mockResolvedValueOnce({ ok: true, json: async () => notice });
  vi.stubGlobal('fetch', fetchMock);

  render(<AuditPageClient auditToken="test-audit-token" />);

  const picker = await screen.findByRole('combobox', { name: 'Respondent manufacturer' });
  const generate = screen.getByRole('button', { name: 'Prepare dispute draft' });
  expect(generate).toBeDisabled();
  expect(within(picker).getAllByRole('option').map((option) => option.textContent)).toEqual([
    'Choose one respondent', 'Example Co (m-a)', 'Example Co (m-b)',
  ]);
  fireEvent.change(picker, { target: { value: 'm-b' } });
  fireEvent.click(generate);

  expect(await screen.findByText('Notice prepared for review')).toBeInTheDocument();
  expect(fetchMock.mock.calls[1][0]).toMatch(/\/api\/dispute\/generate$/);
  expect(JSON.parse(fetchMock.mock.calls[1][1].body)).toEqual({
    npi: physician.npi,
    audit_token: 'test-audit-token',
    manufacturer_id: 'm-b',
    payment_records: [{ raw_cms_record_id: 'selected', payment_date: '2025-07-24' }],
  });
});

it('returns to the respondent picker and drafts for a second manufacturer without reloading', async () => {
  const physician = {
    npi: '1234567890',
    nppes: { first_name: 'Example', last_name: 'Doctor', address: {} },
    total_amount: 20,
    unreviewed_count: 2,
    payments: ['a', 'b'].map((id) => ({
      id: `cms-${id}`, manufacturer_id: `m-${id}`, manufacturer: `Example ${id}`,
      amount: 10, payment_date: '2025-07-24', reviewed: false,
    })),
  };
  const noticeFor = (id: string) => ({
    manufacturer_id: `m-${id}`, manufacturer_name: `Example ${id}`, disputed_payments: [],
    total_disputed_amount: 10, generated_at: '2025-07-25', notice_id: `notice-${id}`,
  });
  const fetchMock = vi.fn()
    .mockResolvedValueOnce({ ok: true, json: async () => ({ physician }) })
    .mockResolvedValueOnce({ ok: true, json: async () => noticeFor('a') })
    .mockResolvedValueOnce({ ok: true, json: async () => noticeFor('b') });
  vi.stubGlobal('fetch', fetchMock);
  render(<AuditPageClient auditToken="test-audit-token" />);

  fireEvent.change(await screen.findByRole('combobox', { name: 'Respondent manufacturer' }), { target: { value: 'm-a' } });
  fireEvent.click(screen.getByRole('button', { name: 'Prepare dispute draft' }));
  expect(await screen.findByText('notice-a')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Draft for another manufacturer' }));

  const picker = screen.getByRole('combobox', { name: 'Respondent manufacturer' });
  expect(picker).toHaveValue('');
  fireEvent.change(picker, { target: { value: 'm-b' } });
  fireEvent.click(screen.getByRole('button', { name: 'Prepare dispute draft' }));

  expect(await screen.findByText('notice-b')).toBeInTheDocument();
  expect(fetchMock).toHaveBeenCalledTimes(3);
  expect(JSON.parse(fetchMock.mock.calls[2][1].body)).toMatchObject({
    manufacturer_id: 'm-b',
    payment_records: [{ raw_cms_record_id: 'cms-b', payment_date: '2025-07-24' }],
  });
});
