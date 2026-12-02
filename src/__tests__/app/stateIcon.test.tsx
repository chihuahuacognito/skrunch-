import { render, screen } from '@testing-library/react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { StateIcon } from '../../ui/StateIcon';

afterEach(() => jest.mocked(useReducedMotion).mockReturnValue(false));

test.each(['just', 'recovering', 'rested', 'never'] as const)('%s renders its own icon', async recency => {
  await render(<StateIcon recency={recency} color="#fff" />);
  expect(screen.getByTestId(`icon-${recency}`)).toBeTruthy();
});

test('recovering spins', async () => {
  await render(<StateIcon recency="recovering" color="#fff" />);
  const spin = screen.getByTestId('spin');
  expect(JSON.stringify(spin.props.style)).toContain('rotate');
});

test('with reduce motion on, recovering is a still ring', async () => {
  jest.mocked(useReducedMotion).mockReturnValue(true);
  await render(<StateIcon recency="recovering" color="#fff" />);
  expect(screen.getByTestId('icon-recovering')).toBeTruthy();
  expect(screen.queryByTestId('spin')).toBeNull();
});
