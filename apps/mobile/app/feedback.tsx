import { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SegmentedControl } from '@/components/SegmentedControl';
import { type FeedbackKind, useSendFeedback } from '@/lib/feedback/queries';
import { showToast } from '@/lib/toast/useToastStore';
import { colors, radii, spacing, typography } from '@/constants/theme';

// = VarChar(2000) et MaxLength du DTO.
const MESSAGE_MAX_LENGTH = 2000;

const KIND_OPTIONS: { value: FeedbackKind; label: string }[] = [
  { value: 'BUG', label: 'Bug' },
  { value: 'IDEA', label: 'Idea' },
];

const PLACEHOLDERS: Record<FeedbackKind, string> = {
  BUG: 'What you did, what you expected, what you saw instead.',
  IDEA: 'What would make the app better for you?',
};

// Retour d'un grimpeur, bug ou idée (décisions du 2026-12-09) : il écrit, l'app
// joint le reste (derniers écrans, dernières erreurs, versions).
export default function FeedbackScreen() {
  const router = useRouter();
  const send = useSendFeedback();
  const [kind, setKind] = useState<FeedbackKind>('BUG');
  const [message, setMessage] = useState('');

  const canSend = message.trim().length > 0 && !send.isPending;

  function onSend() {
    send.mutate(
      { kind, message },
      {
        onSuccess: () => {
          showToast('Thanks for your feedback!');
          router.back();
        },
      },
    );
  }

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <SegmentedControl
        options={KIND_OPTIONS}
        value={kind}
        onChange={setKind}
      />

      <View style={styles.field}>
        <Text style={styles.label}>
          {kind === 'BUG' ? 'What happened?' : 'Your idea'}
        </Text>
        <TextInput
          value={message}
          onChangeText={setMessage}
          maxLength={MESSAGE_MAX_LENGTH}
          placeholder={PLACEHOLDERS[kind]}
          placeholderTextColor={colors.textSubtle}
          multiline
          autoFocus
          style={styles.input}
        />
        <Text style={styles.hint}>
          The last screens you visited, recent errors and your app and iOS
          versions are attached.
        </Text>
      </View>

      {send.error ? (
        <Text style={styles.errorText}>{send.error.message}</Text>
      ) : null}

      <Pressable
        onPress={onSend}
        disabled={!canSend}
        style={({ pressed }) => [
          styles.primaryButton,
          !canSend && styles.buttonDisabled,
          pressed && styles.primaryButtonPressed,
        ]}
      >
        <Text
          style={[
            styles.primaryButtonText,
            !canSend && styles.buttonTextDisabled,
          ]}
        >
          {send.isPending ? 'Sending…' : 'Send'}
        </Text>
      </Pressable>
    </ScrollView>
  );
}

// Même recette que l'éditeur de brouillon.
const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.lg,
    paddingBottom: spacing.xxxl,
    gap: spacing.xl,
  },
  field: {
    gap: spacing.sm,
  },
  label: {
    fontFamily: typography.family.bodyMedium,
    fontSize: typography.size.sm,
    color: colors.textMuted,
  },
  input: {
    minHeight: spacing.xxxl * 4,
    textAlignVertical: 'top',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    fontFamily: typography.family.body,
    fontSize: typography.size.md,
    color: colors.text,
  },
  hint: {
    fontFamily: typography.family.body,
    fontSize: typography.size.sm,
    color: colors.textSubtle,
  },
  errorText: {
    fontFamily: typography.family.body,
    fontSize: typography.size.sm,
    color: colors.danger,
  },
  primaryButton: {
    alignItems: 'center',
    backgroundColor: colors.primary,
    borderRadius: radii.full,
    paddingVertical: spacing.md,
  },
  primaryButtonPressed: {
    backgroundColor: colors.primaryPressed,
  },
  primaryButtonText: {
    fontFamily: typography.family.bodySemibold,
    fontSize: typography.size.md,
    color: colors.textOnPrimary,
  },
  buttonDisabled: {
    backgroundColor: colors.surfaceMuted,
  },
  buttonTextDisabled: {
    color: colors.textSubtle,
  },
});
