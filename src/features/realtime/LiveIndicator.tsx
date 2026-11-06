import { useTranslation } from 'react-i18next';
import { tokens, useTheme } from '@/ui';
import { useHeartbeat, type ConnectionStatus } from './useHeartbeat';

/**
 * Small badge showing the realtime socket status. Mounted post-login so you can
 * see the heartbeat connection is live.
 */
export function LiveIndicator({ enabled = true }: { enabled?: boolean }) {
  const { status } = useHeartbeat(enabled);
  const { t } = useTranslation();
  const { color } = useTheme();
  const label = t(`connection.${status}`);
  const dotColor: Record<ConnectionStatus, string> = {
    live: color.success,
    connecting: '#d97706',
    offline: '#94a3b8',
  };
  const dot = dotColor[status];

  return (
    <span
      role="status"
      aria-label={label}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: tokens.space.xs,
        fontSize: tokens.font.sm,
        color: color.textMuted,
      }}
    >
      <span
        aria-hidden
        style={{ width: 8, height: 8, borderRadius: tokens.radius.pill, backgroundColor: dot }}
      />
      {label}
    </span>
  );
}
