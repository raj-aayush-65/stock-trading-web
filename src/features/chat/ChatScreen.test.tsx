import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ChatScreen } from './ChatScreen';
import { chatApi } from './api';
vi.mock('@/features/auth/AuthContext', () => ({ useAuth: () => ({ user: { id: 'u1' } }) }));
vi.mock('./api', () => ({
  chatApi: {
    listConversations: vi.fn(),
    getConversation: vi.fn(),
    sendMessage: vi.fn(),
    deleteConversation: vi.fn(),
  },
}));
function Location() {
  const location = useLocation();
  return <output aria-label="Location">{location.search}</output>;
}
function setup(url = '/chat') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[url]}>
        <ChatScreen />
        <Location />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}
beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(chatApi.listConversations).mockResolvedValue({ conversations: [] });
  vi.mocked(chatApi.getConversation).mockResolvedValue({
    id: 'saved',
    title: 'Research',
    createdAt: '',
    updatedAt: '',
    messages: [{ id: 'm1', role: 'user', content: 'Saved research', createdAt: '' }],
  });
});
it('restores the URL-selected conversation and starts a clean chat', async () => {
  setup('/chat?conversation=saved');
  expect(await screen.findByText('Saved research')).toBeInTheDocument();
  expect(chatApi.getConversation).toHaveBeenCalledWith('saved');
  await userEvent.click(screen.getByRole('button', { name: 'New conversation' }));
  expect(screen.queryByText('Saved research')).not.toBeInTheDocument();
  expect(screen.getByLabelText('Location')).toHaveTextContent('');
});
it('sends through the multiline composer and remembers the saved conversation URL', async () => {
  vi.mocked(chatApi.sendMessage).mockReturnValue(
    (async function* () {
      yield { kind: 'chunk' as const, text: 'Research reply' };
      yield { kind: 'done' as const, conversationId: 'saved', provider: 'groq' };
    })(),
  );
  setup();
  await userEvent.type(screen.getByRole('textbox', { name: 'Message' }), 'Hello{enter}');
  await waitFor(() =>
    expect(screen.getByLabelText('Location')).toHaveTextContent('?conversation=saved'),
  );
  expect(chatApi.sendMessage).toHaveBeenCalledWith(
    { conversationId: null, content: 'Hello' },
    expect.anything(),
  );
});
it('blocks sending into failed history and offers retry', async () => {
  vi.mocked(chatApi.getConversation).mockRejectedValueOnce(new Error());
  setup('/chat?conversation=saved');
  expect(await screen.findByText('Unable to load this conversation.')).toBeInTheDocument();
  expect(screen.getByRole('textbox', { name: 'Message' })).toBeDisabled();
  await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
  expect(await screen.findByText('Saved research')).toBeInTheDocument();
});

it('validates a quote symbol and sends normalized evidence requests', async () => {
  vi.mocked(chatApi.sendMessage).mockReturnValue(
    (async function* () {
      yield {
        kind: 'context' as const,
        content: 'Explain\n\n--- Attached quote snapshot ---\nDelayed quote, source time unknown',
      };
      yield { kind: 'error' as const, code: 'no_ai_provider', message: 'No provider' };
    })(),
  );
  setup();
  const symbol = screen.getByRole('textbox', { name: 'Add a price for a stock or ETF (optional)' });
  await userEvent.type(symbol, 'A/B');
  await userEvent.type(screen.getByRole('textbox', { name: 'Message' }), 'Explain{enter}');
  expect(chatApi.sendMessage).not.toHaveBeenCalled();
  expect(screen.getByRole('button', { name: 'Send' })).toBeDisabled();
  await userEvent.clear(symbol);
  await userEvent.type(symbol, ' sndk ');
  expect(screen.getByRole('checkbox', { name: 'Attach my latest completed scan' })).toBeDisabled();
  await userEvent.click(screen.getByRole('button', { name: 'Send' }));
  await userEvent.click(await screen.findByRole('button', { name: 'Attached price details' }));
  expect(screen.getByText('Delayed quote, source time unknown')).toBeVisible();
  expect(chatApi.sendMessage).toHaveBeenCalledWith(
    { conversationId: null, content: 'Explain', quoteSymbol: 'SNDK' },
    expect.anything(),
  );
  await userEvent.click(screen.getByRole('button', { name: 'New conversation' }));
  expect(symbol).toHaveValue('');
  await userEvent.click(screen.getByRole('checkbox', { name: 'Attach my latest completed scan' }));
  expect(symbol).toBeDisabled();
});

it('adds daily indicators only on explicit selection and resets for a new chat', async () => {
  vi.mocked(chatApi.sendMessage).mockReturnValue(
    (async function* () {
      yield {
        kind: 'context' as const,
        content: 'Explain\n\n--- Attached quote snapshot ---\nDaily analysis: insufficient_history',
      };
      yield { kind: 'error' as const, code: 'no_ai_provider', message: 'No provider' };
    })(),
  );
  setup();
  const checkbox = screen.getByRole('checkbox', {
    name: 'Add numbers calculated from past prices',
  });
  expect(checkbox).not.toBeChecked();
  expect(checkbox).toBeDisabled();
  await userEvent.type(
    screen.getByRole('textbox', { name: 'Add a price for a stock or ETF (optional)' }),
    'sndk',
  );
  await userEvent.click(checkbox);
  await userEvent.type(screen.getByRole('textbox', { name: 'Message' }), 'Explain{enter}');
  await userEvent.click(await screen.findByRole('button', { name: 'Attached price details' }));
  expect(screen.getByText('Daily analysis: insufficient_history')).toBeVisible();
  expect(chatApi.sendMessage).toHaveBeenCalledWith(
    { conversationId: null, content: 'Explain', quoteSymbol: 'SNDK', includeDailyIndicators: true },
    expect.anything(),
  );
  await userEvent.click(screen.getByRole('button', { name: 'New conversation' }));
  expect(checkbox).not.toBeChecked();
  expect(checkbox).toBeDisabled();
});

it('attaches SEC references on opt-in and clears the choice for a new conversation', async () => {
  vi.mocked(chatApi.sendMessage).mockReturnValue(
    (async function* () {
      yield {
        kind: 'context' as const,
        content:
          'Explain\n\n--- Attached quote snapshot ---\nSEC metadata: 8-K, document contents not read',
      };
      yield { kind: 'error' as const, code: 'no_ai_provider', message: 'No provider' };
    })(),
  );
  setup();
  const checkbox = screen.getByRole('checkbox', { name: 'Add links to company reports' });
  expect(checkbox).not.toBeChecked();
  expect(checkbox).toBeDisabled();
  await userEvent.type(
    screen.getByRole('textbox', { name: 'Add a price for a stock or ETF (optional)' }),
    'sndk',
  );
  await userEvent.click(checkbox);
  await userEvent.type(screen.getByRole('textbox', { name: 'Message' }), 'Explain{enter}');
  await userEvent.click(await screen.findByRole('button', { name: 'Attached price details' }));
  expect(screen.getByText('SEC metadata: 8-K, document contents not read')).toBeVisible();
  expect(chatApi.sendMessage).toHaveBeenCalledWith(
    { conversationId: null, content: 'Explain', quoteSymbol: 'SNDK', includeFilings: true },
    expect.anything(),
  );
  await userEvent.click(screen.getByRole('button', { name: 'New conversation' }));
  expect(checkbox).not.toBeChecked();
  expect(checkbox).toBeDisabled();
});

it('attaches scanner evidence only when selected and renders the expandable snapshot', async () => {
  vi.mocked(chatApi.sendMessage).mockReturnValue(
    (async function* () {
      yield {
        kind: 'context' as const,
        content: 'Explain\n\n--- Attached scanner snapshot ---\nPartial coverage: 2 of 500',
      };
      yield { kind: 'error' as const, code: 'no_ai_provider', message: 'No provider' };
    })(),
  );
  setup();
  const checkbox = screen.getByRole('checkbox', { name: 'Attach my latest completed scan' });
  expect(checkbox).not.toBeChecked();
  await userEvent.click(checkbox);
  await userEvent.type(screen.getByRole('textbox', { name: 'Message' }), 'Explain{enter}');
  expect(await screen.findByText('Attached scan results')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Attached scan results' }));
  expect(screen.getByText('Partial coverage: 2 of 500')).toBeVisible();
  expect(chatApi.sendMessage).toHaveBeenCalledWith(
    { conversationId: null, content: 'Explain', attachLatestScan: true },
    expect.anything(),
  );
  await userEvent.click(screen.getByRole('button', { name: 'New conversation' }));
  expect(checkbox).not.toBeChecked();
});
