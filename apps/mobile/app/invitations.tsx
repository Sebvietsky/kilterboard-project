import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { confirmAction } from '@/lib/dialogs';
import {
  useCreateInvitation,
  useInvitations,
  useRevokeInvitation,
} from '@/lib/invitations/queries';
import type {
  Invitation,
  InvitationCreated,
  InvitationStatus,
} from '@/lib/invitations/types';
import { colors, radii, spacing, typography } from '@/constants/theme';

const STATUS_LABELS: Record<InvitationStatus, string> = {
  PENDING: 'Pending',
  USED: 'Used',
  EXPIRED: 'Expired',
};

const STATUS_COLORS: Record<InvitationStatus, string> = {
  PENDING: colors.warning,
  USED: colors.success,
  EXPIRED: colors.textSubtle,
};

function formatDate(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

// Invitations (décision du 2026-12-09, option A) : l'ami demande l'accès par
// message, l'admin crée ici un code pour son email et le lui partage. Le code
// n'est montré qu'une fois, juste après sa création.
export default function InvitationsScreen() {
  const invitations = useInvitations();
  const create = useCreateInvitation();
  const revoke = useRevokeInvitation();
  const [email, setEmail] = useState('');
  const [created, setCreated] = useState<InvitationCreated | null>(null);

  const canCreate = email.includes('@') && !create.isPending;

  function onCreate() {
    create.mutate(email.trim(), {
      onSuccess: (invitation) => {
        setCreated(invitation);
        setEmail('');
      },
    });
  }

  function onShare(invitation: InvitationCreated) {
    void Share.share({
      message:
        `Join me on Beta! Your invitation code: ${invitation.code}\n` +
        `Sign up with ${invitation.email} before ${formatDate(invitation.expiresAt)}.`,
    });
  }

  function onRevoke(invitation: Invitation) {
    confirmAction({
      title: 'Revoke invitation?',
      message: invitation.email,
      confirmText: 'Revoke',
      destructive: true,
      onConfirm: () => revoke.mutate(invitation.id),
    });
  }

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.field}>
        <Text style={styles.label}>Friend’s email</Text>
        <TextInput
          value={email}
          onChangeText={setEmail}
          placeholder="friend@email.com"
          placeholderTextColor={colors.textSubtle}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          style={styles.input}
        />
        <Text style={styles.hint}>
          The code works once, for this email only, for 48 hours.
        </Text>
      </View>

      {create.error ? (
        <Text style={styles.errorText}>{create.error.message}</Text>
      ) : null}

      <Pressable
        onPress={onCreate}
        disabled={!canCreate}
        style={({ pressed }) => [
          styles.primaryButton,
          !canCreate && styles.buttonDisabled,
          pressed && styles.primaryButtonPressed,
        ]}
      >
        <Text
          style={[
            styles.primaryButtonText,
            !canCreate && styles.buttonTextDisabled,
          ]}
        >
          {create.isPending ? 'Creating…' : 'Create invitation'}
        </Text>
      </Pressable>

      {created ? (
        <View style={styles.codeCard}>
          <Text style={styles.codeCaption}>Code for {created.email}</Text>
          <Text style={styles.code} selectable>
            {created.code}
          </Text>
          <Text style={styles.codeCaption}>
            Shown once. Expires {formatDate(created.expiresAt)}.
          </Text>
          <Pressable
            onPress={() => onShare(created)}
            style={({ pressed }) => [
              styles.shareButton,
              pressed && styles.shareButtonPressed,
            ]}
          >
            <Text style={styles.shareButtonText}>Share</Text>
          </Pressable>
        </View>
      ) : null}

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Invitations</Text>
        {invitations.isLoading ? (
          <ActivityIndicator color={colors.primary} />
        ) : invitations.isError ? (
          <Pressable onPress={() => void invitations.refetch()}>
            <Text style={styles.errorText}>
              Couldn’t load invitations. Tap to retry.
            </Text>
          </Pressable>
        ) : invitations.data?.length === 0 ? (
          <Text style={styles.hint}>No invitation yet.</Text>
        ) : (
          invitations.data?.map((invitation) => (
            <View key={invitation.id} style={styles.row}>
              <View style={styles.rowText}>
                <Text style={styles.rowEmail}>{invitation.email}</Text>
                <Text style={styles.rowMeta}>
                  {invitation.status === 'USED'
                    ? `Joined as ${invitation.usedByUsername ?? '—'}`
                    : `Expires ${formatDate(invitation.expiresAt)}`}
                </Text>
              </View>
              <Text
                style={[
                  styles.status,
                  { color: STATUS_COLORS[invitation.status] },
                ]}
              >
                {STATUS_LABELS[invitation.status]}
              </Text>
              {invitation.status !== 'USED' ? (
                <Pressable
                  onPress={() => onRevoke(invitation)}
                  hitSlop={spacing.sm}
                  accessibilityRole="button"
                  accessibilityLabel={`Revoke invitation for ${invitation.email}`}
                >
                  <Text style={styles.revoke}>Revoke</Text>
                </Pressable>
              ) : null}
            </View>
          ))
        )}
      </View>
    </ScrollView>
  );
}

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
  // Carte ink : le code est le seul moment où il existe en clair.
  codeCard: {
    backgroundColor: colors.ink,
    borderRadius: radii.lg,
    padding: spacing.lg,
    gap: spacing.sm,
    alignItems: 'center',
  },
  codeCaption: {
    fontFamily: typography.family.body,
    fontSize: typography.size.sm,
    color: colors.textOnInk,
  },
  code: {
    fontFamily: typography.family.dataBold,
    fontSize: typography.size.xxl,
    letterSpacing: spacing.xs,
    color: colors.textOnInk,
  },
  shareButton: {
    marginTop: spacing.sm,
    alignSelf: 'stretch',
    alignItems: 'center',
    backgroundColor: colors.primary,
    borderRadius: radii.full,
    paddingVertical: spacing.md,
  },
  shareButtonPressed: {
    backgroundColor: colors.primaryPressed,
  },
  shareButtonText: {
    fontFamily: typography.family.bodySemibold,
    fontSize: typography.size.md,
    color: colors.textOnPrimary,
  },
  section: {
    gap: spacing.md,
  },
  sectionTitle: {
    fontFamily: typography.family.heading,
    fontSize: typography.size.lg,
    color: colors.text,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    padding: spacing.md,
  },
  rowText: {
    flex: 1,
    gap: spacing.xs,
  },
  rowEmail: {
    fontFamily: typography.family.bodySemibold,
    fontSize: typography.size.md,
    color: colors.text,
  },
  rowMeta: {
    fontFamily: typography.family.body,
    fontSize: typography.size.sm,
    color: colors.textMuted,
  },
  status: {
    fontFamily: typography.family.data,
    fontSize: typography.size.sm,
  },
  revoke: {
    fontFamily: typography.family.bodySemibold,
    fontSize: typography.size.sm,
    color: colors.danger,
  },
});
