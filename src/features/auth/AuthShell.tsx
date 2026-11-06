import type { ReactNode } from 'react';
import { ThemeToggle, tokens, useTheme } from '@/ui';

/** Shared chrome for the auth screens: centered card, title, theme toggle. */
export function AuthShell({ title, children }: { title: string; children: ReactNode }) {
  const { color } = useTheme();
  return (
    <main
      style={{
        fontFamily: 'system-ui, sans-serif',
        padding: tokens.space.xl,
        maxWidth: 420,
        margin: '0 auto',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: tokens.space.lg,
        }}
      >
        <h1 style={{ fontSize: tokens.font.xl, margin: 0, color: color.text }}>{title}</h1>
        <ThemeToggle />
      </div>
      {children}
    </main>
  );
}
