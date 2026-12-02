import { Outfit_400Regular } from '@expo-google-fonts/outfit/400Regular';
import { Outfit_500Medium } from '@expo-google-fonts/outfit/500Medium';
import { Outfit_600SemiBold } from '@expo-google-fonts/outfit/600SemiBold';
import { Outfit_700Bold } from '@expo-google-fonts/outfit/700Bold';
import { Outfit_800ExtraBold } from '@expo-google-fonts/outfit/800ExtraBold';

/** The Outfit weights the app uses, by family name, for useFonts. */
export const FONT_FAMILIES = { Outfit_400Regular, Outfit_500Medium, Outfit_600SemiBold, Outfit_700Bold, Outfit_800ExtraBold };

export type Weight = 400 | 500 | 600 | 700 | 800;

const FAMILY: Record<Weight, keyof typeof FONT_FAMILIES> = {
  400: 'Outfit_400Regular', 500: 'Outfit_500Medium', 600: 'Outfit_600SemiBold', 700: 'Outfit_700Bold', 800: 'Outfit_800ExtraBold',
};

/**
 * Android picks a custom font's weight by family name, not by fontWeight, so every text style spreads font(weight)
 * and never sets fontWeight (src/theme/font.test.ts enforces it).
 */
export function font(weight: Weight): { fontFamily: string } {
  return { fontFamily: FAMILY[weight] };
}
