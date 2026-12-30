import { describe, expect, it } from 'vitest';
import { POST as cronPost } from '@/app/api/cron/daily-missions/route';

describe('Cron Security Gate', () => {
  it('rejects cron calls without valid bearer CRON_SECRET', async () => {
    process.env.CRON_SECRET = 'super-secret-cron-token';
    const req = new Request('http://localhost:3140/api/cron/daily-missions', {
      method: 'POST',
      headers: { Authorization: 'Bearer wrong-token' },
    });
    const res = await cronPost(req);
    expect(res.status).toBe(401);
  });
});
