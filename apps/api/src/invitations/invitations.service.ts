import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateInvitationDto,
  InvitationCreatedDto,
  InvitationDto,
  InvitationStatus,
} from './dto/invitation.dto';
import {
  generateInvitationCode,
  hashInvitationCode,
  INVITATION_TTL_MS,
} from './invitation-code';

@Injectable()
export class InvitationsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(
    adminId: number,
    dto: CreateInvitationDto,
  ): Promise<InvitationCreatedDto> {
    const code = generateInvitationCode();
    const invitation = await this.prisma.invitation.create({
      data: {
        email: dto.email,
        codeHash: hashInvitationCode(code),
        createdById: adminId,
        expiresAt: new Date(Date.now() + INVITATION_TTL_MS),
      },
      select: { id: true, email: true, expiresAt: true },
    });
    return { ...invitation, code };
  }

  async findAll(): Promise<InvitationDto[]> {
    const invitations = await this.prisma.invitation.findMany({
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        email: true,
        expiresAt: true,
        usedAt: true,
        createdAt: true,
        usedBy: { select: { username: true } },
      },
    });
    const now = Date.now();
    return invitations.map(({ usedBy, ...invitation }) => ({
      ...invitation,
      status: invitationStatus(invitation, now),
      usedByUsername: usedBy?.username ?? null,
    }));
  }

  // Retirer un code envoyé à la mauvaise personne. Un code utilisé reste :
  // il dit qui a invité qui.
  async revoke(id: number): Promise<void> {
    const { count } = await this.prisma.invitation.deleteMany({
      where: { id, usedAt: null },
    });
    if (count === 0) {
      throw new NotFoundException('Invitation not found or already used.');
    }
  }
}

export function invitationStatus(
  invitation: { usedAt: Date | null; expiresAt: Date },
  now: number,
): InvitationStatus {
  if (invitation.usedAt) return 'USED';
  return invitation.expiresAt.getTime() <= now ? 'EXPIRED' : 'PENDING';
}
