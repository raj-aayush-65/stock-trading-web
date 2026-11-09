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
