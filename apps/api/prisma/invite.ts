import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client';
import {
  generateInvitationCode,
  hashInvitationCode,
  INVITATION_TTL_MS,
  normalizeEmail,
} from '../src/invitations/invitation-code';
import 'dotenv/config';

// `pnpm --filter api db:invite <email>` : crée une invitation sans passer par
// l'API. Sert au tout premier compte, quand aucun admin n'existe encore pour
// en créer une (décision du 2026-12-09). Ensuite, l'écran Invitations suffit.
async function main(): Promise<void> {
  const email = process.argv[2];
  if (!email?.includes('@')) {
    throw new Error('Usage: db:invite <email>');
  }

  const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
  const prisma = new PrismaClient({ adapter });
  try {
    const code = generateInvitationCode();
    const invitation = await prisma.invitation.create({
      data: {
        email: normalizeEmail(email),
        codeHash: hashInvitationCode(code),
        expiresAt: new Date(Date.now() + INVITATION_TTL_MS),
      },
    });
    // Le seul endroit où le code apparaît : il n'est pas stocké.
    console.log(`✅ Invitation for ${invitation.email}`);
    console.log(`   Code: ${code}`);
    console.log(`   Expires: ${invitation.expiresAt.toISOString()}`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error('❌', error instanceof Error ? error.message : error);
  process.exit(1);
});
