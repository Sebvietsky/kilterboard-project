// Contexte joint à un retour, bug ou idée (décisions du 2026-12-09) : le
// grimpeur dit ce qu'il a vu, l'app dit où il était et ce qui a échoué. Il ne
// sait pas quelle requête a posé problème, et le bug visible vient souvent
// d'une erreur un peu plus tôt : d'où les derniers éléments et non le seul
// dernier.
//
// En mémoire seulement : un rechargement de l'app repart de zéro, ce qui
// suffit pour un bug qu'on signale dans la foulée. Pas de store zustand :
// rien ne s'affiche à partir de ces tampons.

// Même limite que l'API (`MAX_RECENT_ITEMS` du DTO).
export const MAX_RECENT_ITEMS = 5;

// L'écran des retours ne s'enregistre pas : le bouton est sur le profil, et
// l'écran utile est celui d'avant.
export const FEEDBACK_PATH = '/feedback';

const HTTP_METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] as const;
type HttpMethod = (typeof HTTP_METHODS)[number];

export type RecentError = {
  method: HttpMethod;
  path: string;
  // null : aucune réponse (réseau coupé, timeout).
  status: number | null;
  at: string;
};

const screens: string[] = [];
const errors: RecentError[] = [];

function push<T>(buffer: T[], item: T): void {
  buffer.push(item);
  if (buffer.length > MAX_RECENT_ITEMS) buffer.shift();
}

export function recordScreen(path: string): void {
  if (path === FEEDBACK_PATH || screens.at(-1) === path) return;
  push(screens, path);
}

function isHttpMethod(method: string): method is HttpMethod {
  return (HTTP_METHODS as readonly string[]).includes(method);
}

export function recordError(
  method: string | undefined,
  path: string,
  status: number | null,
): void {
  const normalized = (method ?? 'GET').toUpperCase();
  if (!isHttpMethod(normalized)) return;
  push(errors, {
    method: normalized,
    path: path.slice(0, 300), // = MaxLength du DTO
    status,
    at: new Date().toISOString(),
  });
}

// Copies : le rapport part avec l'état du moment du tap.
export function recentDiagnostics(): {
  recentScreens: string[];
  recentErrors: RecentError[];
} {
  return { recentScreens: [...screens], recentErrors: [...errors] };
}
