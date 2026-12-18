import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load backend/.env regardless of which directory Node is started from
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const rawOrigins =
  process.env.CLIENT_ORIGIN || 'http://localhost:5173,http://127.0.0.1:5173';

const parsedPort = Number(process.env.PORT);

export const env = {
  port: Number.isInteger(parsedPort) && parsedPort > 0 ? parsedPort : 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  clientOrigins: rawOrigins
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  mongoUri: (process.env.MONGO_URI || '').trim(),
  jwtSecret: (process.env.JWT_SECRET || '').trim(),
  jwtExpiresIn: (process.env.JWT_EXPIRES_IN || '7d').trim(),
};

const MONGO_PLACEHOLDERS = ['<username>', '<password>', '<cluster-url>'];

/**
 * Returns the first unreplaced placeholder in MONGO_URI, or null if none exist.
 */
export function getMongoUriIssue() {
  if (!env.mongoUri) {
    return 'MONGO_URI is empty in backend/.env.';
  }
  const found = MONGO_PLACEHOLDERS.find((token) =>
    env.mongoUri.includes(token)
  );
  if (found) {
    return `MONGO_URI in backend/.env still contains placeholder "${found}".`;
  }
  return null;
}

/**
 * Checks whether MONGO_URI has been replaced with a real connection string.
 */
export function isMongoUriConfigured() {
  return getMongoUriIssue() === null;
}

/**
 * Checks whether JWT_SECRET is set and not a placeholder value.
 */
export function isJwtSecretConfigured() {
  return (
    Boolean(env.jwtSecret) &&
    !env.jwtSecret.startsWith('replace-with-') &&
    env.jwtSecret.length >= 16
  );
}
