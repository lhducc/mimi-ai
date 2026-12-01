import { request, type FullConfig } from '@playwright/test';
import { mkdirSync } from 'node:fs';

/**
 * Logs each demo account in ONCE per test run through the real API and saves the session cookie
 * (Playwright storageState). Specs reuse it instead of logging in per test, so parallel workers do not
 * trip the production login rate limit (which stays enabled).
 */
export const ACCOUNTS = ['customer@cinestar.local', 'staff@cinestar.local', 'admin@cinestar.local'] as const;
export const authFile = (email: string) => `e2e/.auth/${email.split('@')[0]}.json`;

export default async function globalSetup(config: FullConfig) {
  const baseURL = config.projects[0].use.baseURL!;
  mkdirSync('e2e/.auth', { recursive: true });
  for (const email of ACCOUNTS) {
    const ctx = await request.newContext({ baseURL });
    const res = await ctx.post('/api/auth/login', { data: { email, password: 'Demo@12345' } });
    if (!res.ok()) throw new Error(`global-setup: login ${email} failed with ${res.status()}`);
    await ctx.storageState({ path: authFile(email) });
    await ctx.dispose();
  }
}
