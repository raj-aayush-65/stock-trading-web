import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Alert from '@mui/material/Alert';
import { Badge, Button, EmptyState } from '@/ui';
import { MessageBubble } from './MessageBubble';
import { useChat } from './useChat';

/**
 * Chat-first research screen. Presentation only: it streams whatever a
 * configured AI provider returns and never fabricates market data. When no
 * provider is configured the backend emits a clear error, surfaced here.
 */
export function ChatScreen() {
  const { t } = useTranslation();
  const { messages, sending, error, send } = useChat();
  const [draft, setDraft] = useState('');
  const listEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    listEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages]);

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (sending || !draft.trim()) return;
    void send(draft);
    setDraft('');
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
          display: 'flex',
          flexDirection: 'column',
          gap: 2,
          minHeight: 360,
          flex: 1,
        }}
      >
        <Box
          component="section"
          aria-label={t('chat.conversation')}
          aria-live="polite"
          sx={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 1.5 }}
        >
          {messages.length === 0 ? (
            <EmptyState title={t('chat.emptyTitle')} description={t('chat.emptyBody')} />
          ) : (
            messages.map((m) => <MessageBubble key={m.id} message={m} />)
          )}
          <div ref={listEndRef} />
        </Box>

        {error && (
          <Alert severity={error.code === 'no_ai_provider' ? 'info' : 'error'} role="alert">
            {error.code === 'no_ai_provider' ? t('chat.noProvider') : error.message}
          </Alert>
        )}

        <Box component="form" onSubmit={onSubmit} sx={{ display: 'flex', gap: 1 }}>
          <Box
            component="textarea"
            value={draft}
            onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setDraft(e.target.value)}
            onKeyDown={(e: React.KeyboardEvent<HTMLTextAreaElement>) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                onSubmit(e);
              }
            }}
            aria-label={t('chat.inputLabel')}
            placeholder={t('chat.placeholder')}
            rows={2}
            sx={{
              flex: 1,
              resize: 'vertical',
              fontFamily: 'inherit',
              fontSize: '0.95rem',
              p: 1.25,
              borderRadius: 1,
              border: '1px solid',
              borderColor: 'divider',
              bgcolor: 'background.paper',
              color: 'text.primary',
            }}
          />
          <Stack sx={{ justifyContent: 'flex-end' }}>
            <Button type="submit" loading={sending} disabled={!draft.trim()}>
              {t('chat.send')}
            </Button>
          </Stack>
        </Box>
        <Typography variant="caption" color="text.secondary">
          {t('chat.disclaimer')}
        </Typography>
      </Box>
    </div>
  );
}
