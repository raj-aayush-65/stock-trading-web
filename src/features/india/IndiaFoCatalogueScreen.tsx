import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import Alert from '@mui/material/Alert';
import Link from '@mui/material/Link';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { Badge, Card } from '@/ui';
import { DerivativesIcon, SearchIcon, TrendIcon } from '@/ui/icons';
import { CatalogueBrowser } from './CatalogueBrowser';
import { CashDiscovery } from './CashDiscovery';
import { OptionChainPanel } from './OptionChainPanel';
import { ReferenceMetadataCard } from './ReferenceMetadataCard';
import { SessionStatusCard } from './SessionStatusCard';
import type { PriceFreshness } from './StatusStrip';

export function IndiaFoCatalogueScreen() {
  const { t } = useTranslation();
  const [prices, setPrices] = useState<PriceFreshness>({ state: 'none' });
  return (
    <div className="workspace india-fo-workspace">
      <section className="workspace-heading">
        <div>
          <p className="eyebrow">{t('india.eyebrow')}</p>
          <h1>{t('india.title')}</h1>
          <p className="muted">{t('india.intro')}</p>
        </div>
        <Badge>{t('india.readOnly')}</Badge>
      </section>
      <SessionStatusCard />
      <Card>
        <Stack spacing={2}>
          <Typography component="h2" variant="h6">
            Your Indian market workspace
          </Typography>
          <Typography variant="body2">
            Choose a section to explore. Prices and historical pattern analysis currently cover
            NIFTY; the other lists help you find Indian instruments and contract details.
          </Typography>
          <Stack
            component="nav"
            aria-label="Indian market sections"
            direction="row"
            spacing={2}
            useFlexGap
            sx={{ flexWrap: 'wrap' }}
          >
            <Link href="#india-sessions-title">Market hours</Link>
            <Link href="#india-chain-title">NIFTY prices and research</Link>
            <Link href="#india-catalogue-title">F&amp;O contract list</Link>
            <Link href="#india-cash-title">Find stocks and indices</Link>
            <Link href="#india-reference-title">Rules and charges</Link>
          </Stack>
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5}>
            {[
              {
                icon: <DerivativesIcon color="primary" />,
                title: '1. Check NIFTY prices',
                text: 'See calls, puts and available prices in the NIFTY panel.',
              },
              {
                icon: <SearchIcon color="primary" />,
                title: '2. Study a past move',
                text: 'Open Look at past prices, choose a future and load a date range.',
              },
              {
                icon: <TrendIcon color="primary" />,
                title: '3. Review the pattern',
                text: 'Run the historical analysis and read its reasons and limitations.',
              },
            ].map((step) => (
              <Paper key={step.title} variant="outlined" sx={{ p: 2, flex: 1 }}>
                <Stack spacing={1}>
                  {step.icon}
                  <Typography component="h3" variant="subtitle1">
                    {step.title}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {step.text}
                  </Typography>
                </Stack>
              </Paper>
            ))}
          </Stack>
          <Alert severity="info">
            Past patterns are for learning, not a live buy signal. Option prices can fall even when
            NIFTY moves in the expected direction.
          </Alert>
        </Stack>
      </Card>
      <CatalogueBrowser prices={prices}>
        <OptionChainPanel onFreshness={setPrices} />
      </CatalogueBrowser>
      <CashDiscovery />
      <ReferenceMetadataCard />
    </div>
  );
}
