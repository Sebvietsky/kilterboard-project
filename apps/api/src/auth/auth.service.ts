import {
  BadRequestException,
  Injectable,
  ConflictException,
  UnauthorizedException,
} from '@nestjs/common';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { PrismaService } from '../prisma/prisma.service';
import * as bcrypt from 'bcrypt';
import { TokenService } from './token.service';
import { AuthTokens } from '../common/interfaces/auth-tokens.interface';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { User } from '../generated/prisma/client';
import {
  hashInvitationCode,
  normalizeEmail,
} from '../invitations/invitation-code';

// Même message pour un code inconnu, expiré, utilisé ou donné à un autre
// email : le distinguer aiderait qui essaie des codes.
export const INVALID_INVITATION_MESSAGE = 'Invalid or expired invitation code.';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private tokenService: TokenService,
  ) {}

  // Inscription sur invitation (décision du 2026-12-09). Le code se vérifie
  // avant les doublons : sans code valide, on n'apprend même pas qu'un compte
  // existe.
  async register(
    dto: RegisterDto,
  ): Promise<{ success: true; message: string }> {
    const invitation = await this.prisma.invitation.findFirst({
      where: {
        codeHash: hashInvitationCode(dto.inviteCode),
        email: normalizeEmail(dto.email),
        usedAt: null,
        expiresAt: { gt: new Date() },
      },
      select: { id: true },
    });
    if (!invitation) {
      throw new BadRequestException(INVALID_INVITATION_MESSAGE);
    }

    const existingUser: User | null = await this.prisma.user.findFirst({
      where: {
        OR: [{ email: dto.email }, { username: dto.username }],
      },
    });

    if (existingUser) {
      throw new ConflictException(
        'Registration failed. Please check your credentials.',
      );
    }
    const passwordHash = await bcrypt.hash(dto.password, 10);

    // Compte et code consommé ensemble. L'écriture est conditionnée à
    // `usedAt: null` : de deux inscriptions simultanées avec le même code,
    // une seule passe, l'autre annule son compte.
    await this.prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          username: dto.username,
          email: dto.email,
          passwordHash,
        },
        select: { id: true },
      });
      const { count } = await tx.invitation.updateMany({
        where: { id: invitation.id, usedAt: null },
        data: { usedAt: new Date(), usedById: user.id },
      });
      if (count !== 1) {
        throw new BadRequestException(INVALID_INVITATION_MESSAGE);
      }
    });

    return { success: true, message: 'Account created successfully' };
  }

  async login(dto: LoginDto): Promise<AuthTokens> {
    const identifier: boolean = dto.identifier.includes('@');

    const user: User | null = await this.prisma.user.findFirst({
      where: {
        ...(identifier
          ? { email: dto.identifier }
          : { username: dto.identifier }),
      },
    });

    if (!user) {
      throw new UnauthorizedException(
        'Login failed. Please check your credentials',
      );
    }

    // verifier avec bcrypt
    const isMatchingPassword = await bcrypt.compare(
      dto.password,
      user.passwordHash,
    );

    if (!isMatchingPassword) {
      throw new UnauthorizedException(
        'Login failed. Please check your credentials',
      );
    }

    // si ok générer 2 token : access token (short period of time) +  refresh token (longer) en bdd
    const { accessToken, refreshToken } =
      await this.tokenService.generateTokens(user);

    return { accessToken, refreshToken };
  }

  async logoutUser(userId: number, refreshToken: string): Promise<void> {
    await this.tokenService.deleteRefreshToken(userId, refreshToken);
  }

  async refreshToken(refreshTokenDto: RefreshTokenDto): Promise<AuthTokens> {
    const token = refreshTokenDto.refreshToken;

    if (!token) throw new UnauthorizedException('Refresh token not provided');

    // On charge l'utilisateur directement depuis la DB en incluant le user associé,
    // évitant une seconde requête pour récupérer ses informations
    const existingToken = await this.prisma.refreshToken.findFirst({
      where: { token },
      include: { user: true },
    });
    if (!existingToken)
      throw new UnauthorizedException('Invalid Refresh token');

    // Vérification de l'expiration côté serveur (double sécurité avec la date en DB)
    if (existingToken.expiresAt < new Date()) {
      await this.prisma.refreshToken.delete({
        where: { id: existingToken.id },
      });
      throw new UnauthorizedException('Invalid Refresh token');
    }

    const { accessToken, refreshToken } =
      await this.tokenService.generateTokens(existingToken.user, existingToken);

    return { accessToken, refreshToken };
  }
}
