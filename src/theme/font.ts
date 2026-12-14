// The IBM Plex Mono weights are embedded in the APK by the expo-font config plugin (app.json), one family per file name, so
// they are there from the first frame: nothing waits for a font to load.

export type Weight = 400 | 500 | 600 | 700;

const FAMILY: Record<Weight, string> = {
  400: 'IBMPlexMono_400Regular', 500: 'IBMPlexMono_500Medium', 600: 'IBMPlexMono_600SemiBold', 700: 'IBMPlexMono_700Bold',
};

/**
 * Android picks a custom font's weight by family name, not by fontWeight, so every text style spreads font(weight)
 * and never sets fontWeight (src/theme/font.test.ts enforces it).
 */
export function font(weight: Weight): { fontFamily: string } {
  return { fontFamily: FAMILY[weight] };
}
