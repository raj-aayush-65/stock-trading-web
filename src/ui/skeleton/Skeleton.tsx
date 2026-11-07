import MuiSkeleton from '@mui/material/Skeleton';
import { tokens } from '../theme';
export interface SkeletonProps {
  width?: number | string;
  height?: number | string;
  radius?: number;
  style?: React.CSSProperties;
}
export function Skeleton({
  width = '100%',
  height = 16,
  radius = tokens.radius.sm,
  style,
}: SkeletonProps) {
  return (
    <MuiSkeleton
      aria-hidden
      variant="rectangular"
      animation="wave"
      width={width}
      height={height}
      style={{ borderRadius: radius, ...style }}
    />
  );
}
export function SkeletonText({ lines = 3 }: { lines?: number }) {
  return (
    <span style={{ display: 'flex', flexDirection: 'column', gap: tokens.space.sm }}>
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton key={i} width={i === lines - 1 ? '60%' : '100%'} />
      ))}
    </span>
  );
}
