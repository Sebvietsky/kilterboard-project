import { ActivityIndicator, Image, StyleSheet, View } from 'react-native';
import { colors, spacing } from '@/constants/theme';

// Logo « beta » (symbole Molécule et wordmark), en @1x/@2x/@3x : React
// Native choisit la densité de l'écran. Image et non texte : le wordmark est
// dessiné, sa police n'a pas à être chargée.
const WORDMARK = require('@/assets/brand/wordmark.png') as number;
// Taille du PNG @1x : plus grand, le @3x (480 × 144) serait flou.
const WORDMARK_WIDTH = 160;
const WORDMARK_HEIGHT = 48;

export default function SplashScreenComponent() {
  return (
    <View style={styles.container}>
      <Image
        source={WORDMARK}
        style={styles.wordmark}
        resizeMode="contain"
        accessibilityLabel="Beta"
      />
      <ActivityIndicator color={colors.primary} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
    gap: spacing.lg,
  },
  wordmark: {
    width: WORDMARK_WIDTH,
    height: WORDMARK_HEIGHT,
  },
});
