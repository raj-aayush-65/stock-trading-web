import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Badge, Button, Card, SkeletonText } from '@/ui';
import { indiaApi } from './api';

export function ReferenceMetadataCard() {
  const { t } = useTranslation();
  const query = useQuery({
    queryKey: ['india', 'reference-metadata'],
    queryFn: indiaApi.referenceMetadata,
    staleTime: 60_000,
  });
  const data = query.data;
  return (
    <Card aria-labelledby="india-reference-title">
      <Stack spacing={1.5}>
        <Typography component="h2" id="india-reference-title" variant="h6">
          {t('india.referenceTitle')}
        </Typography>
        <Typography color="text.secondary" variant="body2">
          {t('india.referenceIntro')}
        </Typography>
        {query.isPending && (
          <div aria-label={t('india.referenceLoading')}>
            <SkeletonText lines={4} />
          </div>
        )}
        {query.isError && (
          <Alert
            severity="warning"
            action={<Button onClick={() => void query.refetch()}>{t('common.retry')}</Button>}
          >
            {t('india.referenceError')}
          </Alert>
        )}
        {data && (
          <>
            <Typography variant="body2">
              {t(`india.referenceDoc_${data.documentStatus}`)}
              {data.documentVersion ? ` (${data.documentVersion})` : ''}
            </Typography>
            <Stack component="ul" spacing={1} sx={{ m: 0, p: 0, listStyle: 'none' }}>
              {data.categories.map((category) => (
                <li key={category.name}>
                  <Stack
                    direction="row"
                    spacing={1}
                    useFlexGap
                    sx={{ alignItems: 'center', flexWrap: 'wrap' }}
                  >
                    <Typography component="span" variant="subtitle2">
                      {t(`india.referenceCat_${category.name}`)}
                    </Typography>
                    <Badge>{t(`india.referenceState_${category.state}`)}</Badge>
                  </Stack>
                  <Typography color="text.secondary" variant="body2">
                    {category.detail}
                  </Typography>
                </li>
              ))}
            </Stack>
            {data.lotSizeCheck && data.lotSizeCheck.mismatches.length > 0 && (
              <Alert severity="warning">
                <Typography variant="body2">{t('india.lotMismatch')}</Typography>
                {data.lotSizeCheck.mismatches.slice(0, 5).map((item) => (
                  <Typography variant="body2" key={item.tradingSymbol}>
                    {item.tradingSymbol}: {item.catalogueLotSize} vs {item.sourcedLotSize} (
                    {item.contractMonth})
                  </Typography>
                ))}
              </Alert>
            )}
            {data.warnings.map((warning) => (
              <Typography color="text.secondary" variant="caption" key={warning}>
                {warning}
              </Typography>
            ))}
          </>
        )}
      </Stack>
    </Card>
  );
}
