import { render, screen } from '@testing-library/react-native';
import { StateIcon } from '../../ui/StateIcon';

test.each(['just', 'recovering', 'rested', 'never'] as const)('%s renders its own icon', async recency => {
  await render(<StateIcon recency={recency} color="#fff" />);
  expect(screen.getByTestId(`icon-${recency}`)).toBeTruthy();
});

test('no state icon animates (a moving mark read as a loading spinner)', async () => {
  await render(<StateIcon recency="recovering" color="#fff" />);
  expect(JSON.stringify(screen.getByTestId('icon-recovering').props.style)).not.toContain('rotate');
});
