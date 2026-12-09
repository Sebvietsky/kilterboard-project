import { Test, TestingModule } from '@nestjs/testing';
import { FeedbackService } from './feedback.service';
import { PrismaService } from '../prisma/prisma.service';
import { CreateFeedbackDto } from './dto/create-feedback.dto';
import { FeedbackKind } from '../generated/prisma/client';

const prismaMock = {
  feedback: { create: jest.fn() },
};

const dto: CreateFeedbackDto = {
  kind: FeedbackKind.IDEA,
  message: 'Le bouton Log ne répond plus',
  recentScreens: ['/boulder/12'],
  recentErrors: [
    {
      method: 'POST',
      path: '/ascents',
      status: 500,
      at: '2026-12-09T10:00:00Z',
    },
    { method: 'GET', path: '/boulders/12', at: '2026-12-09T10:00:05Z' },
  ],
  appVersion: '0.1.0',
  osVersion: '27.0',
};

describe('FeedbackService', () => {
  let service: FeedbackService;

  beforeEach(async () => {
    jest.clearAllMocks();
    prismaMock.feedback.create.mockResolvedValue({ id: 1 });

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FeedbackService,
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();

    service = module.get(FeedbackService);
  });

  // Le rapport appartient au compte du token : le corps ne porte pas
  // d'auteur, personne ne signale au nom d'un autre.
  it('rattache le rapport à l’utilisateur du token', async () => {
    await service.create(7, dto);

    expect(prismaMock.feedback.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ userId: 7 }) as unknown,
      }),
    );
  });

  it('enregistre la sorte du retour', async () => {
    await service.create(7, dto);

    expect(prismaMock.feedback.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ kind: FeedbackKind.IDEA }) as unknown,
      }),
    );
  });

  // Un échec sans réponse s'écrit avec un statut null, et non sans clé :
  // tous les rapports se lisent de la même façon.
  it('enregistre un échec sans réponse avec un statut null', async () => {
    await service.create(7, dto);

    const [arg] = prismaMock.feedback.create.mock.calls[0] as [
      { data: { recentErrors: unknown[] } },
    ];
    expect(arg.data.recentErrors).toEqual([
      {
        method: 'POST',
        path: '/ascents',
        status: 500,
        at: dto.recentErrors[0].at,
      },
      {
        method: 'GET',
        path: '/boulders/12',
        status: null,
        at: dto.recentErrors[1].at,
      },
    ]);
  });

  it('ne renvoie que l’id du rapport', async () => {
    await expect(service.create(7, dto)).resolves.toEqual({ id: 1 });
    expect(prismaMock.feedback.create).toHaveBeenCalledWith(
      expect.objectContaining({ select: { id: true } }),
    );
  });
});
