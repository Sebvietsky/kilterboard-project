import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { InvitationsService, invitationStatus } from './invitations.service';
import { PrismaService } from '../prisma/prisma.service';
import { hashInvitationCode } from './invitation-code';

// La règle, écrite en dur : comparer à la constante du code ne testerait rien.
const FORTY_EIGHT_HOURS_MS = 48 * 60 * 60 * 1000;

const prismaMock = {
  invitation: {
    create: jest.fn(),
    findMany: jest.fn(),
    deleteMany: jest.fn(),
  },
};

describe('InvitationsService', () => {
  let service: InvitationsService;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        InvitationsService,
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();
    service = module.get(InvitationsService);
  });

  describe('create', () => {
    beforeEach(() => {
      prismaMock.invitation.create.mockImplementation(
        ({ data }: { data: { email: string; expiresAt: Date } }) =>
          Promise.resolve({
            id: 1,
            email: data.email,
            expiresAt: data.expiresAt,
          }),
      );
    });

    // Le code n'est rendu qu'ici : en base, seule son empreinte existe.
    it('stocke l’empreinte du code rendu, jamais le code', async () => {
      const result = await service.create(7, { email: 'ami@example.com' });

      const [arg] = prismaMock.invitation.create.mock.calls[0] as [
        { data: Record<string, unknown> },
      ];
      expect(arg.data.codeHash).toBe(hashInvitationCode(result.code));
      expect(JSON.stringify(arg.data)).not.toContain(result.code);
      expect(arg.data.createdById).toBe(7);
    });

    // Décision du 2026-12-09 : un code vaut 48 h.
    it('expire 48 h après sa création', async () => {
      const before = Date.now();
      const result = await service.create(7, { email: 'ami@example.com' });

      const ttl = result.expiresAt.getTime() - before;
      expect(ttl).toBeGreaterThanOrEqual(FORTY_EIGHT_HOURS_MS - 1000);
      expect(ttl).toBeLessThanOrEqual(FORTY_EIGHT_HOURS_MS + 1000);
    });
  });

  describe('invitationStatus', () => {
    const now = Date.parse('2026-12-09T12:00:00Z');

    it('USED dès que le code a servi, même expiré depuis', () => {
      expect(
        invitationStatus(
          { usedAt: new Date(now - 10), expiresAt: new Date(now - 5) },
          now,
        ),
      ).toBe('USED');
    });

    it('EXPIRED à l’échéance, PENDING avant', () => {
      expect(
        invitationStatus({ usedAt: null, expiresAt: new Date(now) }, now),
      ).toBe('EXPIRED');
      expect(
        invitationStatus({ usedAt: null, expiresAt: new Date(now + 1) }, now),
      ).toBe('PENDING');
    });
  });

  describe('revoke', () => {
    // Un code utilisé reste : il dit qui a invité qui.
    it('ne supprime qu’un code non utilisé', async () => {
      prismaMock.invitation.deleteMany.mockResolvedValue({ count: 1 });

      await service.revoke(3);

      expect(prismaMock.invitation.deleteMany).toHaveBeenCalledWith({
        where: { id: 3, usedAt: null },
      });
    });

    it('404 si le code n’existe pas ou a déjà servi', async () => {
      prismaMock.invitation.deleteMany.mockResolvedValue({ count: 0 });

      await expect(service.revoke(3)).rejects.toThrow(NotFoundException);
    });
  });
});
