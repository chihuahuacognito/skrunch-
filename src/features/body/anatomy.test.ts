import { GROUPS } from '../../builder';
import { pathBounds, REGIONS, VIEW_H, VIEW_W } from './anatomy';

const sides = (g: string) => new Set(REGIONS.filter(r => r.group === g).map(r => r.side));

test('every group has at least one region', () => {
  for (const g of GROUPS) expect(REGIONS.some(r => r.group === g)).toBe(true);
});

test('calves, arms and shoulders appear on both sides', () => {
  for (const g of ['calves', 'arms', 'shoulders']) expect(sides(g)).toEqual(new Set(['front', 'back']));
});

test('glutes, hamstrings and back are back-only; chest, core and quads front-only', () => {
  for (const g of ['glutes', 'hamstrings', 'back']) expect(sides(g)).toEqual(new Set(['back']));
  for (const g of ['chest', 'core', 'quads']) expect(sides(g)).toEqual(new Set(['front']));
});

test('the spec path counts per group and side', () => {
  const count = (side: string, g: string) => REGIONS.filter(r => r.side === side && r.group === g).length;
  expect([count('front', 'shoulders'), count('front', 'chest'), count('front', 'core'), count('front', 'arms')]).toEqual([2, 2, 3, 4]);
  expect([count('front', 'quads'), count('front', 'calves')]).toEqual([2, 2]);
  expect([count('back', 'back'), count('back', 'shoulders'), count('back', 'arms'), count('back', 'glutes')]).toEqual([4, 2, 4, 2]);
  expect([count('back', 'hamstrings'), count('back', 'calves')]).toEqual([2, 2]);
});

test('every region has a path and bounds inside the figure', () => {
  for (const r of REGIONS) {
    expect(r.path.startsWith('M')).toBe(true);
    expect(r.bounds.x).toBeGreaterThanOrEqual(0);
    expect(r.bounds.y).toBeGreaterThanOrEqual(0);
    expect(r.bounds.x + r.bounds.w).toBeLessThanOrEqual(VIEW_W);
    expect(r.bounds.y + r.bounds.h).toBeLessThanOrEqual(VIEW_H);
  }
});

test('pathBounds covers every coordinate pair, control points included', () => {
  expect(pathBounds('M10 20 C0 5 30 40 25 30 Z')).toEqual({ x: 0, y: 5, w: 30, h: 35 });
  expect(pathBounds('M91 54 L109 54 L111 68 L89 68 Z')).toEqual({ x: 89, y: 54, w: 22, h: 14 });
});
