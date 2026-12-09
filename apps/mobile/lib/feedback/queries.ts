import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { useMutation } from '@tanstack/react-query';
import { api } from '../api/client';
import { recentDiagnostics } from '../diagnostics/recent';

export type FeedbackKind = 'BUG' | 'IDEA';

// Le contexte est lu à l'envoi, pas à l'ouverture de l'écran : un échec
// survenu pendant la saisie (un premier envoi refusé) en fait partie.
export function useSendFeedback() {
  return useMutation({
    mutationFn: ({ kind, message }: { kind: FeedbackKind; message: string }) =>
      api.post<{ id: number }>('/feedback', {
        kind,
        message: message.trim(),
        ...recentDiagnostics(),
        appVersion: Constants.expoConfig?.version ?? 'unknown',
        osVersion: String(Platform.Version),
      }),
  });
}
