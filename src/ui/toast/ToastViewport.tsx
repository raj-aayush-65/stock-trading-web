import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import { useToastStore } from '@/lib/toast/toastStore';
export function ToastViewport() {
  const toasts = useToastStore((s) => s.toasts);
  const dismiss = useToastStore((s) => s.dismiss);
  return (
    <Stack
      role="region"
      aria-live="polite"
      aria-label="Notifications"
      spacing={1}
      sx={{
        position: 'fixed',
        right: 2,
        bottom: 2,
        left: { xs: 2, sm: 'auto' },
        zIndex: 1400,
        maxWidth: 360,
      }}
    >
      {toasts.map((toast) => (
        <Alert
          key={toast.id}
          role="status"
          severity={toast.variant}
          onClose={() => dismiss(toast.id)}
        >
          {toast.message}
        </Alert>
      ))}
    </Stack>
  );
}
