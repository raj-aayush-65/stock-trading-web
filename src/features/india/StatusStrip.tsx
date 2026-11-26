import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Card } from '@/ui';
import { CheckStatusIcon, InfoStatusIcon, WarningStatusIcon } from '@/ui/icons';
import type { IndiaCatalogue, IndiaProvider } from './contracts';
import { formatIndiaTimestamp } from './format';
import {
  capabilityLines,
  scheduleLine,
  storageLine,
  type StatusLine,
  type Tone,
} from './statusText';
import { useIndiaSessions } from './useIndiaSessions';

export interface PriceFreshness {
  state: 'none' | 'fresh' | 'old' | 'unknown';
  receivedAt?: string | null;
}

export interface StatusStripProps {
  serverState: 'checking' | 'ok' | 'error';
  provider?: IndiaProvider;
  catalogue?: IndiaCatalogue;
  prices?: PriceFreshness;
}

function Item({ label, tone, children }: { label: string; tone: Tone; children: ReactNode }) {
  const Icon =
    tone === 'ok' ? CheckStatusIcon : tone === 'warn' ? WarningStatusIcon : InfoStatusIcon;
  return (
    <Stack component="li" spacing={0.5} sx={{ flex: '1 1 13rem', listStyle: 'none', minWidth: 0 }}>
      <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
        <Icon
          fontSize="small"
          color={tone === 'ok' ? 'success' : tone === 'warn' ? 'warning' : 'info'}
        />
        <Typography component="h3" variant="subtitle2">
          {label}
        </Typography>
      </Stack>
      {children}
    </Stack>
  );
}

function worst(lines: StatusLine[]): Tone {
  return lines.some((l) => l.tone === 'warn')
    ? 'warn'
    : lines.every((l) => l.tone === 'ok')
      ? 'ok'
      : 'info';
}

/** Five separate answers, each from its own real source of truth. */
export function StatusStrip({ serverState, provider, catalogue, prices }: StatusStripProps) {
  const { t } = useTranslation();
  const sessions = useIndiaSessions();
  const access = capabilityLines(provider, formatIndiaTimestamp);
  const schedule = scheduleLine(
    sessions.data?.sessions.find((item) => item.exchange === 'NSE'),
    sessions.isError,
  );
  const storage = storageLine(catalogue?.storage, formatIndiaTimestamp);
  const price = prices ?? { state: 'none' };
  const priceKey = `india.prices_${price.state}`;
  return (
    <Card aria-label={t('india.statusTitle')}>
      <Stack
        component="ul"
        direction="row"
        spacing={2}
        useFlexGap
        sx={{ flexWrap: 'wrap', m: 0, p: 0 }}
      >
        <Item
          label={t('india.server')}
          tone={serverState === 'ok' ? 'ok' : serverState === 'error' ? 'warn' : 'info'}
        >
          <Typography variant="body2">{t(`india.server_${serverState}_hint`)}</Typography>
        </Item>
        <Item label={t('india.providerAccess')} tone={worst(access)}>
          {access.map((line) => (
            <Typography variant="body2" key={`${line.key}-${String(line.params?.what ?? '')}`}>
              {t(line.key, {
                ...line.params,
                what: line.params?.what ? t(String(line.params.what)) : '',
              })}
            </Typography>
          ))}
        </Item>
        <Item label={t('india.schedule')} tone={schedule.tone}>
          <Typography variant="body2">{schedule.text ?? t(schedule.key)}</Typography>
        </Item>
        <Item
          label={t('india.feedFreshness')}
          tone={price.state === 'fresh' ? 'ok' : price.state === 'none' ? 'info' : 'warn'}
        >
          <Typography variant="body2">
            {t(priceKey, { time: formatIndiaTimestamp(price.receivedAt) })}
          </Typography>
        </Item>
        <Item label={t('india.savedData')} tone={storage.tone}>
          <Typography variant="body2">{t(storage.key, storage.params)}</Typography>
        </Item>
      </Stack>
    </Card>
  );
}
