import type { ReactNode } from 'react';
import { Badge, Card, ThemeToggle, useTheme } from '@/ui';
import { TrendIcon } from '@/ui/icons';
import { themeVariables } from '@/ui/theme/theme';
export function AuthShell({ title, children }: { title: string; children: ReactNode }) {
  const theme = useTheme();
  return (
    <main className="auth-page" style={themeVariables(theme)}>
      <div className="auth-topbar">
        <span className="header-brand">
          <span className="brand-mark" aria-hidden="true">
            <TrendIcon />
          </span>
          <strong>Stock Trading</strong>
        </span>
        <ThemeToggle />
      </div>
      <div className="auth-layout">
        <section className="auth-intro">
          <p className="eyebrow">YOUR PERSONAL MARKET WORKSPACE</p>
          <h2>
            Perspective before
            <br />
            <span className="accent-text">your next move.</span>
          </h2>
          <p className="muted">
            A focused space for your US stock and ETF research. Built around a more considered
            trading routine.
          </p>
          <Badge>Private. Focused. Yours.</Badge>
        </section>
        <Card className="auth-card" aria-labelledby="auth-title">
          <p className="eyebrow">WELCOME TO YOUR WORKSPACE</p>
          <h1 id="auth-title">{title}</h1>
          {children}
        </Card>
      </div>
    </main>
  );
}
