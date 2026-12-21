import type { ConfirmOptions } from './types';

export type { ConfirmOptions };

// Boîtes du navigateur : `Alert.alert` de react-native-web est une fonction
// vide. Le navigateur n'affiche pas les libellés des boutons (OK / Annuler),
// d'où la question posée dans le titre (« End session? »).

export function confirmAction({
  title,
  message,
  onConfirm,
}: ConfirmOptions): void {
  if (window.confirm(`${title}\n\n${message}`)) onConfirm();
}

export function showAlert(title: string, message: string): void {
  window.alert(`${title}\n\n${message}`);
}
