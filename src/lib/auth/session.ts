import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

export const FAMILY_COOKIE_NAME = 'kyzamtar_family_session';
export const PARENT_COOKIE_NAME = 'kyzamtar_parent_session';
export const DEVICE_PROFILE_COOKIE_NAME = 'kyzamtar_device_profile';

function getSecret(): string {
  const configured = process.env.SESSION_SECRET?.trim();
  if (configured) {
    return configured;
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error('SESSION_SECRET wajib diisi di lingkungan production.');
  }
  return 'fallback-dev-only-secret-change-in-production-env';
}

function signPayload(payload: string): string {
  const sig = crypto
    .createHmac('sha256', getSecret())
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

function verifySignedPayload(token: string | undefined, expectedScope: string): boolean {
  if (!token) return false;
  const parts = token.split('.');
  if (parts.length !== 3) return false;
  const [scope, expStr, providedSig] = parts;
  if (scope !== expectedScope) return false;

  const exp = Number(expStr);
  if (!Number.isFinite(exp) || Date.now() > exp) return false;

  let expectedToken: string;
  try {
    expectedToken = signPayload(`${scope}.${expStr}`);
  } catch {
    return false;
  }
  const expectedSig = expectedToken.split('.')[2];
  if (!expectedSig || !providedSig) return false;

  const a = Buffer.from(providedSig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function createFamilySessionToken(ttlDays = 90): string {
  const exp = Date.now() + ttlDays * 24 * 60 * 60 * 1000;
  return signPayload(`family.${exp}`);
}

export function verifyFamilySessionToken(token: string | undefined): boolean {
  return verifySignedPayload(token, 'family');
}

export function createParentSessionToken(ttlMinutes = 60): string {
  const exp = Date.now() + ttlMinutes * 60 * 1000;
  return signPayload(`parent.${exp}`);
}

export function verifyParentSessionToken(token: string | undefined): boolean {
  return verifySignedPayload(token, 'parent');
}

export function safeCompareSecret(input: string, expected: string): boolean {
  if (!expected) return false;
  const a = Buffer.from(input);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function getCookieOptions(maxAgeSeconds: number) {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: maxAgeSeconds,
  };
}

export async function hasValidFamilyAccess(): Promise<boolean> {
  const requireGate = Boolean(process.env.FAMILY_ACCESS_CODE?.trim());
  if (!requireGate) return true;
  const cookieStore = await cookies();
  const familyToken = cookieStore.get(FAMILY_COOKIE_NAME)?.value;
  const parentToken = cookieStore.get(PARENT_COOKIE_NAME)?.value;
  return (
    verifyFamilySessionToken(familyToken) ||
    verifyParentSessionToken(parentToken)
  );
}

export async function requireFamilyApiSession(): Promise<NextResponse | null> {
  const ok = await hasValidFamilyAccess();
  if (ok) return null;
  return NextResponse.json(
    { error: 'Sesi keluarga diperlukan. Silakan masuk terlebih dahulu.' },
    { status: 401 }
  );
}

export function getClientIpKey(request: Request): string {
  const realIp = request.headers.get('x-real-ip')?.trim();
  if (realIp) return realIp;
  const forwarded = request.headers
    .get('x-forwarded-for')
    ?.split(',')[0]
    ?.trim();
  return forwarded || 'local-client';
}
