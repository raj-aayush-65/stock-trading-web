import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useTranslation } from 'react-i18next';
import { Card } from '@/ui';
import { CheckStatusIcon, InfoStatusIcon, WarningStatusIcon } from '@/ui/icons';
import type { IndiaCatalogue, IndiaProvider } from './contracts';
import { formatIndiaTimestamp } from './format';

type Tone = 'ok' | 'warn' | 'info';

export interface StatusStripProps {
  serverState: 'checking' | 'ok' | 'error';
  provider?: IndiaProvider;
  catalogue?: IndiaCatalogue;
}

function Item({
  label,
  value,
  hint,
  tone,
}: {
  label: string;
  value: string;
  hint: string;
  tone: Tone;
}) {
  const Icon =
    tone === 'ok' ? CheckStatusIcon : tone === 'warn' ? WarningStatusIcon : InfoStatusIcon;
  return (
    <Stack component="li" spacing={0.5} sx={{ flex: '1 1 14rem', listStyle: 'none', minWidth: 0 }}>
      <Typography color="text.secondary" variant="caption">
        {label}
      </Typography>
      <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
        <Icon
          fontSize="small"
          color={tone === 'ok' ? 'success' : tone === 'warn' ? 'warning' : 'info'}
        />
        <Typography component="strong" variant="subtitle2">
          {value}
        </Typography>
      </Stack>
      <Typography color="text.secondary" variant="body2">
        {hint}
      </Typography>
    </Stack>
  );
}

/** Three separate answers: can we reach our server, can it reach the provider, how fresh is data. */
export function StatusStrip({ serverState, provider, catalogue }: StatusStripProps) {
  const { t } = useTranslation();
  const failed = catalogue?.refreshState?.phase === 'failed';
  const providerItem = !provider
    ? {
        value: t('india.status_checking'),
        hint: t('india.provider_checking_hint'),
        tone: 'info' as Tone,
      }
    : !provider.configured
      ? {
          value: t('india.provider_missing'),
          hint: t('india.provider_missing_hint'),
          tone: 'warn' as Tone,
        }
      : failed
        ? {
            value: t('india.provider_failed'),
            hint: catalogue?.refreshState?.message ?? t('india.provider_failed_hint'),
            tone: 'warn' as Tone,
          }
        : {
            value: t('india.provider_set'),
            hint: t('india.provider_set_hint'),
            tone: 'info' as Tone,
          };
  const freshness =
    !catalogue || catalogue.status === 'unavailable' || catalogue.status === 'loading'
      ? { value: t('india.feed_none'), hint: t('india.feed_none_hint'), tone: 'info' as Tone }
      : catalogue.status === 'stale'
        ? {
            value: t('india.feed_stale'),
            hint: t('india.feed_stale_hint', { time: formatIndiaTimestamp(catalogue.retrievedAt) }),
            tone: 'warn' as Tone,
          }
        : {
            value: t('india.feed_reference'),
            hint: t('india.feed_reference_hint', {
              time: formatIndiaTimestamp(catalogue.retrievedAt),
            }),
            tone: 'info' as Tone,
          };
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
          value={t(`india.server_${serverState}`)}
          hint={t(`india.server_${serverState}_hint`)}
          tone={serverState === 'ok' ? 'ok' : serverState === 'error' ? 'warn' : 'info'}
        />
        <Item label={t('india.providerAccess')} {...providerItem} />
        <Item label={t('india.feedFreshness')} {...freshness} />
      </Stack>
    </Card>
  );
}
