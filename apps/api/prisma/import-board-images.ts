import { PrismaPg } from '@prisma/adapter-pg';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import 'dotenv/config';
import { PrismaClient } from '../src/generated/prisma/client';
import { BOARD_IMAGES_DIR, boardImageFile } from '../src/boards/board-images';

/**
 * Télécharge les images des sets de prises (`board_size_images`, remplie par
 * `db:import-catalog`) dans `BOARD_IMAGES_DIR`, que l'API sert ensuite.
 *
 * Source : le dépôt public de boardsesh, qui les conserve depuis la fermeture
 * du backend Kilter (mars 2026). Jamais commitées (droits Kilter, comme le
 * catalogue) ; usage privé, réservé aux amis de Seb (décision du 2026-12-07).
 *
 * Idempotent : un fichier déjà présent n'est pas retéléchargé.
 *
 * `pnpm --filter api db:import-board-images`
 */

const SOURCE_URL =
  'https://raw.githubusercontent.com/marcodejongh/boardsesh/main/packages/web/public/images/kilter';

// Signature d'un PNG : une page d'erreur servie en 200 ne doit pas finir sur
// le disque sous un nom en `.png`.
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47]);

async function download(kilterPath: string, target: string): Promise<void> {
  const response = await fetch(`${SOURCE_URL}/${kilterPath}`);
  if (!response.ok) {
    throw new Error(`${kilterPath} : HTTP ${response.status}`);
  }
  const bytes = Buffer.from(await response.arrayBuffer());
  if (!bytes.subarray(0, PNG_SIGNATURE.length).equals(PNG_SIGNATURE)) {
    throw new Error(`${kilterPath} : ce n'est pas un PNG`);
  }
  writeFileSync(target, bytes);
}

async function main(prisma: PrismaClient): Promise<void> {
  const images = await prisma.boardSizeImage.findMany({
    select: { kilterPath: true },
  });
  if (images.length === 0) {
    throw new Error('Aucune image en base : lancer d’abord db:import-catalog');
  }

  mkdirSync(BOARD_IMAGES_DIR, { recursive: true });
  for (const { kilterPath } of images) {
    const target = join(BOARD_IMAGES_DIR, boardImageFile(kilterPath));
    if (existsSync(target)) {
      console.log(`= ${kilterPath} (déjà présente)`);
      continue;
    }
    await download(kilterPath, target);
    console.log(`✅ ${kilterPath}`);
  }
}

if (require.main === module) {
  const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
  const prisma = new PrismaClient({ adapter });
  main(prisma)
    .then(() => console.log(`✅ Board images in ${BOARD_IMAGES_DIR}`))
    .catch((error) => {
      console.error('❌ Import échoué :', error);
      process.exit(1);
    })
    .finally(() => prisma.$disconnect());
}
