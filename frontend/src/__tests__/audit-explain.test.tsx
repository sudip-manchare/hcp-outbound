import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { AuditPageClient } from '@/app/audit/[token]/AuditPageClient';
import Home from '@/app/page';
import { createRiskTriage, enrichNpi, getAuditCardByToken } from '@/lib/api';
import type { Physician } from '@/lib/types';

vi.mock('@/lib/api', () => ({
  createRiskTriage: vi.fn(),
  enrichNpi: vi.fn(),
  generateDispute: vi.fn(),
  getAuditCardByToken: vi.fn(),
}));
vi.mock('@/components/CampaignConsole', () => ({
  CampaignConsole: ({ onSelectPhysician }: { onSelectPhysician: (p: Physician) => void }) =>
    <button onClick={() => onSelectPhysician(physician)}>Select clinician</button>,
}));

const physician: Physician = {
  npi: '1111111111',
  nppes: {
    npi: '1111111111', legal_name: 'Avery Patel', first_name: 'Avery', last_name: 'Patel',
    credential: '', taxonomy_code: '', taxonomy_desc: '', primary_specialty: '',
    address: { address_1: '', city: '', state: '', postal_code: '' }, verified: false, enriched_at: '',
  },
  payments: [{
    id: 'cms-123', payment_date: '2025-07-24', manufacturer: 'Example Pharma',
    nature_of_payment: 'Consulting Fee', amount: 500, product_name: '', product_category: '',
    reviewed: false, mismatch_score: 0, risk_score: 98, velocity_flag: false,
  }],
  total_amount: 500, meal_count: 0, unreviewed_count: 1, mismatch_score: 0, risk_level: 'high',
};

afterEach(() => { cleanup(); vi.resetAllMocks(); });

it('lets an operator explain a flagged payment from the review workspace', async () => {
  vi.mocked(enrichNpi).mockResolvedValue(physician.nppes);
  vi.mocked(createRiskTriage).mockResolvedValue({
    assessment_id: '7', assessed_at: '2026-09-19', model_version: 'isolation-forest-v2',
    risk_score: 98, risk_level: 'high_priority_review', review_recommended: true,
    plain_language_explanation: 'Stored payment explanation.', signals: [],
  });
  render(<Home />);
  fireEvent.click(screen.getByRole('button', { name: 'Select clinician' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Explain' }));

  expect(createRiskTriage).toHaveBeenCalledExactlyOnceWith('cms-123', '2025-07-24');
  expect(await screen.findByText('Stored payment explanation.')).toBeInTheDocument();
});

it('shows the same flagged payment without the operator Explain action in the token portal', async () => {
  vi.mocked(getAuditCardByToken).mockResolvedValue({
    physician, audit_token: 'physician-token', generated_at: '2026-09-19',
    velocity_summary: [], top_manufacturers: [],
  });
  render(<AuditPageClient auditToken="physician-token" />);

  expect(await screen.findByRole('region', { name: 'Flagged payments' })).toHaveTextContent('Example Pharma');
  expect(screen.queryByRole('button', { name: 'Explain' })).not.toBeInTheDocument();
  expect(createRiskTriage).not.toHaveBeenCalled();
});
