export interface AppEnvConfig {
  NODE_ENV: 'development' | 'production' | 'test';
  PORT: number;
  DATABASE_URL: string;
  JWT_ACCESS_SECRET: string;
  JWT_ACCESS_EXPIRES_IN: string;
  JWT_REFRESH_SECRET: string;
  JWT_REFRESH_EXPIRES_IN: string;
  FRONTEND_URL: string;
  CORS_ORIGIN: string;
  UPLOAD_DIR: string;
  MAX_FILE_SIZE: number;
}

export function validateEnv(
  config: Record<string, unknown>,
): Record<string, unknown> {
  const nodeEnv = String(config.NODE_ENV || 'development');
  if (!['development', 'production', 'test'].includes(nodeEnv)) {
    throw new Error(`Invalid NODE_ENV: ${nodeEnv}`);
  }

  const port = Number(config.PORT ?? 3000);
  if (!Number.isInteger(port) || port <= 0 || port > 65535) {
    throw new Error(`Invalid PORT: ${String(config.PORT)}`);
  }

  if (nodeEnv !== 'test') {
    if (!config.DATABASE_URL) {
      throw new Error('DATABASE_URL environment variable is required');
    }
    if (!config.JWT_ACCESS_SECRET) {
      throw new Error('JWT_ACCESS_SECRET environment variable is required');
    }
    if (!config.JWT_REFRESH_SECRET) {
      throw new Error('JWT_REFRESH_SECRET environment variable is required');
    }
  }

  return {
    ...config,
    NODE_ENV: nodeEnv,
    PORT: port,
    JWT_ACCESS_SECRET: String(
      config.JWT_ACCESS_SECRET || 'test-only-access-secret-key-min-32-chars',
    ),
    JWT_ACCESS_EXPIRES_IN: String(config.JWT_ACCESS_EXPIRES_IN || '15m'),
    JWT_REFRESH_SECRET: String(
      config.JWT_REFRESH_SECRET || 'test-only-refresh-secret-key-min-32-chars',
    ),
    JWT_REFRESH_EXPIRES_IN: String(config.JWT_REFRESH_EXPIRES_IN || '7d'),
    FRONTEND_URL: String(config.FRONTEND_URL || 'http://localhost:5173'),
    CORS_ORIGIN: String(
      config.CORS_ORIGIN || config.FRONTEND_URL || 'http://localhost:5173',
    ),
    UPLOAD_DIR: String(config.UPLOAD_DIR || 'uploads'),
    MAX_FILE_SIZE: Number(config.MAX_FILE_SIZE ?? 5242880),
  };
}
