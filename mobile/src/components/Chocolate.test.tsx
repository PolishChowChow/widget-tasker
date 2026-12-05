import { render, screen, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { View } from 'react-native';
import { SettingsProvider, useSettings } from '@/features/settings/SettingsProvider';
import { storage } from '@/lib/storage';
import { ThemeProvider } from '@/theme/ThemeProvider';
import { CaramelBackground, Grooves, wavePath } from './Chocolate';

function Ready({ children }: { children: ReactNode }) {
  const { isReady } = useSettings();
  return isReady ? <>{children}</> : null;
}

async function renderThemed(ui: ReactNode, theme: 'light' | 'contrast') {
  await storage.set('settings', { theme });
  await render(
    <SettingsProvider>
      <ThemeProvider>
        <Ready>
          <View testID="root">{ui}</View>
        </Ready>
      </ThemeProvider>
    </SettingsProvider>,
  );
  await waitFor(() => expect(screen.getByTestId('root')).toBeTruthy());
}

describe('wavePath', () => {
  it('runs past both sides of the given width', () => {
    const d = wavePath(300, 100, 10, 80);
    const xs = [...d.matchAll(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g)].map((m) => Number(m[1]));
    expect(d.startsWith('M -10 ')).toBe(true);
    expect(Math.max(...xs)).toBeGreaterThanOrEqual(310);
  });

  it('climbs by the slope', () => {
    const d = wavePath(200, 50, 0, 100, 0.1);
    const last = d.trim().split(' ').slice(-2).map(Number);
    expect(last[1]).toBeCloseTo(50 + 0.1 * last[0], 0);
  });
});

it('decoration is invisible to screen readers and does not take touches', async () => {
  await renderThemed(<Grooves edge="left" />, 'light');
  const root = screen.getByTestId('root');
  const decor = root.children[0] as unknown as { props: Record<string, unknown> };
  expect(decor.props).toMatchObject({
    pointerEvents: 'none',
    accessibilityElementsHidden: true,
    importantForAccessibility: 'no-hide-descendants',
  });
});

it('high contrast: no grooves and a plain background', async () => {
  await renderThemed(
    <>
      <Grooves edge="left" />
      <CaramelBackground />
    </>,
    'contrast',
  );
  const root = screen.getByTestId('root');
  // Grooves render nothing; only the plain background view is left.
  expect(root.children).toHaveLength(1);
  expect(JSON.stringify(screen.toJSON())).not.toContain('RNSVG');
});
