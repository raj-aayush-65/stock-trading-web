import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ConversationHistory } from './ConversationHistory';
import { chatApi } from './api';
vi.mock('./api', () => ({ chatApi: { listConversations: vi.fn(), deleteConversation: vi.fn() } }));
const item = { id: 'c1', title: 'ETF research', createdAt: '', updatedAt: '' };
function setup(selected: string | null = 'c1', disabled = false) {
  const onSelect = vi.fn();
  const onNew = vi.fn();
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  render(
    <QueryClientProvider client={client}>
      <ConversationHistory
        userId="user1"
        selected={selected}
        disabled={disabled}
        onSelect={onSelect}
        onNew={onNew}
      />
    </QueryClientProvider>,
  );
  return { onSelect, onNew };
}
beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(chatApi.listConversations).mockResolvedValue({ conversations: [item] });
});
it('opens saved conversations and starts a new one', async () => {
  const { onSelect, onNew } = setup();
  await userEvent.click(await screen.findByText(item.title));
  expect(onSelect).toHaveBeenCalledWith('c1');
  await userEvent.click(screen.getByRole('button', { name: 'New conversation' }));
  expect(onNew).toHaveBeenCalledOnce();
});
it('confirms deletion and resets the selected conversation', async () => {
  vi.mocked(chatApi.deleteConversation).mockResolvedValue();
  const { onNew } = setup();
  await userEvent.click(await screen.findByRole('button', { name: 'Delete ETF research' }));
  expect(chatApi.deleteConversation).not.toHaveBeenCalled();
  await userEvent.click(screen.getByRole('button', { name: 'Delete conversation' }));
  await waitFor(() => expect(onNew).toHaveBeenCalledOnce());
  expect(chatApi.deleteConversation).toHaveBeenCalledWith('c1', expect.anything());
});
it('allows cancelling and displays deletion failure without losing history', async () => {
  vi.mocked(chatApi.deleteConversation).mockRejectedValue(new Error());
  const { onNew } = setup(null);
  await userEvent.click(await screen.findByRole('button', { name: 'Delete ETF research' }));
  await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
  expect(chatApi.deleteConversation).not.toHaveBeenCalled();
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  await userEvent.click(screen.getByRole('button', { name: 'Delete ETF research' }));
  await userEvent.click(screen.getByRole('button', { name: 'Delete conversation' }));
  expect(
    await screen.findByText('Could not delete the conversation. Please try again.'),
  ).toBeInTheDocument();
  expect(onNew).not.toHaveBeenCalled();
});
it('shows loading then an empty history', async () => {
  let resolve!: (value: { conversations: [] }) => void;
  vi.mocked(chatApi.listConversations).mockReturnValue(
    new Promise((done) => {
      resolve = done;
    }),
  );
  setup();
  expect(screen.queryByText('No saved conversations yet')).not.toBeInTheDocument();
  resolve({ conversations: [] });
  expect(await screen.findByText('No saved conversations yet')).toBeInTheDocument();
});
it('retries failed history requests', async () => {
  vi.mocked(chatApi.listConversations)
    .mockRejectedValueOnce(new Error())
    .mockResolvedValue({ conversations: [item] });
  setup();
  await userEvent.click(await screen.findByRole('button', { name: 'Retry' }));
  expect(await screen.findByText(item.title)).toBeInTheDocument();
});
it('disables navigation and delete during a send', async () => {
  setup('c1', true);
  expect(await screen.findByRole('button', { name: 'Delete ETF research' })).toBeDisabled();
  expect(screen.getByRole('button', { name: 'New conversation' })).toBeDisabled();
});
