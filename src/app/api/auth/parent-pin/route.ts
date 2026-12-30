import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { z } from 'zod';
import {
  PARENT_COOKIE_NAME,
  createParentSessionToken,
  getClientIpKey,
  getCookieOptions,
  safeCompareSecret,
  verifyParentSessionToken,
} from '@/lib/auth/session';
import { checkRateLimitedAttempt } from '@/lib/auth/pin-limiter';

const PinSchema = z.object({
  pin: z.string().min(4).max(12),
});

export async function GET() {
  const cookieStore = await cookies();
  const token = cookieStore.get(PARENT_COOKIE_NAME)?.value;
  return NextResponse.json({ unlocked: verifyParentSessionToken(token) });
}

export async function POST(request: Request) {
  try {
    const ipKey = getClientIpKey(request);
    const body = await request.json();
    const parsed = PinSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'PIN orang tua harus 4 sampai 12 karakter.' },
        { status: 400 }
      );
    }

    const expected = process.env.PARENT_PIN ?? '';
    const isValid = safeCompareSecret(parsed.data.pin.trim(), expected);
    const rate = checkRateLimitedAttempt('pin', ipKey, isValid);

    if (!rate.allowed) {
      return NextResponse.json(
        {
          error: `Terlalu banyak percobaan PIN salah. Coba lagi dalam ${rate.retryAfterSec} detik.`,
          retryAfterSec: rate.retryAfterSec,
        },
        { status: 429 }
      );
    }

    if (!isValid) {
      return NextResponse.json(
        { error: 'PIN orang tua tidak sesuai.' },
        { status: 401 }
      );
    }

    const cookieStore = await cookies();
    cookieStore.set(
      PARENT_COOKIE_NAME,
      createParentSessionToken(60),
      getCookieOptions(60 * 60)
    );
    return NextResponse.json({ ok: true, unlocked: true });
  } catch {
    return NextResponse.json(
      { error: 'Permintaan tidak valid.' },
      { status: 400 }
    );
  }
}

export async function DELETE() {
  const cookieStore = await cookies();
  cookieStore.delete(PARENT_COOKIE_NAME);
  return NextResponse.json({ ok: true, unlocked: false });
}
