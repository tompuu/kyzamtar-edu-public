import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import {
  PARENT_COOKIE_NAME,
  verifyParentSessionToken,
} from '@/lib/auth/session';
import { listNineRouterModels } from '@/lib/ai/ninerouter';

export async function GET() {
  const cookieStore = await cookies();
  if (!verifyParentSessionToken(cookieStore.get(PARENT_COOKIE_NAME)?.value)) {
    return NextResponse.json(
      { error: 'Akses ditolak. Masukkan PIN orang tua.' },
      { status: 403 }
    );
  }

  const status = await listNineRouterModels();
  return NextResponse.json(status, { status: status.ok ? 200 : 502 });
}
