import { useTranslation } from 'react-i18next';
import { Badge } from '@/ui';
import { CatalogueBrowser } from './CatalogueBrowser';
import { ReferenceMetadataCard } from './ReferenceMetadataCard';
import { SessionStatusCard } from './SessionStatusCard';

export function IndiaFoCatalogueScreen() {
  const { t } = useTranslation();
  return (
    <div className="workspace">
      <section className="workspace-heading">
        <div>
          <p className="eyebrow">{t('india.eyebrow')}</p>
          <h1>{t('india.title')}</h1>
          <p className="muted">{t('india.intro')}</p>
        </div>
        <Badge>{t('india.readOnly')}</Badge>
      </section>
      <SessionStatusCard />
      <ReferenceMetadataCard />
      <CatalogueBrowser />
    </div>
  );
}
