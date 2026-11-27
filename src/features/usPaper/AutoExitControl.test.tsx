import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithApp } from '@/test/renderWithApp';
import { AutoExitControl } from './AutoExitControl';
import { paperApi } from './contracts';

vi.mock('./contracts', () => ({ paperApi: { setAutoExit: vi.fn() } }));

it('enables scheduled simulated exits after explicit fee confirmation', async () => {
  vi.mocked(paperApi.setAutoExit).mockResolvedValue(undefined);
  const user = userEvent.setup();
  renderWithApp(<AutoExitControl id="one" enabled={false} />);
  await user.click(screen.getByRole('button', { name: 'Set up automatic paper exit' }));
  expect(paperApi.setAutoExit).not.toHaveBeenCalled();
  await user.type(screen.getByLabelText(/Automatic exit fees/), '0.01');
  await user.click(screen.getByRole('button', { name: 'Enable automatic paper exit' }));
  expect(paperApi.setAutoExit).toHaveBeenCalledWith('one', '0.01');
});
