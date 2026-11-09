import Typography from '@mui/material/Typography';
import Stack from '@mui/material/Stack';
import { useTranslation } from 'react-i18next';
import type { z } from 'zod';
import type { quoteSchema } from './contracts';

export function QuotePrice({ quote }: { quote: z.infer<typeof quoteSchema> }) {
  const { t } = useTranslation();
  return (
    <Stack spacing={0.5}>
      <Typography variant="h4">{quote.price ? `$${quote.price}` : t('market.noPrice')}</Typography>
      <Typography variant="caption" color="text.secondary">
        {t(`market.priceKind_${quote.priceKind ?? 'unknown'}`)}
      </Typography>
    </Stack>
  );
}
