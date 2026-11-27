import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import Alert from '@mui/material/Alert';
import Link from '@mui/material/Link';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemText from '@mui/material/ListItemText';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { Button, Card, Skeleton } from '@/ui';
import { FilingIcon } from '@/ui/icons';
import { newsApi } from './api';
import { classifyFilingsError, isSecUrl } from './filings';

/** SEC filings (primary source) plus an explicit news-provider state. */
export function FilingsPanel({ symbol }: { symbol: string }) {
  const { t } = useTranslation();
  const filings = useQuery({
    queryKey: ['news', 'filings', symbol],
    queryFn: () => newsApi.filings(symbol),
    enabled: symbol.length > 0,
    retry: false,
  });
  const news = useQuery({
    queryKey: ['news', 'headlines', symbol],
    queryFn: () => newsApi.news(symbol),
    enabled: symbol.length > 0,
    retry: false,
  });

  const failure = filings.isError ? classifyFilingsError(filings.error) : null;

  return (
    <Card>
      <Stack spacing={2}>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
          <FilingIcon color="primary" />
          <Typography component="h2" variant="h6">
            {t('filings.title')}
          </Typography>
        </Stack>
        <Typography variant="body2" color="text.secondary">
          {t('filings.intro')}
        </Typography>

        {filings.isPending ? (
          <Skeleton height={120} />
        ) : failure === 'not_configured' ? (
          <Alert severity="info">{t('filings.notConfigured')}</Alert>
        ) : failure === 'not_found' ? (
          <Alert severity="info">{t('filings.notFound')}</Alert>
        ) : failure ? (
          <Alert
            severity="error"
            action={
              <Button variant="secondary" onClick={() => void filings.refetch()}>
                {t('filings.retry')}
              </Button>
            }
          >
            {t('filings.error')}
          </Alert>
        ) : filings.data && filings.data.filings.length === 0 ? (
          <Alert severity="info">{t('filings.empty')}</Alert>
        ) : filings.data ? (
          <>
            <List disablePadding>
              {filings.data.filings.map((filing) => (
                <ListItem key={filing.accessionNumber} disableGutters>
                  <ListItemText
                    primary={`${filing.form} · ${filing.reportsResults ? 'Reported results · ' : ''}${filing.description}`}
                    secondary={
                      <>
                        {filing.filingDate
                          ? t('filings.filed', {
                              date: new Date(filing.filingDate).toLocaleDateString(),
                            })
                          : null}{' '}
                        {isSecUrl(filing.documentUrl) ? (
                          <Link href={filing.documentUrl} target="_blank" rel="noopener noreferrer">
                            {t('filings.open')}
                          </Link>
                        ) : null}
                      </>
                    }
                  />
                </ListItem>
              ))}
            </List>
            <Typography variant="caption" color="text.secondary">
              {t('filings.retrieved', {
                time: new Date(filings.data.retrievedAt).toLocaleString(),
                source: filings.data.source,
              })}
            </Typography>
            {filings.data.warnings.map((w, i) => (
              <Typography key={i} variant="caption" color="text.secondary">
                {w}
              </Typography>
            ))}
          </>
        ) : null}

        {news.data && !news.data.configured ? (
          <Typography variant="caption" color="text.secondary">
            {t('filings.newsUnconfigured')}
          </Typography>
        ) : null}
        {news.isPending && <Skeleton height={50} aria-label="Loading headlines" />}
        {news.isError && (
          <Alert
            severity="warning"
            action={<Button onClick={() => void news.refetch()}>Retry</Button>}
          >
            Could not load headlines from your news feed.
          </Alert>
        )}
        {news.data?.configured && news.data.items.length === 0 && (
          <Typography variant="body2">
            No matching headlines were returned for the past week.
          </Typography>
        )}
        {news.data?.configured && news.data.items.length > 0 ? (
          <List disablePadding aria-label={t('filings.newsTitle')}>
            {news.data.items.map((item, index) => (
              <ListItem key={item.headline + index} disableGutters>
                <ListItemText
                  primary={
                    item.url?.startsWith('https://') ? (
                      <Link href={item.url} target="_blank" rel="noopener noreferrer">
                        {item.headline}
                      </Link>
                    ) : (
                      item.headline
                    )
                  }
                  secondary={[
                    item.source,
                    item.publishedAt && new Date(item.publishedAt).toLocaleString(),
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                />
              </ListItem>
            ))}
          </List>
        ) : null}
      </Stack>
    </Card>
  );
}
