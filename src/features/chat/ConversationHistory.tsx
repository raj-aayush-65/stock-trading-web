import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemText from '@mui/material/ListItemText';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import Typography from '@mui/material/Typography';
import { Button, Card, EmptyState, IconButton, Skeleton } from '@/ui';
import { ChatIcon, DeleteIcon } from '@/ui/icons';
import { chatApi } from './api';

export function ConversationHistory({
  userId,
  selected,
  disabled,
  onSelect,
  onNew,
}: {
  userId: string;
  selected: string | null;
  disabled: boolean;
  onSelect: (id: string) => void;
  onNew: () => void;
}) {
  const { t } = useTranslation();
  const client = useQueryClient();
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);
  const queryKey = ['chat', 'conversations', userId];
  const history = useQuery({ queryKey, queryFn: chatApi.listConversations });
  const remove = useMutation({
    mutationFn: chatApi.deleteConversation,
    onSuccess: (_, id) => {
      setPendingDelete(null);
      if (id === selected) onNew();
      void client.invalidateQueries({ queryKey });
    },
  });

  return (
    <Card>
      <Stack spacing={2}>
        <Typography component="h2" variant="h6">
          {t('chat.historyTitle')}
        </Typography>
        <Button onClick={onNew} disabled={disabled || remove.isPending}>
          <ChatIcon fontSize="small" sx={{ mr: 1 }} />
          {t('chat.newConversation')}
        </Button>
        {history.isPending ? <Skeleton height={120} /> : null}
        {history.isError ? (
          <Alert
            severity="error"
            action={
              <Button variant="secondary" onClick={() => void history.refetch()}>
                {t('chat.retry')}
              </Button>
            }
          >
            {t('chat.historyError')}
          </Alert>
        ) : null}
        {history.data?.conversations.length === 0 ? (
          <EmptyState title={t('chat.noHistory')} description={t('chat.noHistoryBody')} />
        ) : null}
        <List
          disablePadding
          aria-label={t('chat.historyTitle')}
          sx={{ maxHeight: { xs: 240, md: 480 }, overflowY: 'auto' }}
        >
          {history.data?.conversations.map((item) => (
            <ListItem
              key={item.id}
              disablePadding
              secondaryAction={
                <IconButton
                  aria-label={t('chat.deleteNamed', { title: item.title })}
                  disabled={disabled || remove.isPending}
                  onClick={() => {
                    remove.reset();
                    setPendingDelete(item.id);
                  }}
                >
                  <DeleteIcon fontSize="small" />
                </IconButton>
              }
            >
              <ListItemButton
                selected={selected === item.id}
                disabled={disabled || remove.isPending}
                onClick={() => onSelect(item.id)}
              >
                <ListItemText primary={item.title} slotProps={{ primary: { noWrap: true } }} />
              </ListItemButton>
            </ListItem>
          ))}
        </List>
      </Stack>
      <Dialog
        open={pendingDelete !== null}
        onClose={() => {
          if (!remove.isPending) setPendingDelete(null);
        }}
        aria-labelledby="delete-chat-title"
      >
        <DialogTitle id="delete-chat-title">{t('chat.deleteTitle')}</DialogTitle>
        <DialogContent>
          <Typography>{t('chat.deleteBody')}</Typography>
          {remove.isError ? <Alert severity="error">{t('chat.deleteError')}</Alert> : null}
        </DialogContent>
        <DialogActions>
          <Button
            variant="secondary"
            disabled={remove.isPending}
            onClick={() => setPendingDelete(null)}
          >
            {t('chat.cancel')}
          </Button>
          <Button
            loading={remove.isPending}
            onClick={() => {
              if (pendingDelete) remove.mutate(pendingDelete);
            }}
          >
            {t('chat.deleteConfirm')}
          </Button>
        </DialogActions>
      </Dialog>
    </Card>
  );
}
