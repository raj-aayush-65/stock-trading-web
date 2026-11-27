import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Accordion from '@mui/material/Accordion';
import AccordionSummary from '@mui/material/AccordionSummary';
import AccordionDetails from '@mui/material/AccordionDetails';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { useTranslation } from 'react-i18next';
import { MarkdownContent } from './MarkdownContent';
import type { ChatMessageView } from './useChat';

const EARLY_END_NOTICE =
  '\n\n---\n\n**This reply ended early.** Send "Please continue where you stopped" to pick up from here.';

/** One chat turn. User turns align right; assistant turns left with a provider tag. */
export function MessageBubble({ message }: { message: ChatMessageView }) {
  const { t } = useTranslation();
  const isUser = message.role === 'user';
  const quoteMarker = '\n\n--- Attached quote snapshot ---\n';
  const isQuote = message.content.includes(quoteMarker);
  const marker = isQuote ? quoteMarker : '\n\n--- Attached scanner snapshot ---\n';
  const split = isUser ? message.content.indexOf(marker) : -1;
  const content = split < 0 ? message.content : message.content.slice(0, split);
  const endedEarly = !isUser && content.endsWith(EARLY_END_NOTICE);
  const evidence = split < 0 ? null : message.content.slice(split + marker.length);
  return (
    <Box
      sx={{
        display: 'flex',
        justifyContent: isUser ? 'flex-end' : 'flex-start',
      }}
    >
      <Box
        sx={{
          maxWidth: '80%',
          px: 1.75,
          py: 1.25,
          borderRadius: 2,
          bgcolor: isUser ? 'primary.main' : 'action.hover',
          color: isUser ? 'primary.contrastText' : 'text.primary',
        }}
      >
        {isUser ? (
          <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
            {content}
          </Typography>
        ) : (
          <MarkdownContent
            source={endedEarly ? content.slice(0, -EARLY_END_NOTICE.length) : content}
          />
        )}
        {endedEarly && (
          <Alert severity="warning" sx={{ mt: 1 }}>
            {t('chat.endedEarly')}
          </Alert>
        )}
        {message.streaming && (
          <Box component="span" aria-hidden sx={{ opacity: 0.5 }}>
            {' ▍'}
          </Box>
        )}
        {evidence && (
          <Accordion sx={{ mt: 1, minWidth: 0 }}>
            <AccordionSummary expandIcon={<ExpandMoreIcon />}>
              {t(isQuote ? 'chat.quoteSnapshot' : 'chat.snapshot')}
            </AccordionSummary>
            <AccordionDetails sx={{ maxHeight: 280, overflow: 'auto' }}>
              <Typography
                variant="caption"
                sx={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}
              >
                {evidence}
              </Typography>
            </AccordionDetails>
          </Accordion>
        )}
        {!isUser && message.provider && !message.streaming && (
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
            {t('chat.viaProvider', { provider: message.provider })}
          </Typography>
        )}
      </Box>
    </Box>
  );
}
