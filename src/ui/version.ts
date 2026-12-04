import * as Application from 'expo-application';

/** "v1.1.0 · build 7": the app version and Android versionCode of the installed build. */
export function versionText(): string {
  const v = Application.nativeApplicationVersion ?? '?';
  const b = Application.nativeBuildVersion;
  return b ? `v${v} · build ${b}` : `v${v}`;
}
