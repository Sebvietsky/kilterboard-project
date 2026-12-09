import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import {
  FeedbackCreatedDto,
  CreateFeedbackDto,
} from './dto/create-feedback.dto';

@Injectable()
export class FeedbackService {
  constructor(private readonly prisma: PrismaService) {}

  async create(
    userId: number,
    dto: CreateFeedbackDto,
  ): Promise<FeedbackCreatedDto> {
    return this.prisma.feedback.create({
      data: {
        userId,
        kind: dto.kind,
        message: dto.message,
        recentScreens: dto.recentScreens,
        // Objets simples pour la colonne JSON ; un statut absent devient null,
        // pour qu'un échec sans réponse se lise pareil dans tous les rapports.
        recentErrors: dto.recentErrors.map(({ method, path, status, at }) => ({
          method,
          path,
          status: status ?? null,
          at,
        })),
        appVersion: dto.appVersion,
        osVersion: dto.osVersion,
      },
      select: { id: true },
    });
  }
}
