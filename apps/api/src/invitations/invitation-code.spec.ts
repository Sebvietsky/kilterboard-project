import {
  generateInvitationCode,
  hashInvitationCode,
  normalizeInvitationCode,
} from './invitation-code';

describe('invitation-code', () => {
  it('génère XXXX-XXXX sans caractère ambigu (0, O, 1, I, L)', () => {
    for (let i = 0; i < 200; i++) {
      const code = generateInvitationCode();
      expect(code).toMatch(/^[A-Z2-9]{4}-[A-Z2-9]{4}$/);
      expect(code).not.toMatch(/[01OIL]/);
    }
  });

  it('ne génère pas deux fois le même code (sur 1 000 tirages)', () => {
    const codes = new Set(
      Array.from({ length: 1000 }, () => generateInvitationCode()),
    );
    expect(codes.size).toBe(1000);
  });

  // L'ami tape le code sur un téléphone : minuscules, sans tiret ou avec
  // des espaces doivent donner le même code.
  it('ignore la casse, les tirets et les espaces', () => {
    expect(normalizeInvitationCode(' k7qm-3xpa ')).toBe('K7QM3XPA');
    expect(hashInvitationCode('k7qm 3xpa')).toBe(
      hashInvitationCode('K7QM-3XPA'),
    );
  });

  it('stocke une empreinte, jamais le code', () => {
    const hash = hashInvitationCode('K7QM-3XPA');
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    expect(hash).not.toContain('K7QM');
  });
});
