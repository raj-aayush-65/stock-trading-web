import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { I18nextProvider } from 'react-i18next';
import i18n from '@/i18n';
import { MessageBubble } from './MessageBubble';

function renderBubble(message: Parameters<typeof MessageBubble>[0]['message']) {
  return render(
    <I18nextProvider i18n={i18n}>
      <MessageBubble message={message} />
    </I18nextProvider>,
  );
}

describe('MessageBubble', () => {
  it('renders user content', () => {
    renderBubble({ id: '1', role: 'user', content: 'Analyze AAPL' });
    expect(screen.getByText('Analyze AAPL')).toBeInTheDocument();
  });

  it('shows the provider tag on a finished assistant message', () => {
    renderBubble({
      id: '2',
      role: 'assistant',
      content: 'Here is my take',
      provider: 'groq',
      streaming: false,
    });
    expect(screen.getByText(/via groq/i)).toBeInTheDocument();
  });

  it('renders assistant markdown tables, bold text and cell line breaks', () => {
    const { container } = renderBubble({
      id: '4',
      role: 'assistant',
      content: '**Title**\n\n| Item | Details |\n|---|---|\n| **Bid** | a<br>b |',
      streaming: false,
    });
    expect(screen.getByRole('table')).toBeInTheDocument();
    expect(screen.getByText('Title').tagName).toBe('STRONG');
    expect(container.querySelector('td br')).not.toBeNull();
    expect(container.textContent).not.toContain('<br>');
    expect(container.textContent).not.toContain('**');
  });

  it('shows an early-end notice even after unfinished Markdown', () => {
    renderBubble({
      id: '5',
      role: 'assistant',
      content:
        '~~~\nSome partial text\n\n---\n\n**This reply ended early.** Send "Please continue where you stopped" to pick up from here.',
    });
    expect(screen.getByRole('alert')).toHaveTextContent('This reply ended early.');
    expect(screen.getByText('Some partial text')).toBeInTheDocument();
  });

  it('hides the provider tag while streaming', () => {
    renderBubble({
      id: '3',
      role: 'assistant',
      content: 'typing',
      provider: 'groq',
      streaming: true,
    });
    expect(screen.queryByText(/via groq/i)).not.toBeInTheDocument();
  });
});
