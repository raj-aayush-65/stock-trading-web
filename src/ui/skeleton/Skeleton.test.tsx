import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { Skeleton, SkeletonText } from '.';

describe('Skeleton', () => {
  it('renders a placeholder block', () => {
    const { container } = render(<Skeleton />);
    expect(container.firstChild).toBeInTheDocument();
  });

  it('renders the requested number of text lines', () => {
    const { container } = render(<SkeletonText lines={4} />);
    // 1 wrapper span + 4 line spans
    expect(container.querySelectorAll('span').length).toBe(5);
  });
});
