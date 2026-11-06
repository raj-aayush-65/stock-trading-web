import { useToastStore, type ToastVariant } from '@/lib/toast/toastStore';
import { tokens, useTheme } from '../theme';

/**
 * Renders the global toast queue in a fixed, screen-reader-announced region.
 * Mount once near the app root; dispatch with `toast.*` or `useToast()`.
 */
export function ToastViewport() {
  const { color } = useTheme();
  const toasts = useToastStore((s) => s.toasts);
  const dismiss = useToastStore((s) => s.dismiss);

  const bg: Record<ToastVariant, string> = {
    success: color.success,
    error: color.danger,
    info: color.primary,
  };

  return (
    <div
      role="region"
      aria-live="polite"
      aria-label="Notifications"
      style={{
        position: 'fixed',
        right: tokens.space.lg,
        bottom: tokens.space.lg,
        display: 'flex',
        flexDirection: 'column',
        gap: tokens.space.sm,
        zIndex: 1000,
        maxWidth: 360,
      }}
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          role="status"
          onClick={() => dismiss(t.id)}
          style={{
            backgroundColor: bg[t.variant],
            color: '#ffffff',
            padding: `${tokens.space.sm}px ${tokens.space.md}px`,
            borderRadius: tokens.radius.md,
            fontSize: tokens.font.sm,
            cursor: 'pointer',
            boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
          }}
        >
          {t.message}
        </div>
      ))}
    </div>
  );
}
