import { env } from 'cloudflare:workers';
import type { AstroCookies } from 'astro';

const COOKIE = 'san_session';
const SESSION_DAYS = 14;
const MAX_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000;

const b64url = (u8: Uint8Array) => btoa(String.fromCharCode(...u8)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const fromB64url = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

async function sha256(text: string) {
  return b64url(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))));
}

/** Confere a senha contra ADMIN_PASSWORD_HASH (formato pbkdf2:iterações:sal:hash). */
export async function verifyPassword(password: string) {
  const [scheme, iterations, salt, expected] = (env.ADMIN_PASSWORD_HASH ?? '').split(':');
  if (scheme !== 'pbkdf2' || !iterations || !salt || !expected) return false;
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: fromB64url(salt), iterations: Number(iterations) },
    key,
    256,
  );
  const a = new Uint8Array(bits);
  const b = fromB64url(expected);
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

export async function isRateLimited(ip: string) {
  const row = await env.DB.prepare('SELECT COUNT(*) AS n FROM login_attempts WHERE ip = ? AND at > ?')
    .bind(ip, Date.now() - WINDOW_MS)
    .first<{ n: number }>();
  return (row?.n ?? 0) >= MAX_ATTEMPTS;
}

export async function recordFailedAttempt(ip: string) {
  const now = Date.now();
  await env.DB.batch([
    env.DB.prepare('INSERT INTO login_attempts (ip, at) VALUES (?, ?)').bind(ip, now),
    env.DB.prepare('DELETE FROM login_attempts WHERE at < ?').bind(now - WINDOW_MS),
  ]);
}

export async function createSession(cookies: AstroCookies, secure: boolean) {
  const token = b64url(crypto.getRandomValues(new Uint8Array(32)));
  const now = Date.now();
  const expires = now + SESSION_DAYS * 86_400_000;
  await env.DB.batch([
    env.DB.prepare('INSERT INTO sessions (token_hash, expires_at) VALUES (?, ?)').bind(await sha256(token), expires),
    env.DB.prepare('DELETE FROM sessions WHERE expires_at < ?').bind(now),
  ]);
  cookies.set(COOKIE, token, { httpOnly: true, secure, sameSite: 'lax', path: '/', expires: new Date(expires) });
}

export async function hasSession(cookies: AstroCookies) {
  const token = cookies.get(COOKIE)?.value;
  if (!token) return false;
  const row = await env.DB.prepare('SELECT 1 FROM sessions WHERE token_hash = ? AND expires_at > ?')
    .bind(await sha256(token), Date.now())
    .first();
  return row !== null;
}

export async function destroySession(cookies: AstroCookies) {
  const token = cookies.get(COOKIE)?.value;
  if (token) await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(await sha256(token)).run();
  cookies.delete(COOKIE, { path: '/' });
}
