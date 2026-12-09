import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';

// L'app est privée (décision du 2026-12-09) : le JwtAuthGuard est global, et
// une route sans compte doit le dire. Réservé à login, register et refresh.
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
