import type { GroupId } from '../../builder';

// The anatomical front and back figure from the Soft-style Home spec ("Figure path data"), viewBox 0 0 200 420.
// Path data is copied verbatim from the spec. Each region belongs to one group; a group may have several regions.

export const VIEW_W = 200;
export const VIEW_H = 420;

export type Side = 'front' | 'back';
export interface Bounds { x: number; y: number; w: number; h: number }
export interface Region { side: Side; group: GroupId; path: string; bounds: Bounds }
export interface Ellipse { cx: number; cy: number; rx: number; ry: number }

export const SILHOUETTE = 'M72 70 C58 70 44 78 42 96 L38 160 L29 226 L38 236 L50 174 L60 128 L66 200 L69 300 L71 392 L93 392 L96 310 L100 232 L104 310 L107 392 L129 392 L131 300 L134 200 L140 128 L150 174 L162 236 L171 226 L162 160 L158 96 C156 78 142 70 128 70 Z';
export const HEAD: Ellipse = { cx: 100, cy: 32, rx: 19, ry: 23 };
export const HANDS: Ellipse[] = [{ cx: 31, cy: 232, rx: 7, ry: 10 }, { cx: 169, cy: 232, rx: 7, ry: 10 }];
export const FEET: Ellipse[] = [{ cx: 80, cy: 398, rx: 10, ry: 5 }, { cx: 120, cy: 398, rx: 10, ry: 5 }];
export const NECK: Record<Side, string> = {
  front: 'M91 54 L109 54 L111 68 L89 68 Z',
  back: 'M91 54 L109 54 L111 64 L89 64 Z',
};

/**
 * The box around every coordinate pair of an absolute M/C/L/Z path. Bezier control points are included, so the
 * box is a safe superset of the drawn shape (used for tap margins and the bounce centre).
 */
export function pathBounds(d: string): Bounds {
  const n = (d.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);
  const xs = n.filter((_, i) => i % 2 === 0);
  const ys = n.filter((_, i) => i % 2 === 1);
  const x = Math.min(...xs), y = Math.min(...ys);
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
}

const ARMS = [
  'M50 118 C44 130 42 146 42 160 C42 166 48 168 52 166 C56 152 60 136 62 122 C58 116 54 114 50 118 Z',
  'M150 118 C156 130 158 146 158 160 C158 166 152 168 148 166 C144 152 140 136 138 122 C142 116 146 114 150 118 Z',
  'M42 172 C38 186 34 202 32 216 C32 222 38 224 42 220 C46 206 50 190 52 174 C49 170 45 170 42 172 Z',
  'M158 172 C162 186 166 202 168 216 C168 222 162 224 158 220 C154 206 150 190 148 174 C151 170 155 170 158 172 Z',
];

const PATHS: Record<Side, Partial<Record<GroupId, string[]>>> = {
  front: {
    shoulders: [
      'M78 74 C62 72 48 80 45 98 C44 106 47 112 52 114 C56 102 64 92 76 88 Z',
      'M122 74 C138 72 152 80 155 98 C156 106 153 112 148 114 C144 102 136 92 124 88 Z',
    ],
    chest: [
      'M99 78 L80 78 C72 82 66 94 64 106 C66 116 76 122 88 122 C94 122 98 118 99 114 Z',
      'M101 78 L120 78 C128 82 134 94 136 106 C134 116 124 122 112 122 C106 122 102 118 101 114 Z',
    ],
    core: [
      'M84 126 C88 124 112 124 116 126 C120 150 120 180 114 200 C108 206 92 206 86 200 C80 180 80 150 84 126 Z',
      'M66 118 C70 124 76 128 81 130 C79 156 81 180 83 198 C76 194 70 184 68 170 C64 150 64 132 66 118 Z',
      'M134 118 C130 124 124 128 119 130 C121 156 119 180 117 198 C124 194 130 184 132 170 C136 150 136 132 134 118 Z',
    ],
    arms: ARMS,
    quads: [
      'M74 210 C68 236 68 268 72 296 C74 304 80 306 86 304 C94 294 98 270 98 246 C98 230 97 220 96 212 Z',
      'M126 210 C132 236 132 268 128 296 C126 304 120 306 114 304 C106 294 102 270 102 246 C102 230 103 220 104 212 Z',
    ],
    calves: [
      'M74 320 C70 336 72 360 76 384 C78 390 84 390 86 384 C90 360 92 336 88 320 C84 316 78 316 74 320 Z',
      'M126 320 C130 336 128 360 124 384 C122 390 116 390 114 384 C110 360 108 336 112 320 C116 316 122 316 126 320 Z',
    ],
  },
  back: {
    back: [
      'M88 64 C94 70 106 70 112 64 L128 76 C116 80 108 86 100 94 C92 86 84 80 72 76 Z',
      'M72 84 C66 100 66 124 70 146 C76 162 86 174 98 182 L98 102 C90 94 80 88 72 84 Z',
      'M128 84 C134 100 134 124 130 146 C124 162 114 174 102 182 L102 102 C110 94 120 88 128 84 Z',
      'M82 176 C88 184 95 190 100 192 C105 190 112 184 118 176 L118 200 C112 204 88 204 82 200 Z',
    ],
    shoulders: [
      'M70 76 C58 76 48 84 45 98 C44 106 47 112 52 114 C56 102 62 92 70 86 Z',
      'M130 76 C142 76 152 84 155 98 C156 106 153 112 148 114 C144 102 138 92 130 86 Z',
    ],
    arms: ARMS,
    glutes: [
      'M99 206 L82 206 C72 212 68 228 71 242 C76 254 88 258 99 252 Z',
      'M101 206 L118 206 C128 212 132 228 129 242 C124 254 112 258 101 252 Z',
    ],
    hamstrings: [
      'M71 254 C69 272 71 290 75 302 C79 308 88 308 92 302 C96 290 98 274 98 260 C89 264 79 262 71 254 Z',
      'M129 254 C131 272 129 290 125 302 C121 308 112 308 108 302 C104 290 102 274 102 260 C111 264 121 262 129 254 Z',
    ],
    calves: [
      'M72 320 C65 334 65 352 71 368 C75 380 81 388 86 384 C92 366 94 340 90 322 C86 314 76 314 72 320 Z',
      'M128 320 C135 334 135 352 129 368 C125 380 119 388 114 384 C108 366 106 340 110 322 C114 314 124 314 128 320 Z',
    ],
  },
};

export const REGIONS: Region[] = (['front', 'back'] as const).flatMap(side =>
  (Object.entries(PATHS[side]) as [GroupId, string[]][]).flatMap(([group, paths]) =>
    paths.map(path => ({ side, group, path, bounds: pathBounds(path) }))));
