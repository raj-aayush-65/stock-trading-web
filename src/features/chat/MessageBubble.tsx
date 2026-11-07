import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { useTranslation } from 'react-i18next';
import type { ChatMessageView } from './useChat';

/** One chat turn. User turns align right; assistant turns left with a provider tag. */
export function MessageBubble({ message }: { message: ChatMessageView }) {
  const { t } = useTranslation();
  const isUser = message.role === 'user';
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
        <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
          {message.content}
          {message.streaming && (
            <Box component="span" aria-hidden sx={{ opacity: 0.5 }}>
              {' ▍'}
            </Box>
          )}
        </Typography>
        {!isUser && message.provider && !message.streaming && (
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
            {t('chat.viaProvider', { provider: message.provider })}
          </Typography>
        )}
      </Box>
    </Box>
  );
}
