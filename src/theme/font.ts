// The Outfit weights are embedded in the APK by the expo-font config plugin (app.json), one family per file name, so
// they are there from the first frame: nothing waits for a font to load.

export type Weight = 400 | 500 | 600 | 700 | 800;

const FAMILY: Record<Weight, string> = {
  400: 'Outfit_400Regular', 500: 'Outfit_500Medium', 600: 'Outfit_600SemiBold', 700: 'Outfit_700Bold', 800: 'Outfit_800ExtraBold',
};

/**
 * Android picks a custom font's weight by family name, not by fontWeight, so every text style spreads font(weight)
 * and never sets fontWeight (src/theme/font.test.ts enforces it).
 */
export function font(weight: Weight): { fontFamily: string } {
  return { fontFamily: FAMILY[weight] };
}
