import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient, Role } from '../src/generated/prisma/client';
import 'dotenv/config';

// `pnpm --filter api db:set-role <username> <USER|ADMIN>` : aucune route ne
// change un rôle, pour qu'aucun compte volé ne puisse se promouvoir. Passer
// par le serveur (railway ssh) est la seule façon (décision du 2026-12-09).
async function main(): Promise<void> {
  const [username, role] = process.argv.slice(2);
  if (!username || !Object.values(Role).includes(role as Role)) {
    throw new Error(
      `Usage: db:set-role <username> <${Object.values(Role).join('|')}>`,
    );
  }

  const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
  const prisma = new PrismaClient({ adapter });
  try {
    const user = await prisma.user.update({
      where: { username },
      data: { role: role as Role },
      select: { username: true, role: true },
    });
    console.log(`✅ ${user.username} is now ${user.role}`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error('❌', error instanceof Error ? error.message : error);
  process.exit(1);
});
