import { Test, TestingModule } from '@nestjs/testing';
import {
  ConflictException,
  ForbiddenException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { UsersService } from './users.service';
import { PrismaService } from '../prisma/prisma.service';
import { BoulderStatus } from '../generated/prisma/client';

const prismaMock = {
  user: { findUnique: jest.fn(), update: jest.fn() },
  userFollow: { findUnique: jest.fn(), create: jest.fn(), delete: jest.fn() },
  ascent: { findMany: jest.fn() },
  boulder: { findMany: jest.fn(), count: jest.fn() },
};

const me = 1;
const target = { id: 2, username: 'alice', isPublic: true };

// Les trois champs jamais exposés : le hash, et deux compteurs de gamification
// qui ne sont pas encore un contrat public.
const hiddenFields = { passwordHash: true, xpPoints: true, level: true };

describe('UsersService', () => {
  let service: UsersService;

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();

    service = module.get(UsersService);
  });

  describe('getMe', () => {
    it('omet le hash du mot de passe', async () => {
      prismaMock.user.findUnique.mockResolvedValue({ id: me });

      await service.getMe(me);

      expect(prismaMock.user.findUnique).toHaveBeenCalledWith(
        expect.objectContaining({ where: { id: me }, omit: hiddenFields }),
      );
    });

    // Sans ces compteurs, un utilisateur verrait des statistiques sur le
    // profil des autres et aucune sur le sien.
    it('inclut les mêmes compteurs que le profil public', async () => {
      prismaMock.user.findUnique.mockResolvedValue({ id: me });

      await service.getMe(me);

      const [arg] = prismaMock.user.findUnique.mock.calls[0] as [
        { include: { _count: { select: Record<string, unknown> } } },
      ];
      expect(Object.keys(arg.include._count.select).sort()).toEqual([
        'ascents',
        'boulders',
        'followedBy',
        'follows',
      ]);
    });

    // Un brouillon n'existe que pour son créateur (B4) : le compter
    // trahirait son existence sur le profil public, et gonflerait le sien.
    it.each([
      ['getMe', (s: UsersService) => s.getMe(me)],
      ['getPublicProfile', (s: UsersService) => s.getPublicProfile('seb', me)],
    ])('%s : le compteur de blocs ignore les brouillons', async (_, call) => {
      prismaMock.user.findUnique.mockResolvedValue({
        id: me,
        isPublic: true,
      });

      await call(service);

      const [arg] = prismaMock.user.findUnique.mock.calls[0] as [
        { include: { _count: { select: { boulders: unknown } } } },
      ];
      expect(arg.include._count.select.boulders).toEqual({
        where: { status: { not: BoulderStatus.DRAFT } },
      });
    });

    // 401 et non 404 : l'identifiant vient du token, pas du client. Un jeton
    // valide qui ne désigne aucun compte est un problème d'authentification —
    // le mobile ne se déconnecte que sur un 401, un 404 le ferait boucler.
    it('rend 401 quand le token ne désigne aucun compte', async () => {
      prismaMock.user.findUnique.mockResolvedValue(null);

      await expect(service.getMe(me)).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('updateMe', () => {
    it('omet le hash de la réponse après mise à jour', async () => {
      prismaMock.user.update.mockResolvedValue({ id: me });

      await service.updateMe(me, { bio: 'grimpeur' });

      expect(prismaMock.user.update).toHaveBeenCalledWith({
        where: { id: me },
        data: { bio: 'grimpeur' },
        omit: hiddenFields,
      });
    });
  });

  describe('getPublicProfile', () => {
    it('renvoie un profil public', async () => {
      prismaMock.user.findUnique.mockResolvedValue(target);

      await expect(
        service.getPublicProfile('alice', me),
      ).resolves.toMatchObject({ id: 2 });
    });

    // La route est atteignable par n'importe quel compte authentifié à partir
    // du seul username. Sans ces omissions, elle sert un annuaire d'adresses
    // doublé de la liste des comptes ADMIN.
    // Le hash en plus : `toMatchObject` ne vérifiait que l'email et le rôle,
    // et retirer l'omission du hash ne faisait échouer aucun test.
    it("n'expose ni l'email, ni le rôle, ni le hash du mot de passe", async () => {
      prismaMock.user.findUnique.mockResolvedValue(target);

      await service.getPublicProfile('alice', me);

      const [arg] = prismaMock.user.findUnique.mock.calls[0] as [
        { omit: Record<string, boolean> },
      ];
      expect(arg.omit).toMatchObject({
        ...hiddenFields,
        email: true,
        role: true,
      });
    });

    // Un profil privé existe mais n'est pas consultable. Le 403 le dit — c'est
    // un choix assumé face au 404, qui masquerait jusqu'à son existence.
    it("refuse le profil privé de quelqu'un d'autre", async () => {
      prismaMock.user.findUnique.mockResolvedValue({
        ...target,
        isPublic: false,
      });

      await expect(service.getPublicProfile('alice', me)).rejects.toThrow(
        ForbiddenException,
      );
    });

    // Le réglage de confidentialité protège des autres, pas de soi-même :
    // atteindre son propre profil par son username ne doit pas donner un 403.
    it('laisse voir son propre profil même privé', async () => {
      prismaMock.user.findUnique.mockResolvedValue({
        ...target,
        id: me,
        isPublic: false,
      });

      await expect(service.getPublicProfile('seb', me)).resolves.toMatchObject({
        id: me,
      });
    });

    it('rejette un username inconnu', async () => {
      prismaMock.user.findUnique.mockResolvedValue(null);

      await expect(service.getPublicProfile('ghost', me)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('follow', () => {
    it('crée le lien de suivi', async () => {
      prismaMock.user.findUnique.mockResolvedValue(target);
      prismaMock.userFollow.findUnique.mockResolvedValue(null);
      prismaMock.userFollow.create.mockResolvedValue({ id: 1 });

      await service.follow(me, 'alice');

      expect(prismaMock.userFollow.create).toHaveBeenCalledWith({
        data: { followerId: me, followingId: target.id },
      });
    });

    // Sans cette garde, un utilisateur gonflerait son propre compteur
    // d'abonnés — et la contrainte d'unicité ne l'attraperait pas, les deux
    // colonnes ayant simplement la même valeur.
    it('refuse de se suivre soi-même', async () => {
      prismaMock.user.findUnique.mockResolvedValue({ ...target, id: me });

      await expect(service.follow(me, 'seb')).rejects.toThrow(
        ConflictException,
      );
      expect(prismaMock.userFollow.create).not.toHaveBeenCalled();
    });

    it('refuse un suivi en double', async () => {
      prismaMock.user.findUnique.mockResolvedValue(target);
      prismaMock.userFollow.findUnique.mockResolvedValue({ id: 5 });

      await expect(service.follow(me, 'alice')).rejects.toThrow(
        ConflictException,
      );
    });

    it('rejette un utilisateur cible inconnu', async () => {
      prismaMock.user.findUnique.mockResolvedValue(null);

      await expect(service.follow(me, 'ghost')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('unfollow', () => {
    it('supprime le lien par sa clé composite', async () => {
      prismaMock.user.findUnique.mockResolvedValue(target);
      prismaMock.userFollow.findUnique.mockResolvedValue({ id: 5 });

      await service.unfollow(me, 'alice');

      expect(prismaMock.userFollow.delete).toHaveBeenCalledWith({
        where: {
          followerId_followingId: { followerId: me, followingId: target.id },
        },
      });
    });

    it('rejette un lien qui nexiste pas', async () => {
      prismaMock.user.findUnique.mockResolvedValue(target);
      prismaMock.userFollow.findUnique.mockResolvedValue(null);

      await expect(service.unfollow(me, 'alice')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('getMyProjects', () => {
    // L'onglet Projects ne montre que les projets en cours : un projet complété
    // devient un SENT sur la même ligne, il doit donc disparaître d'ici.
    it('ne remonte que les ascensions au statut PROJECT', async () => {
      prismaMock.ascent.findMany.mockResolvedValue([]);

      await service.getMyProjects(me);

      const [arg] = prismaMock.ascent.findMany.mock.calls[0] as [
        { where: Record<string, unknown> },
      ];
      expect(arg.where).toEqual({ userId: me, status: 'PROJECT' });
    });
  });
  describe('getMyBoulders', () => {
    const createdAt = new Date();

    beforeEach(() => {
      prismaMock.boulder.findMany.mockResolvedValue([
        {
          id: 99,
          name: 'Crimpy',
          createdAt,
          angleId: 3,
          angle: { valueDegrees: 40 },
          boulderAngles: [
            { angleId: 2, grade: null },
            { angleId: 3, grade: { rank: 18 } },
            { angleId: 4, grade: { rank: 20 } },
          ],
        },
      ]);
      prismaMock.boulder.count.mockResolvedValue(45);
    });

    const findManyArg = () =>
      (
        prismaMock.boulder.findMany.mock.calls[0] as [
          { where: unknown; orderBy: unknown; skip: number; take: number },
        ]
      )[0];

    // Les miens, et seulement publiés : les brouillons ont leur liste.
    it('ne lit que mes blocs publiés, du plus récent au plus ancien', async () => {
      await service.getMyBoulders(me, {});

      expect(findManyArg().where).toEqual({
        creatorId: me,
        status: BoulderStatus.PUBLIC,
      });
      expect(findManyArg().orderBy).toEqual([
        { createdAt: 'desc' },
        { id: 'desc' },
      ]);
    });

    it("renvoie la cotation effective à l'inclinaison de création", async () => {
      const { data } = await service.getMyBoulders(me, {});

      expect(data).toEqual([
        { id: 99, name: 'Crimpy', angleDegrees: 40, gradeRank: 18, createdAt },
      ]);
    });

    it('pagine', async () => {
      const { meta } = await service.getMyBoulders(me, { page: 2, limit: 20 });

      expect(findManyArg()).toMatchObject({ skip: 20, take: 20 });
      expect(meta).toEqual({ total: 45, page: 2, limit: 20, totalPages: 3 });
    });
  });
});
