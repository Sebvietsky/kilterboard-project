import { basename, join } from 'node:path';

/**
 * Images des sets de prises (`board_size_images`) : téléchargées par
 * `db:import-board-images` dans un dossier hors dépôt (droits Kilter, comme
 * le catalogue), puis servies en statique par l'API (`main.ts`).
 *
 * Le dossier est relatif au répertoire de lancement (`apps/api`, d'où partent
 * les scripts pnpm et l'API), ou fixé par `BOARD_IMAGES_DIR`.
 */
export const BOARD_IMAGES_DIR =
  process.env.BOARD_IMAGES_DIR ??
  join(process.cwd(), 'storage', 'board-images');

export const BOARD_IMAGES_ROUTE = '/board-images';

// Nom du fichier sur disque : le dernier segment du chemin Kilter, unique
// (`45-1.png` = combinaison taille, layout et set).
export function boardImageFile(kilterPath: string): string {
  return basename(kilterPath);
}

// Chemin relatif renvoyé au client : l'API ne connaît pas son URL publique,
// le client la préfixe avec la sienne.
export function boardImageUrl(kilterPath: string): string {
  return `${BOARD_IMAGES_ROUTE}/${boardImageFile(kilterPath)}`;
}
