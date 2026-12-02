import { act, renderHook } from '@testing-library/react-native';
import { useSelection } from './useSelection';

test('a first tap selects, a second tap on the same muscle opens it and clears the selection', async () => {
  const go = jest.fn();
  const { result } = await renderHook(() => useSelection(go));
  await act(async () => result.current.select('quads'));
  expect(result.current.selected).toBe('quads');
  expect(go).not.toHaveBeenCalled();
  await act(async () => result.current.select('quads'));
  expect(go).toHaveBeenCalledWith('quads');
  expect(result.current.selected).toBeNull();
});

test('tapping another muscle moves the selection', async () => {
  const { result } = await renderHook(() => useSelection(jest.fn()));
  await act(async () => result.current.select('quads'));
  await act(async () => result.current.select('chest'));
  expect(result.current.selected).toBe('chest');
});

test('opening any group (a tile, the Tonight pill) clears the selection too', async () => {
  const go = jest.fn();
  const { result } = await renderHook(() => useSelection(go));
  await act(async () => result.current.select('quads'));
  await act(async () => result.current.open('chest'));
  expect(go).toHaveBeenCalledWith('chest');
  expect(result.current.selected).toBeNull();
});
