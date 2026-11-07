import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemText from '@mui/material/ListItemText';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { Badge, Button, Card, EmptyState, IconButton, Input, Skeleton } from '@/ui';
import { DeleteIcon } from '@/ui/icons';
import { ApiError } from '@/lib/apiClient';
import { useToast } from '@/lib/toast/useToast';
import { marketApi } from './api';

/** Manage watchlists: create, delete, view items, remove items. */
export function WatchlistsScreen() {
  const { t } = useTranslation();
  const toast = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [name, setName] = useState('');

  const lists = useQuery({
    queryKey: ['market', 'watchlists'],
    queryFn: () => marketApi.listWatchlists(),
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['market', 'watchlists'] });

  const create = useMutation({
    mutationFn: (newName: string) => marketApi.createWatchlist(newName),
    onSuccess: () => {
      setName('');
      toast.success(t('market.watchlistCreated'));
      void invalidate();
    },
    onError: (e) => toast.error(e instanceof ApiError ? e.message : t('market.genericError')),
  });

  const remove = useMutation({
    mutationFn: (id: string) => marketApi.deleteWatchlist(id),
    onSuccess: () => void invalidate(),
    onError: (e) => toast.error(e instanceof ApiError ? e.message : t('market.genericError')),
  });

  const onCreate = (event: FormEvent) => {
    event.preventDefault();
    if (name.trim()) create.mutate(name.trim());
  };

  return (
    <div className="workspace">
      <section className="workspace-heading">
        <div>
          <p className="eyebrow">{t('market.eyebrow')}</p>
          <h1>{t('market.watchlistsTitle')}</h1>
          <p className="muted">{t('market.watchlistsIntro')}</p>
        </div>
        <Badge>{t('market.usStocksEtfs')}</Badge>
      </section>

      <Card>
        <Box component="form" onSubmit={onCreate} sx={{ display: 'flex', gap: 1 }}>
          <Box sx={{ flex: 1 }}>
            <Input
              label={t('market.newWatchlistLabel')}
              placeholder={t('market.newWatchlistPlaceholder')}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </Box>
          <Stack sx={{ justifyContent: 'flex-start' }}>
            <Button type="submit" loading={create.isPending} disabled={!name.trim()}>
              {t('market.createWatchlist')}
            </Button>
          </Stack>
        </Box>
      </Card>

      {lists.isLoading ? (
        <Skeleton height={120} />
      ) : lists.isError ? (
        <Alert severity="error">
          {lists.error instanceof ApiError ? lists.error.message : t('market.genericError')}
        </Alert>
      ) : (lists.data?.watchlists.length ?? 0) === 0 ? (
        <Card>
          <EmptyState
            title={t('market.noWatchlistsTitle')}
            description={t('market.noWatchlistsBody')}
          />
        </Card>
      ) : (
        <Stack spacing={2}>
          {lists.data?.watchlists.map((wl) => (
            <WatchlistCard
              key={wl.id}
              id={wl.id}
              name={wl.name}
              itemCount={wl.itemCount}
              onOpenSymbol={(symbol) => navigate(`/market/${encodeURIComponent(symbol)}`)}
              onDelete={() => remove.mutate(wl.id)}
            />
          ))}
        </Stack>
      )}
    </div>
  );
}

function WatchlistCard({
  id,
  name,
  itemCount,
  onOpenSymbol,
  onDelete,
}: {
  id: string;
  name: string;
  itemCount: number;
  onOpenSymbol: (symbol: string) => void;
  onDelete: () => void;
}) {
  const { t } = useTranslation();
  const toast = useToast();
  const queryClient = useQueryClient();

  const detail = useQuery({
    queryKey: ['market', 'watchlist', id],
    queryFn: () => marketApi.getWatchlist(id),
  });

  const removeItem = useMutation({
    mutationFn: (itemId: string) => marketApi.removeItem(id, itemId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['market', 'watchlist', id] });
      void queryClient.invalidateQueries({ queryKey: ['market', 'watchlists'] });
    },
    onError: (e) => toast.error(e instanceof ApiError ? e.message : t('market.genericError')),
  });

  return (
    <Card aria-label={name}>
      <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
        <Typography component="h2" variant="h6">
          {name}
        </Typography>
        <Button variant="secondary" onClick={onDelete}>
          {t('market.deleteWatchlist')}
        </Button>
      </Stack>
      {itemCount === 0 ? (
        <Typography variant="body2" color="text.secondary">
          {t('market.watchlistEmpty')}
        </Typography>
      ) : detail.isLoading ? (
        <Skeleton height={44} />
      ) : (
        <List disablePadding>
          {detail.data?.items.map((item) => (
            <ListItem
              key={item.id}
              disablePadding
              secondaryAction={
                <IconButton
                  aria-label={t('market.removeItem')}
                  onClick={() => removeItem.mutate(item.id)}
                >
                  <DeleteIcon fontSize="small" />
                </IconButton>
              }
            >
              <ListItemButton onClick={() => onOpenSymbol(item.symbol)}>
                <ListItemText primary={item.symbol} secondary={item.name ?? undefined} />
              </ListItemButton>
            </ListItem>
          ))}
        </List>
      )}
    </Card>
  );
}
