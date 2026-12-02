import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Badge } from '@/ui';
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
      <CashDiscovery />
      <CatalogueBrowser prices={prices}>
        <OptionChainPanel onFreshness={setPrices} />
      </CatalogueBrowser>
      <ReferenceMetadataCard />
    </div>
  );
}
