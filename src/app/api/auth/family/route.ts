import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { z } from 'zod';
import {
  FAMILY_COOKIE_NAME,
  DEVICE_PROFILE_COOKIE_NAME,
  createFamilySessionToken,
  getClientIpKey,
  getCookieOptions,
  safeCompareSecret,
} from '@/lib/auth/session';
import { checkRateLimitedAttempt } from '@/lib/auth/pin-limiter';

const LoginSchema = z.object({
  accessCode: z.string().min(1).max(64),
  deviceProfile: z.enum(['lutfi', 'farid', 'satria', 'shared']).optional(),
});

export async function POST(request: Request) {
  try {
    const ipKey = getClientIpKey(request);
    const body = await request.json();
    const parsed = LoginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Kode akses keluarga wajib diisi.' },
        { status: 400 }
      );
    }

    const expected = process.env.FAMILY_ACCESS_CODE ?? '';
    const isValid = safeCompareSecret(parsed.data.accessCode.trim(), expected);
    const rate = checkRateLimitedAttempt('family', ipKey, isValid);

    if (!rate.allowed) {
      return NextResponse.json(
        {
          error: `Terlalu banyak percobaan kode akses salah. Coba lagi dalam ${rate.retryAfterSec} detik.`,
          retryAfterSec: rate.retryAfterSec,
        },
        { status: 429 }
      );
    }

    if (!isValid) {
      return NextResponse.json(
        { error: 'Kode akses keluarga tidak cocok.' },
        { status: 401 }
      );
    }

    const cookieStore = await cookies();
    cookieStore.set(
      FAMILY_COOKIE_NAME,
      createFamilySessionToken(90),
      getCookieOptions(90 * 24 * 60 * 60)
    );

    if (parsed.data.deviceProfile && parsed.data.deviceProfile !== 'shared') {
      cookieStore.set(
        DEVICE_PROFILE_COOKIE_NAME,
        parsed.data.deviceProfile,
        getCookieOptions(90 * 24 * 60 * 60)
      );
    } else if (parsed.data.deviceProfile === 'shared') {
      cookieStore.delete(DEVICE_PROFILE_COOKIE_NAME);
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: 'Permintaan tidak dapat diproses.' },
      { status: 400 }
    );
  }
}

export async function DELETE() {
  const cookieStore = await cookies();
  cookieStore.delete(FAMILY_COOKIE_NAME);
  cookieStore.delete(DEVICE_PROFILE_COOKIE_NAME);
  return NextResponse.json({ ok: true });
}
