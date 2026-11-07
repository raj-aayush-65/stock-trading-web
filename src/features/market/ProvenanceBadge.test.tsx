import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { I18nextProvider } from 'react-i18next';
import i18n from '@/i18n';
import { ProvenanceBadge } from './ProvenanceBadge';
import type { Provenance } from './types';

function prov(partial: Partial<Provenance> = {}): Provenance {
  return {
    source: 'alpaca',
    asOf: '2026-11-07T15:00:00+00:00',
    ingestedAt: '2026-11-07T15:00:01+00:00',
    feed: 'iex',
    delayStatus: 'delayed',
    marketTimezone: 'America/New_York',
    coverage: null,
    warnings: [],
    ...partial,
  };
}

function renderBadge(p: Provenance) {
  return render(
    <I18nextProvider i18n={i18n}>
      <ProvenanceBadge provenance={p} />
    </I18nextProvider>,
  );
}

describe('ProvenanceBadge', () => {
  it('shows a Delayed badge and the source attribution', () => {
    renderBadge(prov());
    expect(screen.getByText('Delayed')).toBeInTheDocument();
    expect(screen.getByText(/alpaca · iex/)).toBeInTheDocument();
  });

  it('shows a data-warning chip when warnings are present', () => {
    renderBadge(prov({ warnings: ['Stale chain'] }));
    expect(screen.getByText('Data warning')).toBeInTheDocument();
  });

  it('shows no warning chip when clean', () => {
    renderBadge(prov());
    expect(screen.queryByText('Data warning')).not.toBeInTheDocument();
  });
});
