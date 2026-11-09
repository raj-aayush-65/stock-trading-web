import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Alert from '@mui/material/Alert';
import useMediaQuery from '@mui/material/useMediaQuery';
import { Badge, Button, EmptyState, MultilineInput, Skeleton } from '@/ui';
import { useAuth } from '@/features/auth/AuthContext';
import { MessageBubble } from './MessageBubble';
import { ConversationHistory } from './ConversationHistory';
import { useChat } from './useChat';

/** Saved research conversations; market tools are a separate upcoming slice. */
export function ChatScreen() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const client = useQueryClient();
  const [params, setParams] = useSearchParams();
  const selected = params.get('conversation');
  const { messages, sending, loading, error, send, reset, loadConversation } = useChat();
  const [draft, setDraft] = useState('');
  const listEndRef = useRef<HTMLDivElement>(null);
  const reduceMotion = useMediaQuery('(prefers-reduced-motion: reduce)');

  useEffect(() => {
    if (selected) void loadConversation(selected);
    else reset();
  }, [selected, loadConversation, reset]);

  useEffect(() => {
    listEndRef.current?.scrollIntoView?.({
      behavior: reduceMotion ? 'instant' : 'smooth',
      block: 'end',
    });
  }, [messages, reduceMotion]);

  const select = (id: string | null) => {
    setDraft('');
    setParams(id ? { conversation: id } : {});
    if (!id) reset();
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (sending || loading || error?.code === 'history_error' || !draft.trim()) return;
    const content = draft;
    setDraft('');
    void send(content).then((id) => {
      void client.invalidateQueries({ queryKey: ['chat', 'conversations', user?.id] });
      if (id && id !== selected) setParams({ conversation: id }, { replace: true });
    });
  };

  return (
    <div className="workspace">
      <section className="workspace-heading">
        <div>
          <p className="eyebrow">{t('chat.eyebrow')}</p>
          <h1>{t('chat.title')}</h1>
          <p className="muted">{t('chat.intro')}</p>
        </div>
        <Badge>{t('chat.beta')}</Badge>
      </section>
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: 'minmax(0, 1fr) minmax(0, 2fr)' },
          gap: 3,
        }}
      >
        {user && (
          <ConversationHistory
            userId={user.id}
            selected={selected}
            disabled={sending}
            onSelect={select}
            onNew={() => select(null)}
          />
        )}
        <Stack spacing={2} sx={{ minWidth: 0 }}>
          <Box
            component="section"
            aria-label={t('chat.conversation')}
            aria-live="polite"
            aria-busy={loading}
            sx={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 1.5 }}
          >
            {loading ? (
              <Skeleton height={160} />
            ) : messages.length === 0 ? (
              <EmptyState title={t('chat.emptyTitle')} description={t('chat.emptyBody')} />
            ) : (
              messages.map((m) => <MessageBubble key={m.id} message={m} />)
            )}
            <div ref={listEndRef} />
          </Box>
          {error && (
            <Alert
              severity={error.code === 'no_ai_provider' ? 'info' : 'error'}
              role="alert"
              action={
                error.code === 'history_error' && selected ? (
                  <Button variant="secondary" onClick={() => void loadConversation(selected)}>
                    {t('chat.retry')}
                  </Button>
                ) : undefined
              }
            >
              {error.code === 'no_ai_provider' ? t('chat.noProvider') : error.message}
            </Alert>
          )}
          <Box
            component="form"
            onSubmit={onSubmit}
            sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, gap: 1 }}
          >
            <MultilineInput
              label={t('chat.inputLabel')}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              disabled={loading || sending || error?.code === 'history_error'}
              placeholder={t('chat.placeholder')}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  onSubmit(e);
                }
              }}
            />
            <Button
              type="submit"
              loading={sending}
              disabled={loading || !draft.trim() || error?.code === 'history_error'}
            >
              {t('chat.send')}
            </Button>
          </Box>
          <Typography variant="caption" color="text.secondary">
            {t('chat.disclaimer')}
          </Typography>
        </Stack>
      </Box>
    </div>
  );
}
