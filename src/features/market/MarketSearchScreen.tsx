import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import Box from '@mui/material/Box';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemText from '@mui/material/ListItemText';
import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import { Badge, Button, Card, EmptyState, Input, Skeleton } from '@/ui';
import { ApiError } from '@/lib/apiClient';
import { marketApi } from './api';
import { ProvenanceBadge } from './ProvenanceBadge';

/** Search US stocks/ETFs and open an instrument's detail. */
export function MarketSearchScreen() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [draft, setDraft] = useState('');
  const [submitted, setSubmitted] = useState('');

  const query = useQuery({
    queryKey: ['market', 'search', submitted],
    queryFn: () => marketApi.search(submitted),
    enabled: submitted.length > 0,
  });

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    setSubmitted(draft.trim());
  };

  return (
    <div className="workspace">
      <section className="workspace-heading">
        <div>
          <p className="eyebrow">{t('market.eyebrow')}</p>
          <h1>{t('market.searchTitle')}</h1>
          <p className="muted">{t('market.searchIntro')}</p>
        </div>
        <Badge>{t('market.usStocksEtfs')}</Badge>
      </section>

      <Card>
        <Box component="form" onSubmit={onSubmit} sx={{ display: 'flex', gap: 1, mb: 2 }}>
          <Box sx={{ flex: 1 }}>
            <Input
              label={t('market.searchLabel')}
              placeholder={t('market.searchPlaceholder')}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
            />
          </Box>
          <Stack sx={{ justifyContent: 'flex-start' }}>
            <Button type="submit" disabled={!draft.trim()}>
              {t('market.searchButton')}
            </Button>
          </Stack>
        </Box>

        <SearchResults
          state={query}
          onPick={(symbol) => navigate(`/market/${encodeURIComponent(symbol)}`)}
          submitted={submitted}
        />
      </Card>
    </div>
  );
}

function SearchResults({
  state,
  onPick,
  submitted,
}: {
  state: ReturnType<typeof useQuery<Awaited<ReturnType<typeof marketApi.search>>>>;
  onPick: (symbol: string) => void;
  submitted: string;
}) {
  const { t } = useTranslation();

  if (!submitted) {
    return (
      <EmptyState title={t('market.searchEmptyTitle')} description={t('market.searchEmptyBody')} />
    );
  }
  if (state.isLoading) {
    return (
      <Stack spacing={1}>
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} height={44} />
        ))}
      </Stack>
    );
  }
  if (state.isError) {
    const message =
      state.error instanceof ApiError ? state.error.message : t('market.genericError');
    return <Alert severity="error">{message}</Alert>;
  }
  const data = state.data;
  if (!data || data.instruments.length === 0) {
    return (
      <EmptyState title={t('market.noResultsTitle')} description={t('market.noResultsBody')} />
    );
  }
  return (
    <Stack spacing={1}>
      <ProvenanceBadge provenance={data.provenance} />
      <List disablePadding>
        {data.instruments.map((inst) => (
          <ListItemButton key={inst.symbol} onClick={() => onPick(inst.symbol)}>
            <ListItemText
              primary={`${inst.symbol} · ${inst.name}`}
              secondary={[inst.exchange, inst.assetClass.toUpperCase()].filter(Boolean).join(' · ')}
            />
          </ListItemButton>
        ))}
      </List>
    </Stack>
  );
}
