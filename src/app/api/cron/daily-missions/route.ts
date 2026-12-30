import { NextResponse } from 'next/server';
import { getOrGenerateTodayMission } from '@/lib/ai/mission-generator';
import { safeCompareSecret } from '@/lib/auth/session';

export async function POST(request: Request) {
  const authHeader = request.headers.get('authorization') ?? '';
  const token = authHeader.startsWith('Bearer ')
    ? authHeader.slice('Bearer '.length).trim()
    : '';
  const expected = process.env.CRON_SECRET ?? '';

  if (!safeCompareSecret(token, expected)) {
    return NextResponse.json({ error: 'Akses cron ditolak.' }, { status: 401 });
  }

  const results: Array<{ child: string; ok: boolean; sourceMode?: string }> = [];
  for (const slug of ['lutfi', 'farid', 'satria']) {
    try {
      const mission = await getOrGenerateTodayMission(slug);
      results.push({
        child: slug,
        ok: Boolean(mission),
        sourceMode: mission?.sourceMode,
      });
    } catch {
      results.push({ child: slug, ok: false });
    }
  }

  return NextResponse.json({ ok: true, results });
}
