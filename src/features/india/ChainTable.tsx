import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';
import { useTranslation } from 'react-i18next';
import { Badge } from '@/ui';
import { formatStrike } from './format';
import { num, signed } from './priceFormat';
import type { ChainLeg, ChainView } from './prices';

function Flags({ leg }: { leg: ChainLeg }) {
  const { t } = useTranslation();
  if (!leg.flags.length && leg.contractId) return null;
  return (
    <Stack direction="row" spacing={0.5} useFlexGap sx={{ flexWrap: 'wrap', mt: 0.5 }}>
      {leg.flags.map((flag) => (
        <Badge key={flag}>{t(`india.flag_${flag}`)}</Badge>
      ))}
      {!leg.contractId && <Badge>{t('india.flag_notListed')}</Badge>}
    </Stack>
  );
}

const SIDE = ['oi', 'oiChange', 'volume', 'iv', 'delta', 'bid', 'ask', 'last'] as const;

function cells(leg: ChainLeg | null | undefined, reverse: boolean) {
  const values: Record<(typeof SIDE)[number], string> = {
    oi: num(leg?.oi),
    oiChange: signed(leg?.oiChange),
    volume: num(leg?.volume),
    iv: num(leg?.ivPercent),
    delta: num(leg?.greeks?.delta),
    bid: num(leg?.bid),
    ask: num(leg?.ask),
    last: num(leg?.lastPrice),
  };
  const order = reverse ? [...SIDE].reverse() : [...SIDE];
  return order.map((key) => (
    <TableCell key={key} align="right">
      {values[key]}
      {key === 'last' && leg && <Flags leg={leg} />}
    </TableCell>
  ));
}

export function ChainTable({ chain }: { chain: ChainView }) {
  const { t } = useTranslation();
  const heads = SIDE.map((key) => t(`india.chainCol_${key}`));
  const atm = chain.underlyingLastPrice ? Number(chain.underlyingLastPrice) : null;
  const nearest =
    atm === null
      ? null
      : chain.rows.reduce<string | null>((best, row) => {
          if (best === null) return row.strike;
          return Math.abs(Number(row.strike) - atm) < Math.abs(Number(best) - atm)
            ? row.strike
            : best;
        }, null);
  return (
    <TableContainer sx={{ maxWidth: '100%', overflowX: 'auto' }}>
      <Table size="small" aria-label={t('india.chainTitle')}>
        <TableHead>
          <TableRow>
            <TableCell colSpan={SIDE.length} align="center">
              {t('india.calls')}
            </TableCell>
            <TableCell align="center">{t('india.strikeShort')}</TableCell>
            <TableCell colSpan={SIDE.length} align="center">
              {t('india.puts')}
            </TableCell>
          </TableRow>
          <TableRow>
            {heads.map((head) => (
              <TableCell key={`c-${head}`} align="right">
                {head}
              </TableCell>
            ))}
            <TableCell align="center">₹</TableCell>
            {[...heads].reverse().map((head) => (
              <TableCell key={`p-${head}`} align="right">
                {head}
              </TableCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          {chain.rows.map((row) => (
            <TableRow key={row.strike} selected={row.strike === nearest}>
              {cells(row.call, false)}
              <TableCell component="th" scope="row" align="center">
                <Typography variant="body2" sx={{ fontWeight: 700 }}>
                  {formatStrike(row.strike)}
                </Typography>
                {row.strike === nearest && (
                  <Typography variant="caption" color="text.secondary">
                    {t('india.nearestStrike')}
                  </Typography>
                )}
              </TableCell>
              {cells(row.put, true)}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
