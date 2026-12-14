/// <reference types="node" />
import { existsSync, readFileSync } from 'fs';
import { join } from 'path';

const app = JSON.parse(readFileSync(join(__dirname, '../../../app.json'), 'utf8')) as { expo: { android: Record<string, unknown> } };

test('Android Auto Backup is on, so the database survives a reinstall or a new phone', () => {
  expect(app.expo.android.allowBackup).toBe(true);
});

test('every IBM Plex Mono family the app names is embedded at build time', () => {
  const plugins = (app.expo as unknown as { plugins: unknown[] }).plugins;
  const fontPlugin = plugins.find(p => Array.isArray(p) && p[0] === 'expo-font') as [string, { fonts: string[] }];
  const embedded = fontPlugin[1].fonts.map(f => f.split('/').pop()!.replace('.ttf', ''));
  expect(embedded.sort()).toEqual(['IBMPlexMono_400Regular', 'IBMPlexMono_500Medium', 'IBMPlexMono_600SemiBold', 'IBMPlexMono_700Bold']);
  for (const f of fontPlugin[1].fonts) expect(existsSync(join(__dirname, '../../..', f))).toBe(true);
});
