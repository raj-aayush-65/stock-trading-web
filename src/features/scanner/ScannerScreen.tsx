import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import LinearProgress from '@mui/material/LinearProgress';
import Link from '@mui/material/Link';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { Badge, Button, Card, Collapsible, EmptyState, Skeleton } from '@/ui';
import { ApiError } from '@/lib/apiClient';
import { useToast } from '@/lib/toast/useToast';
import { PriceAlerts } from '@/features/usAlerts/PriceAlerts';
import { TradeJournal } from '@/features/usJournal/TradeJournal';
import { PaperPortfolio } from '@/features/usPaper/PaperPortfolio';
import { ProvenanceBadge } from '@/features/market/ProvenanceBadge';
import { scannerApi } from './api';
import { BrokerEligibilityPanel } from './BrokerEligibilityPanel';
import { ScanHistory } from './ScanHistory';
import { ReplayStudyPanel } from './ReplayStudyPanel';
import { TradePlanPanel } from './TradePlanPanel';
import { SpreadPanel } from './SpreadPanel';
import type { RankedSetup } from './types';

/** Scanner screen: start/poll a scan, view the shortlist and qualifying setups. */
export function ScannerScreen() {
  const { t } = useTranslation();
  const toast = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [selected, setSelected] = useState<string | null>(null);
  const archived = useQuery({
    queryKey: ['scanner', 'saved', selected],
    queryFn: () => scannerApi.get(selected ?? ''),
    enabled: selected !== null,
  });

  const universe = useQuery({
    queryKey: ['scanner', 'universe'],
    queryFn: () => scannerApi.universe(),
  });
  const latest = useQuery({
    queryKey: ['scanner', 'latest'],
    queryFn: () => scannerApi.latest(),
    refetchInterval: (query) => (query.state.data?.status === 'running' ? 3000 : false),
  });
  const start = useMutation({
    mutationFn: () => scannerApi.startScan(),
    onSuccess: () => {
      setSelected(null);
      toast.info(t('scanner.started'));
      void queryClient.invalidateQueries({ queryKey: ['scanner', 'latest'] });
    },
    onError: (error) =>
      toast.error(error instanceof ApiError ? error.message : t('scanner.genericError')),
  });

  const job = selected ? archived.data : latest.data;
  const running = latest.data?.status === 'running';

  return (
    <div className="workspace">
      <section className="workspace-heading">
        <div>
          <p className="eyebrow">{t('scanner.eyebrow')}</p>
          <h1>{t('scanner.title')}</h1>
          <p className="muted">{t('scanner.intro')}</p>
        </div>
        <Badge>{t('scanner.badge')}</Badge>
      </section>

      {/* Universe status */}
      <Card>
        <Stack spacing={1}>
          <Typography component="h2" variant="h6">
            {t('scanner.universeTitle')}
          </Typography>
          {universe.isLoading ? (
            <Skeleton height={40} />
          ) : universe.isError ? (
            <Alert
              severity="error"
              action={<Button onClick={() => void universe.refetch()}>{t('scanner.retry')}</Button>}
            >
              {t('scanner.universeError')}
            </Alert>
          ) : universe.data?.configured ? (
            <Typography variant="body2" color="text.secondary">
              {t('scanner.universeConfigured', {
                version: universe.data.version,
                date: universe.data.asOf,
                stocks: universe.data.stockCount,
                etfs: universe.data.etfCount,
                source: universe.data.source,
              })}
            </Typography>
          ) : (
            <Alert severity="info">
              {universe.data?.error ?? t('scanner.universeNotConfigured')}
            </Alert>
          )}
          <Button
            onClick={() => start.mutate()}
            loading={start.isPending || running}
            disabled={!universe.data?.configured || latest.isLoading || latest.isError}
          >
            {running ? t('scanner.running') : t('scanner.startScan')}
          </Button>
        </Stack>
      </Card>

      {latest.isError && (
        <Alert
          severity="error"
          action={<Button onClick={() => void latest.refetch()}>{t('scanner.retry')}</Button>}
        >
          {t('scanner.latestError')}
        </Alert>
      )}
      <ScanHistory selected={selected} onSelect={setSelected} />
      <ReplayStudyPanel />
      <PriceAlerts />
      <PaperPortfolio />
      <TradeJournal />
      {selected && archived.isLoading && <Skeleton height={120} aria-label="Loading saved scan" />}
      {selected && archived.isError && (
        <Alert
          severity="error"
          action={<Button onClick={() => void archived.refetch()}>Retry</Button>}
        >
          Could not load this saved scan.
        </Alert>
      )}
      {/* Progress / results */}
      {job?.status === 'running' && (
        <Card>
          <Stack spacing={1}>
            <Typography variant="body2">
              {t('scanner.progress', {
                attempted: job.attempted,
                total: job.total,
              })}
            </Typography>
            <LinearProgress
              variant="determinate"
              value={job.total ? (job.attempted / job.total) * 100 : 0}
            />
          </Stack>
        </Card>
      )}

      {job && job.status !== 'running' && (
        <Stack spacing={2}>
          {job.status === 'failed' && (
            <Alert severity="error">{job.error ?? t('scanner.genericError')}</Alert>
          )}

          {/* Setups */}
          {job.setups.length > 0 ? (
            <Card>
              <Stack spacing={2}>
                <Typography component="h2" variant="h6">
                  {t('scanner.setupsTitle', { count: job.setups.length })}
                </Typography>
                <BrokerEligibilityPanel scanId={job.id} />
                <SpreadPanel scanId={job.id} />
                {job.setups.map((ranked) => (
                  <SetupCard
                    key={`${job.id}-${ranked.symbol}`}
                    scanId={job.id}
                    ranked={ranked}
                    benchmark={job.benchmark}
                    onOpen={(s) => navigate(`/market/${s}`)}
                  />
                ))}
              </Stack>
            </Card>
          ) : job.status === 'completed' ? (
            <Card>
              <EmptyState
                title={t('scanner.noSetupsTitle')}
                description={t('scanner.noSetupsBody')}
              />
            </Card>
          ) : null}

          {/* Shortlist: the liquid candidates ranked by excess return vs the benchmark */}
          {job.shortlist.length > 0 && (
            <Card>
              <Stack spacing={1}>
                <Typography component="h2" variant="h6">
                  {t('scanner.shortlistTitle', { count: job.shortlist.length })}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {t('scanner.shortlistNote', { benchmark: job.benchmark })}
                </Typography>
                <TableContainer>
                  <Table
                    size="small"
                    aria-label={t('scanner.shortlistTitle', { count: job.shortlist.length })}
                  >
                    <TableHead>
                      <TableRow>
                        <TableCell>{t('scanner.colSymbol')}</TableCell>
                        <TableCell align="right">{t('scanner.colExcess')}</TableCell>
                        <TableCell align="right">{t('scanner.colRelVol')}</TableCell>
                        <TableCell>{t('scanner.colSetup')}</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {job.shortlist.map((row) => (
                        <TableRow key={row.symbol}>
                          <TableCell>
                            <Link
                              component="button"
                              onClick={() => navigate(`/market/${row.symbol}`)}
                            >
                              {row.symbol}
                            </Link>{' '}
                            <Typography component="span" variant="caption" color="text.secondary">
                              {row.assetClass.toUpperCase()}
                            </Typography>
                          </TableCell>
                          <TableCell align="right">
                            {row.excessReturnPercentagePoints ?? '—'}
                          </TableCell>
                          <TableCell align="right">{row.relativeVolume ?? '—'}</TableCell>
                          <TableCell>
                            {row.setups.length > 0
                              ? row.setups
                                  .map((s) => t(`scanner.strategy_${s.strategy}`))
                                  .join(', ')
                              : t('scanner.noSetup')}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </Stack>
            </Card>
          )}

          {/* Coverage */}
          <Card>
            <Stack spacing={0.5}>
              <Typography variant="body2" color="text.secondary">
                {t('scanner.coverage', {
                  evaluated: job.evaluated,
                  excluded: job.excluded,
                  total: job.total,
                  unavailable: job.unavailable,
                  skipped: job.skippedBudget,
                })}
              </Typography>
              {job.warnings.map((w, i) => (
                <Typography key={i} variant="caption" color="text.secondary">
                  {w}
                </Typography>
              ))}
            </Stack>
          </Card>
        </Stack>
      )}
    </div>
  );
}

function SetupCard({
  ranked,
  scanId,
  benchmark,
  onOpen,
}: {
  ranked: RankedSetup;
  scanId: string;
  benchmark: string;
  onOpen: (symbol: string) => void;
}) {
  const { t } = useTranslation();
  const { setup } = ranked;
  return (
    <Card>
      <Stack spacing={1}>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
          <Chip size="small" label={`#${ranked.rank}`} color="primary" />
          <Link component="button" variant="h6" onClick={() => onOpen(ranked.symbol)}>
            {ranked.symbol}
          </Link>
          <Chip size="small" variant="outlined" label={ranked.assetClass.toUpperCase()} />
          <Chip size="small" variant="outlined" label={t(`scanner.strategy_${setup.strategy}`)} />
        </Stack>
        <Typography variant="body2">{t(`scanner.why_${setup.strategy}`)}</Typography>
        <Typography variant="body2">
          {t(`scanner.watch_${setup.strategy}`, { price: setup.entryLevel })}
        </Typography>
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr 1fr', sm: 'repeat(4, 1fr)' },
            gap: 1.5,
          }}
        >
          <MetricCell label={t('scanner.entry')} value={`$${setup.entryLevel}`} />
          <MetricCell label={t('scanner.invalidation')} value={`$${setup.invalidationLevel}`} />
          <MetricCell label={t('scanner.riskPerShare')} value={`$${setup.riskPerShare}`} />
          <MetricCell
            label={t('scanner.excess', { benchmark })}
            value={
              ranked.excessReturnPercentagePoints
                ? t('scanner.points', { value: ranked.excessReturnPercentagePoints })
                : '—'
            }
          />
        </Box>
        {setup.scenarioLevels.map((s) => (
          <Typography key={s.label} variant="caption" color="text.secondary">
            {t('scanner.examplePrice', { price: s.price, multiplier: s.rMultiple })}
          </Typography>
        ))}
        <Typography variant="caption" color="text.secondary">
          {setup.holdingHorizon === 'About 3-4 trading days (planning assumption, not a forecast).'
            ? t('scanner.timeWindow')
            : setup.holdingHorizon}
        </Typography>
        {ranked.provenance && <ProvenanceBadge provenance={ranked.provenance} />}
        {setup.missingInputs.map((m) => (
          <Typography key={m} variant="caption" color="warning.main">
            {m === 'Broker fees, spread and slippage assumptions are not configured.'
              ? t('scanner.costsMissing')
              : m}
          </Typography>
        ))}
        <Collapsible id={`scanner-detail-${ranked.symbol}`} title={t('scanner.details')}>
          <Stack spacing={0.5}>
            <Typography variant="body2">
              {setup.entryTrigger.startsWith('Wait for a later completed candle')
                ? t(`scanner.watch_${setup.strategy}`, { price: setup.entryLevel })
                : setup.entryTrigger}
            </Typography>
            {setup.conditions.map((condition) => (
              <Typography key={condition.name} variant="caption">
                {condition.detail}
              </Typography>
            ))}
          </Stack>
        </Collapsible>
        <TradePlanPanel scanId={scanId} rank={ranked.rank} />
        {ranked.setup.scenarioLevels.length > 0 && (
          <TradeJournal
            source={{
              scanId,
              rank: ranked.rank,
              symbol: ranked.symbol,
              entry: ranked.setup.entryLevel,
              stop: ranked.setup.invalidationLevel,
              targets: ranked.setup.scenarioLevels.map(({ price }) => price),
            }}
          />
        )}
      </Stack>
    </Card>
  );
}

function MetricCell({ label, value }: { label: string; value: string }) {
  return (
    <Box>
      <Typography variant="caption" color="text.secondary">
        {label}
      </Typography>
      <Typography variant="body2">{value}</Typography>
    </Box>
  );
}
