import { Alert } from 'react-native';
import type { ConfirmOptions } from './types';

export type { ConfirmOptions };

// Boîtes de dialogue natives. La version web est `index.web.ts` : sur le
// web, `Alert.alert` de react-native-web ne fait rien (fonction vide), et un
// bouton qui demande confirmation n'agissait jamais.

export function confirmAction({
  title,
  message,
  confirmText,
  cancelText = 'Cancel',
  destructive = false,
  onConfirm,
}: ConfirmOptions): void {
  Alert.alert(title, message, [
    { text: cancelText, style: 'cancel' },
    {
      text: confirmText,
      style: destructive ? 'destructive' : 'default',
      onPress: onConfirm,
    },
  ]);
}

export function showAlert(title: string, message: string): void {
  Alert.alert(title, message);
}
