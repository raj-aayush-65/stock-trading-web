import { tokens, useTheme } from '../theme';

export interface SkeletonProps {
  width?: number | string;
  height?: number | string;
  radius?: number;
  style?: React.CSSProperties;
}

/**
 * Shimmering placeholder block. Use these to mirror content layout while data
 * loads — the default loading state across the app (never a blank screen).
 */
export function Skeleton({ width = '100%', height = 16, radius, style }: SkeletonProps) {
  const { color } = useTheme();
  return (
    <span
      aria-hidden
      style={{
        display: 'block',
        width,
        height,
        borderRadius: radius ?? tokens.radius.sm,
        background: `linear-gradient(90deg, ${color.surface} 25%, ${color.border} 37%, ${color.surface} 63%)`,
        backgroundSize: '400% 100%',
        animation: 'st-skeleton 1.4s ease infinite',
        ...style,
      }}
    />
  );
}

/** Convenience: a stack of text-line skeletons. */
export function SkeletonText({ lines = 3 }: { lines?: number }) {
  return (
    <span style={{ display: 'flex', flexDirection: 'column', gap: tokens.space.sm }}>
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton key={i} width={i === lines - 1 ? '60%' : '100%'} />
      ))}
    </span>
  );
}
