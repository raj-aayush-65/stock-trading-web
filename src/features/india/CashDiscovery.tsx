import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import Alert from '@mui/material/Alert';
import Link from '@mui/material/Link';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { Button, Card, Input, SkeletonText } from '@/ui';
import { formatIndiaTimestamp } from './format';
import { searchDiscovery, type DiscoveryExchange, type DiscoverySource } from './discovery';

export function CashDiscovery() {
  const [source, setSource] = useState<DiscoverySource>('equity');
  const [exchange, setExchange] = useState<DiscoveryExchange>('NSE');
  const [query, setQuery] = useState('');
  const search = useMutation({
    mutationFn: () => searchDiscovery(source, exchange, query.trim()),
  });
  const result = search.data;
  return (
    <Card>
      <Stack spacing={2}>
        <Typography component="h2" id="india-cash-title" variant="h6">
          Find cash instruments and indices
        </Typography>
        <Typography variant="body2">
          Find a stock or index by name or symbol in the provider's list. Results show identity
          details only, not stock prices, buy signals or proof you can trade. Provider coverage,
          account access and data-use rights are unverified.
        </Typography>
        <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
          <TextField
            select
            label="Market"
            value={source}
            disabled={search.isPending}
            onChange={(event) => {
              setSource(event.target.value as DiscoverySource);
              search.reset();
            }}
          >
            <MenuItem value="equity">Cash instruments</MenuItem>
            <MenuItem value="index">Indices</MenuItem>
          </TextField>
          <TextField
            select
            label="Exchange"
            value={exchange}
            disabled={search.isPending}
            onChange={(event) => {
              setExchange(event.target.value as DiscoveryExchange);
              search.reset();
            }}
          >
            <MenuItem value="NSE">NSE</MenuItem>
            <MenuItem value="BSE">BSE</MenuItem>
          </TextField>
          <Input
            label="Symbol or index name"
            value={query}
            maxLength={60}
            disabled={search.isPending}
            onChange={(event) => {
              setQuery(event.target.value);
              search.reset();
            }}
          />
          <Button
            disabled={query.trim().length < 2 || search.isPending}
            loading={search.isPending}
            onClick={() => search.mutate()}
          >
            Search instruments
          </Button>
        </Stack>
        {search.isPending && <SkeletonText lines={3} />}
        {search.isError && <Alert severity="error">{search.error.message}</Alert>}
        {result && (
          <>
            <Typography variant="body2">
              {result.exchange} {result.source === 'index' ? 'indices' : 'cash instruments'}:{' '}
              {result.matches} matches for “{result.query}”. Retrieved{' '}
              {formatIndiaTimestamp(result.retrievedAt)}.{' '}
              <Link href={result.sourceUrl} target="_blank" rel="noopener noreferrer">
                Data source
              </Link>
            </Typography>
            {result.truncated && (
              <Alert severity="warning">
                Showing the first 100 matches. Use a more specific search.
              </Alert>
            )}
            {result.rejectedRows > 0 && (
              <Alert severity="warning">
                {result.rejectedRows} provider rows could not be read; results may be incomplete.
              </Alert>
            )}
            {result.items.length === 0 ? (
              <Alert severity="info">
                No matching rows were returned. This does not prove an instrument is unlisted.
              </Alert>
            ) : (
              <TableContainer>
                <Table size="small" aria-label="Instrument search results">
                  <TableHead>
                    <TableRow>
                      <TableCell>Symbol / index</TableCell>
                      <TableCell>Name</TableCell>
                      <TableCell>Type</TableCell>
                      <TableCell>Segment</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {result.items.map((item, index) => (
                      <TableRow key={`${item.exchange}:${item.providerId}:${item.symbol}:${index}`}>
                        <TableCell>{item.symbol}</TableCell>
                        <TableCell>{item.name}</TableCell>
                        <TableCell>{item.instrumentType}</TableCell>
                        <TableCell>{item.segment}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </>
        )}
      </Stack>
    </Card>
  );
}
