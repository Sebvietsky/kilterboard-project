import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { JwtAuthGuard } from './jwt-auth.guard';
import { IS_PUBLIC_KEY, Public } from '../decorators/public.decorator';

// Contexte HTTP minimal : un handler et sa classe, pour la lecture des
// métadonnées, et une requête avec ses en-têtes.
function contextFor(
  handler: () => void,
  authorization?: string,
): ExecutionContext {
  const request = { headers: { authorization } };
  return {
    getHandler: () => handler,
    getClass: () => class {},
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;
}

describe('JwtAuthGuard', () => {
  const jwtService = { verifyAsync: jest.fn() };
  const guard = new JwtAuthGuard(
    jwtService as unknown as JwtService,
    new Reflector(),
  );

  beforeEach(() => jest.clearAllMocks());

  // Décision du 2026-12-09 : l'app est privée, toute route exige un token.
  it('refuse une route ordinaire sans token', async () => {
    await expect(guard.canActivate(contextFor(() => {}))).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('laisse passer une route @Public() sans token', async () => {
    class Controller {
      @Public()
      login() {}
    }
    // Le handler tel que Nest le lit : la fonction de la méthode.
    const login = Object.getOwnPropertyDescriptor(Controller.prototype, 'login')
      ?.value as () => void;
    expect(Reflect.getMetadata(IS_PUBLIC_KEY, login)).toBe(true);

    await expect(guard.canActivate(contextFor(login))).resolves.toBe(true);
    expect(jwtService.verifyAsync).not.toHaveBeenCalled();
  });

  it('accepte un token valide', async () => {
    jwtService.verifyAsync.mockResolvedValue({ userId: 1 });

    await expect(
      guard.canActivate(contextFor(() => {}, 'Bearer abc')),
    ).resolves.toBe(true);
  });
});
