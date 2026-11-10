import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Alert from '@mui/material/Alert';
import Checkbox from '@mui/material/Checkbox';
import FormControlLabel from '@mui/material/FormControlLabel';
import useMediaQuery from '@mui/material/useMediaQuery';
import { Badge, Button, EmptyState, Input, MultilineInput, Skeleton } from '@/ui';
import { useAuth } from '@/features/auth/AuthContext';
import { MessageBubble } from './MessageBubble';
import { ConversationHistory } from './ConversationHistory';
import { useChat } from './useChat';
import { quoteSymbolSchema } from './contracts';

/** Saved research conversations with explicit, read-only scanner attachments. */
export function ChatScreen() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const client = useQueryClient();
  const [params, setParams] = useSearchParams();
  const selected = params.get('conversation');
  const { messages, sending, loading, error, send, reset, loadConversation } = useChat();
  const [draft, setDraft] = useState('');
  const [attachScan, setAttachScan] = useState(false);
  const [quoteSymbol, setQuoteSymbol] = useState('');
  const [includeFilings, setIncludeFilings] = useState(false);
  const [includeIndicators, setIncludeIndicators] = useState(false);
  const normalizedSymbol = quoteSymbol.trim().toUpperCase();
  const invalidSymbol =
    Boolean(normalizedSymbol) && !quoteSymbolSchema.safeParse(normalizedSymbol).success;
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
    setAttachScan(false);
    setQuoteSymbol('');
    setIncludeIndicators(false);
    setIncludeFilings(false);
    setParams(id ? { conversation: id } : {});
    if (!id) reset();
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (sending || loading || error?.code === 'history_error' || !draft.trim() || invalidSymbol)
      return;
    const content = draft;
    setDraft('');
    void send(
      content,
      attachScan,
      normalizedSymbol || undefined,
      includeIndicators,
      includeFilings,
    ).then((id) => {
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
          <FormControlLabel
            control={
              <Checkbox
                checked={attachScan}
                onChange={(event) => setAttachScan(event.target.checked)}
                disabled={sending || loading || Boolean(normalizedSymbol)}
              />
            }
            label={t('chat.attachScan')}
          />
          <Typography variant="caption" color="text.secondary">
            {t('chat.attachScanHint')}
          </Typography>
          <Input
            label={t('chat.quoteSymbol')}
            value={quoteSymbol}
            onChange={(event) => setQuoteSymbol(event.target.value)}
            disabled={sending || loading || attachScan}
            error={invalidSymbol ? t('chat.invalidSymbol') : undefined}
            maxLength={20}
            placeholder="SNDK"
          />
          <Typography variant="caption" color="text.secondary">
            {t('chat.quoteHint')}
          </Typography>
          <FormControlLabel
            control={
              <Checkbox
                checked={includeIndicators}
                onChange={(event) => setIncludeIndicators(event.target.checked)}
                disabled={sending || loading || attachScan || !normalizedSymbol || invalidSymbol}
              />
            }
            label={t('chat.includeIndicators')}
          />
          <Typography variant="caption" color="text.secondary">
            {t('chat.indicatorHint')}
          </Typography>
          <FormControlLabel
            control={
              <Checkbox
                checked={includeFilings}
                onChange={(event) => setIncludeFilings(event.target.checked)}
                disabled={sending || loading || attachScan || !normalizedSymbol || invalidSymbol}
              />
            }
            label={t('chat.includeFilings')}
          />
          <Typography variant="caption" color="text.secondary">
            {t('chat.filingsHint')}
          </Typography>
          {sending && normalizedSymbol && <Skeleton height={48} />}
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
              disabled={
                loading || !draft.trim() || invalidSymbol || error?.code === 'history_error'
              }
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
