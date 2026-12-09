import { createHash, randomInt } from 'node:crypto';

// Codes d'invitation (décision du 2026-12-09). Sans caractères qui se
// confondent à la lecture ou à la saisie (0/O, 1/I/L) : le code passe par un
// message, puis par le clavier d'un téléphone.
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const CODE_LENGTH = 8;

// 31^8 ≈ 8,5 × 10^11 codes. Avec 48 h de validité, un code lié à un email et
// le throttle de register (3/min), essayer au hasard est sans espoir.
export const INVITATION_TTL_MS = 48 * 60 * 60 * 1000;

/** Code affiché : `K7QM-3XPA`. */
export function generateInvitationCode(): string {
  const chars = Array.from(
    { length: CODE_LENGTH },
    () => ALPHABET[randomInt(ALPHABET.length)],
  );
  return `${chars.slice(0, 4).join('')}-${chars.slice(4).join('')}`;
}

/** Ce que l'ami tape : casse et tirets indifférents. */
export function normalizeInvitationCode(code: string): string {
  return code.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

/** Seule l'empreinte est stockée : la table lue ne donne aucun code. */
export function hashInvitationCode(code: string): string {
  return createHash('sha256')
    .update(normalizeInvitationCode(code))
    .digest('hex');
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}
