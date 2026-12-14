import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { font } from './font';

test('font maps each weight to its IBM Plex Mono family', () => {
  expect(font(400)).toEqual({ fontFamily: 'IBMPlexMono_400Regular' });
  expect(font(500)).toEqual({ fontFamily: 'IBMPlexMono_500Medium' });
  expect(font(600)).toEqual({ fontFamily: 'IBMPlexMono_600SemiBold' });
  expect(font(700)).toEqual({ fontFamily: 'IBMPlexMono_700Bold' });
});

function sources(dir: string): string[] {
  return readdirSync(dir).flatMap(name => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return name === '__tests__' ? [] : sources(path);
    return path.endsWith('.tsx') && !path.endsWith('.test.tsx') ? [path] : [];
  });
}

test('no style in src sets fontWeight, and every fontSize line sets a font family', () => {
  const offenders: string[] = [];
  for (const file of sources(join(__dirname, '..'))) {
    readFileSync(file, 'utf8').split('\n').forEach((line, i) => {
      if (line.includes('fontWeight')) offenders.push(`${file}:${i + 1} fontWeight`);
      if (/\bfontSize\b/.test(line) && !/\.\.\.font\(|fontFamily/.test(line)) offenders.push(`${file}:${i + 1} no family`);
    });
  }
  expect(offenders).toEqual([]);
});
