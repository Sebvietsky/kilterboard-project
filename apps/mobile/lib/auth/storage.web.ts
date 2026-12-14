// Version web de `storage.ts`, choisie par Metro sur le web : expo-secure-store
// n'existe pas dans un navigateur.
//
// `localStorage` et non un cookie `httpOnly` (décision du 2026-12-14) : l'API
// et le site sont sur deux domaines, et Safari (donc Bluefy) bloque les
// cookies entre domaines. Le prix : un script injecté dans la page pourrait
// lire le token. Acceptable tant que l'app est privée, et que l'app n'affiche
// jamais de HTML venu des utilisateurs. Si l'app devient publique : API sur
// un sous-domaine du site, cookie `httpOnly`, protection CSRF.
const REFRESH_TOKEN_KEY = 'kilterboard.refreshToken';

export const authStorage = {
  async getRefreshToken(): Promise<string | null> {
    return localStorage.getItem(REFRESH_TOKEN_KEY);
  },

  async setRefreshToken(token: string): Promise<void> {
    localStorage.setItem(REFRESH_TOKEN_KEY, token);
  },

  async clearRefreshToken(): Promise<void> {
    localStorage.removeItem(REFRESH_TOKEN_KEY);
  },
};
