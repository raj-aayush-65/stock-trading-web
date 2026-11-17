import Alert from '@mui/material/Alert';
import Divider from '@mui/material/Divider';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import { useTranslation } from 'react-i18next';
import { Badge, Button, Card, EmptyState, Skeleton, SkeletonText } from '@/ui';
import type { IndiaContract, IndiaProvider } from './contracts';

export function ProviderStatusCard({ provider }: { provider: IndiaProvider }) {
  const { t } = useTranslation();
  return (
    <Card aria-labelledby="india-provider-title">
      <Stack spacing={1.5}>
        <Stack
          direction="row"
          spacing={1}
          useFlexGap
          sx={{ flexWrap: 'wrap', alignItems: 'center' }}
        >
          <Typography component="h2" id="india-provider-title" variant="h6">
            {t('india.provider')}
          </Typography>
          <Badge>{provider.configured ? t('india.configured') : t('india.notConfigured')}</Badge>
          <Badge>{t('india.readOnly')}</Badge>
          <Badge>{t('india.entitlement')}</Badge>
        </Stack>
        <Typography color="text.secondary" variant="body2">
          {provider.tokenLifecycle}
        </Typography>
        <Typography color="text.secondary" variant="body2">
          {t('india.quota')}: {t('india.perSecond', { count: provider.requestsPerSecond })} ·{' '}
          {t('india.perDay', { count: provider.requestsPerDay })}
        </Typography>
        {provider.warnings.map((warning) => (
          <Alert key={warning} severity="warning" variant="outlined">
            {warning}
          </Alert>
        ))}
      </Stack>
    </Card>
  );
}

export function CatalogueSkeleton() {
  return (
    <Stack spacing={2} aria-label="Loading contract catalogue">
      <Skeleton height={32} width="45%" />
      <SkeletonText lines={2} />
      <Skeleton height={180} />
    </Stack>
  );
}

export function ToggleRow({
  exchange,
  kind,
  includeExpired,
  onExchange,
  onKind,
  onExpired,
}: {
  exchange: 'ALL' | 'NSE' | 'BSE';
  kind: 'ALL' | 'future' | 'call' | 'put';
  includeExpired: boolean;
  onExchange: (value: 'ALL' | 'NSE' | 'BSE') => void;
  onKind: (value: 'ALL' | 'future' | 'call' | 'put') => void;
  onExpired: () => void;
}) {
  const { t } = useTranslation();
  return (
    <Stack direction="row" spacing={1.5} useFlexGap sx={{ flexWrap: 'wrap', alignItems: 'center' }}>
      <ToggleButtonGroup
        aria-label={t('india.exchange')}
        exclusive
        size="small"
        value={exchange}
        onChange={(_, value: 'ALL' | 'NSE' | 'BSE' | null) => value && onExchange(value)}
      >
        <ToggleButton value="ALL">{t('india.all')}</ToggleButton>
        <ToggleButton value="NSE">NSE</ToggleButton>
        <ToggleButton value="BSE">BSE</ToggleButton>
      </ToggleButtonGroup>
      <ToggleButtonGroup
        aria-label={t('india.kind')}
        exclusive
        size="small"
        value={kind}
        onChange={(_, value: 'ALL' | 'future' | 'call' | 'put' | null) => value && onKind(value)}
      >
        <ToggleButton value="ALL">{t('india.all')}</ToggleButton>
        <ToggleButton value="future">{t('india.futures')}</ToggleButton>
        <ToggleButton value="call">{t('india.calls')}</ToggleButton>
        <ToggleButton value="put">{t('india.puts')}</ToggleButton>
      </ToggleButtonGroup>
      <Button
        aria-pressed={includeExpired}
        variant={includeExpired ? 'primary' : 'secondary'}
        onClick={onExpired}
      >
        {t('india.includeExpired')}
      </Button>
    </Stack>
  );
}

export function ContractTable({ items }: { items: IndiaContract[] }) {
  const { t } = useTranslation();
  return (
    <TableContainer>
      <Table size="small" aria-label={t('india.title')}>
        <TableHead>
          <TableRow>
            <TableCell>{t('india.symbol')}</TableCell>
            <TableCell>{t('india.exchange')}</TableCell>
            <TableCell>{t('india.kind')}</TableCell>
            <TableCell align="right">{t('india.strike')}</TableCell>
            <TableCell>{t('india.expiry')}</TableCell>
            <TableCell align="right">{t('india.lot')}</TableCell>
            <TableCell align="right">{t('india.tick')}</TableCell>
            <TableCell>{t('india.status')}</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {items.map((item) => (
            <TableRow key={item.contractId}>
              <TableCell component="th" scope="row">
                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                  {item.tradingSymbol}
                </Typography>
                <Typography color="text.secondary" variant="caption">
                  {item.underlyingId} · {item.underlyingKind}
                </Typography>
              </TableCell>
              <TableCell>{item.exchange}</TableCell>
              <TableCell sx={{ textTransform: 'capitalize' }}>{item.kind}</TableCell>
              <TableCell align="right">{item.strike ?? '—'}</TableCell>
              <TableCell>{item.expiryDate}</TableCell>
              <TableCell align="right">{item.lotSize}</TableCell>
              <TableCell align="right">{item.tickSize}</TableCell>
              <TableCell>
                <Stack spacing={0.5}>
                  <span>
                    {item.lifecycle === 'expired' ? t('india.expired') : t('india.active')}
                  </span>
                  <Typography color="text.secondary" variant="caption">
                    {t('india.tradability')}
                  </Typography>
                </Stack>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}

export function CatalogueEmpty({ configured }: { configured: boolean }) {
  const { t } = useTranslation();
  return configured ? (
    <EmptyState title={t('india.emptyTitle')} description={t('india.emptyBody')} />
  ) : (
    <EmptyState title={t('india.unconfiguredTitle')} description={t('india.unconfiguredBody')} />
  );
}

export function MetaLine({ label, value }: { label: string; value: string }) {
  return (
    <Stack component="div" direction="row" spacing={0.5} sx={{ flexWrap: 'wrap' }}>
      <Typography color="text.secondary" variant="caption">
        {label}:
      </Typography>
      <Typography variant="caption">{value}</Typography>
    </Stack>
  );
}

export function DividerLine() {
  return <Divider sx={{ my: 2 }} />;
}
