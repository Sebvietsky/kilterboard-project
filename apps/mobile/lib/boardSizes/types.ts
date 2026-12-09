// Formes de `GET /board-sizes` et `GET /board-sizes/:id` (module `boards`).
export interface BoardSizeSummary {
  id: number;
  name: string;
}

// Prise dans le cadre d'une taille, en coordonnées Kilter (y vers le haut).
export interface BoardSizeHold {
  id: number;
  holdCode: string;
  x: number;
  y: number;
  ledPosition: number;
}

// Image d'un set de prises (formes réelles), cadrée exactement sur le cadre
// de la taille. `url` est relative à l'API.
export interface BoardSizeImage {
  set: 'BOLT_ONS' | 'SCREW_ONS'; // = enum Prisma HoldSet
  url: string;
}

export interface BoardSize {
  id: number;
  name: string;
  edgeLeft: number;
  edgeRight: number;
  edgeBottom: number;
  edgeTop: number;
  holds: BoardSizeHold[];
  images: BoardSizeImage[];
}
