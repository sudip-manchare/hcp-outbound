import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { CampaignConsole } from '@/components/CampaignConsole';
import { getDoctors } from '@/lib/api';
import type { Physician } from '@/lib/types';

vi.mock('@/lib/api', () => ({ getDoctors: vi.fn(), pullLatestCmsData: vi.fn() }));

afterEach(cleanup);

function physician(index: number): Physician {
  const npi = String(1000000000 + index);
  return {
    npi,
    nppes: {
      npi, legal_name: `Doctor ${index}`, first_name: 'Doctor', last_name: String(index),
      credential: '', taxonomy_code: '', taxonomy_desc: '', primary_specialty: '',
      address: { address_1: '', city: '', state: '', postal_code: '' }, verified: false, enriched_at: '',
    },
    payments: [], total_amount: index * 100, meal_count: 0, unreviewed_count: 0,
    mismatch_score: 0, risk_level: 'low', risk_score: index === 12 ? 0 : 1,
  };
}

async function renderQueue() {
  vi.mocked(getDoctors).mockResolvedValueOnce({
    physicians: Array.from({ length: 12 }, (_, index) => physician(index + 1)),
    total: 12,
    db_metrics: {
      engine: 'mongodb_atlas', query_ms: 0, vector_scored_payments: 0,
      vector_index_type: 'atlas_vector_search', active_physicians: 12, total_payments: 0,
    },
  });
  render(<CampaignConsole />);
  await screen.findByRole('table');
}

it('sorts all filtered clinicians by reported amount before taking the first page', async () => {
  await renderQueue();
  fireEvent.click(screen.getByRole('button', { name: /needs review/i }));
  fireEvent.click(screen.getByRole('button', { name: 'Status' }));
  fireEvent.click(screen.getByRole('button', { name: 'Reported' }));

  const [, firstClinician, ...otherClinicians] = within(screen.getByRole('table')).getAllByRole('row');
  expect(firstClinician).toHaveTextContent('Doctor 11');
  expect(otherClinicians).toHaveLength(9);
  expect(screen.queryByText('Doctor 12')).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Next' }));
  expect(screen.getByText('Doctor 1')).toBeInTheDocument();
});

it('returns to page one when reversing the active sort', async () => {
  await renderQueue();
  fireEvent.click(screen.getByRole('button', { name: 'Next' }));
  expect(screen.getByText('2 / 2')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Reported' }));

  expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled();
  const [, firstClinician] = within(screen.getByRole('table')).getAllByRole('row');
  expect(firstClinician).toHaveTextContent('Doctor 1');
});
