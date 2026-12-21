export type ConfirmOptions = {
  title: string;
  message: string;
  confirmText: string;
  // « Cancel » par défaut.
  cancelText?: string;
  // Action irréversible (fin de session, suppression) : en rouge sur iOS.
  destructive?: boolean;
  onConfirm: () => void;
};
