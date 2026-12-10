import { execSync } from 'child_process';
import path from 'path';

/**
 * Runs once before the whole Vitest session. Creates a throwaway SQLite
 * database that mirrors the Prisma schema so integration tests hit a real
 * database (not mocks) without touching the development database.
 */
export default function globalSetup(): void {
  const cwd = path.resolve(__dirname, '..');
  execSync('npx prisma db push --skip-generate --force-reset', {
    cwd,
    stdio: 'inherit',
    env: {
      ...process.env,
      DATABASE_URL: 'file:./test.db',
    },
  });
}
