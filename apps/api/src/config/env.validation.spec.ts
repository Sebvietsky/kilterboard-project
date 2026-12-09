import { MIN_PRODUCTION_SECRET_LENGTH, validateEnv } from './env.validation';

const devEnv = {
  NODE_ENV: 'development',
  DATABASE_URL: 'postgresql://localhost:5432/kilterboard',
  ACCESS_TOKEN_SECRET: 'dev',
};

const strongSecret = 'x'.repeat(MIN_PRODUCTION_SECRET_LENGTH);

describe('validateEnv', () => {
  it('accepte un environnement de développement complet', () => {
    expect(validateEnv(devEnv)).toBe(devEnv);
  });

  // Une variable oubliée chez l'hébergeur doit empêcher le démarrage, et non
  // donner des 500 à la première requête.
  it.each(['DATABASE_URL', 'ACCESS_TOKEN_SECRET'])(
    'refuse de démarrer sans %s',
    (name) => {
      expect(() => validateEnv({ ...devEnv, [name]: '' })).toThrow(name);
    },
  );

  it('refuse un secret court en production, l’accepte en développement', () => {
    const prod = { ...devEnv, NODE_ENV: 'production' };
    expect(() => validateEnv(prod)).toThrow('ACCESS_TOKEN_SECRET');
    expect(() =>
      validateEnv({ ...prod, ACCESS_TOKEN_SECRET: strongSecret }),
    ).not.toThrow();
  });

  it('refuse un NODE_ENV inconnu', () => {
    expect(() => validateEnv({ ...devEnv, NODE_ENV: 'prod' })).toThrow(
      'NODE_ENV',
    );
  });

  it('liste tous les problèmes d’un coup', () => {
    expect(() => validateEnv({ PORT: 'abc' })).toThrow(
      /DATABASE_URL[\s\S]*ACCESS_TOKEN_SECRET[\s\S]*PORT/,
    );
  });
});
