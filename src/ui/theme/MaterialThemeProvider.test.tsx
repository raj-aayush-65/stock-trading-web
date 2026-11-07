import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useTheme as useMaterialTheme } from '@mui/material/styles';
import { useUiStore } from '@/stores/uiStore';
import { MaterialThemeProvider } from './MaterialThemeProvider';
import { ThemeToggle } from './ThemeToggle';
import { themes } from './theme';
function PaletteProbe() {
  const theme = useMaterialTheme();
  return (
    <output aria-label="Palette">
      {theme.palette.mode}:{theme.palette.background.paper}:{theme.palette.primary.main}
    </output>
  );
}
describe('MaterialThemeProvider', () => {
  it('keeps Material UI synchronized with the persisted app theme in both directions', async () => {
    useUiStore.setState({ themeMode: 'light' });
    render(
      <MaterialThemeProvider>
        <PaletteProbe />
        <ThemeToggle />
      </MaterialThemeProvider>,
    );
    const probe = screen.getByLabelText('Palette');
    expect(probe).toHaveTextContent(
      'light:' + themes.light.color.surface + ':' + themes.light.color.primary,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Switch to dark theme' }));
    expect(probe).toHaveTextContent(
      'dark:' + themes.dark.color.surface + ':' + themes.dark.color.primary,
    );
    expect(useUiStore.getState().themeMode).toBe('dark');
    await userEvent.click(screen.getByRole('button', { name: 'Switch to light theme' }));
    expect(probe).toHaveTextContent('light:' + themes.light.color.surface);
  });
});
