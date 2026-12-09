// Vérifie l'environnement au démarrage (`ConfigModule.forRoot({ validate })`).
// Sans elle, une variable oubliée chez l'hébergeur ne se voit qu'à la
// première requête : sans ACCESS_TOKEN_SECRET, l'API démarre et chaque login
// renvoie 500. Mieux vaut un déploiement qui refuse de démarrer.

const NODE_ENVS = ['development', 'production', 'test'];

// Un secret HMAC (HS256) se devine hors ligne à partir d'un seul token : en
// production, au moins 32 caractères (`openssl rand -base64 48`).
export const MIN_PRODUCTION_SECRET_LENGTH = 32;

function nonEmpty(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

export function validateEnv(
  config: Record<string, unknown>,
): Record<string, unknown> {
  const problems: string[] = [];

  const nodeEnv = config.NODE_ENV;
  if (
    nodeEnv !== undefined &&
    (typeof nodeEnv !== 'string' || !NODE_ENVS.includes(nodeEnv))
  ) {
    problems.push(`NODE_ENV must be one of ${NODE_ENVS.join(', ')}`);
  }

  if (!nonEmpty(config.DATABASE_URL)) {
    problems.push('DATABASE_URL is required');
  }

  const secret = config.ACCESS_TOKEN_SECRET;
  if (!nonEmpty(secret)) {
    problems.push('ACCESS_TOKEN_SECRET is required');
  } else if (
    nodeEnv === 'production' &&
    secret.length < MIN_PRODUCTION_SECRET_LENGTH
  ) {
    problems.push(
      `ACCESS_TOKEN_SECRET must be at least ${MIN_PRODUCTION_SECRET_LENGTH} characters in production`,
    );
  }

  // Chaîne quand elle vient de process.env, nombre si on la passe en test.
  const port = config.PORT;
  const validPort =
    typeof port === 'number'
      ? Number.isInteger(port)
      : typeof port === 'string' && /^\d+$/.test(port);
  if (port !== undefined && !validPort) {
    problems.push('PORT must be a number');
  }

  if (problems.length > 0) {
    throw new Error(`Invalid environment:\n- ${problems.join('\n- ')}`);
  }
  return config;
}
