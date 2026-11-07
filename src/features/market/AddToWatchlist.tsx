import { useState, type MouseEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import { Button } from '@/ui';
import { ApiError } from '@/lib/apiClient';
import { useToast } from '@/lib/toast/useToast';
import { marketApi } from './api';

/**
 * Adds the current symbol to one of the user's watchlists via a dropdown.
 * Disabled with an explanatory label when the user has no watchlists yet.
 */
export function AddToWatchlist({ symbol }: { symbol: string }) {
  const { t } = useTranslation();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);

  const watchlists = useQuery({
    queryKey: ['market', 'watchlists'],
    queryFn: () => marketApi.listWatchlists(),
  });

  const addItem = useMutation({
    mutationFn: (watchlistId: string) => marketApi.addItem(watchlistId, symbol),
    onSuccess: () => {
      toast.success(t('market.addedToWatchlist', { symbol }));
      void queryClient.invalidateQueries({ queryKey: ['market', 'watchlists'] });
    },
    onError: (error) => {
      toast.error(error instanceof ApiError ? error.message : t('market.genericError'));
    },
  });

  const lists = watchlists.data?.watchlists ?? [];
  const open = (e: MouseEvent<HTMLButtonElement>) => setAnchor(e.currentTarget);
  const close = () => setAnchor(null);

  return (
    <>
      <Button
        variant="secondary"
        onClick={open}
        loading={addItem.isPending}
        disabled={lists.length === 0}
      >
        {lists.length === 0 ? t('market.noWatchlists') : t('market.addToWatchlist')}
      </Button>
      <Menu anchorEl={anchor} open={Boolean(anchor)} onClose={close}>
        {lists.map((wl) => (
          <MenuItem
            key={wl.id}
            onClick={() => {
              close();
              addItem.mutate(wl.id);
            }}
          >
            {wl.name}
          </MenuItem>
        ))}
      </Menu>
    </>
  );
}
