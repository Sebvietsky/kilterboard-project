import { Module } from '@nestjs/common';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { ConfigModule } from '@nestjs/config';
import { BouldersModule } from './boulders/boulders.module';
import { AscentsModule } from './ascents/ascents.module';
import { SessionsModule } from './sessions/sessions.module';
import { UsersModule } from './users/users.module';
import { PlaylistsModule } from './playlists/playlists.module';
import { AdminModule } from './admin/admin.module';
import { GradesModule } from './grades/grades.module';
import { BoardsModule } from './boards/boards.module';
import { FeedbackModule } from './feedback/feedback.module';
import { ThrottlerModule } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard';
import { InvitationsModule } from './invitations/invitations.module';
import { validateEnv } from './config/env.validation';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate: validateEnv,
    }),
    ThrottlerModule.forRoot([
      {
        ttl: 60000,
        limit: 10,
      },
    ]),
    PrismaModule,
    AuthModule,
    BouldersModule,
    AscentsModule,
    SessionsModule,
    UsersModule,
    PlaylistsModule,
    AdminModule,
    GradesModule,
    BoardsModule,
    FeedbackModule,
    InvitationsModule,
  ],
  controllers: [],
  // App privée : chaque route exige un token, sauf @Public().
  providers: [{ provide: APP_GUARD, useClass: JwtAuthGuard }],
})
export class AppModule {}
