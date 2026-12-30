import { describe, expect, it, beforeEach } from 'vitest';
import {
  createFamilySessionToken,
  verifyFamilySessionToken,
  createParentSessionToken,
  verifyParentSessionToken,
  getClientIpKey,
} from '@/lib/auth/session';
import {
  checkAndRecordPinAttempt,
  checkRateLimitedAttempt,
  resetPinLimiterForTest,
} from '@/lib/auth/pin-limiter';
import { parseSafeYouTubeUrl } from '@/lib/youtube/safe-youtube';

describe('Family Session & Parent PIN Security', () => {
  beforeEach(() => {
    process.env.SESSION_SECRET = 'test-secret-key-minimum-32-characters-long';
    resetPinLimiterForTest();
  });

  it('creates and verifies valid family session tokens while rejecting tampering', () => {
    const token = createFamilySessionToken();
    expect(verifyFamilySessionToken(token)).toBe(true);
    expect(verifyFamilySessionToken(`${token}tampered`)).toBe(false);
    expect(verifyFamilySessionToken('invalid.token')).toBe(false);
  });

  it('creates and verifies parent session tokens separately from family tokens', () => {
    const familyToken = createFamilySessionToken();
    const parentToken = createParentSessionToken();
    expect(verifyParentSessionToken(parentToken)).toBe(true);
    expect(verifyParentSessionToken(familyToken)).toBe(false);
  });

  it('locks PIN attempts after 5 consecutive failures per key', () => {
    const ip = '192.168.1.50';
    for (let i = 0; i < 5; i += 1) {
      const res = checkAndRecordPinAttempt(ip, false);
      expect(res.allowed).toBe(i < 4);
    }
    const blocked = checkAndRecordPinAttempt(ip, true);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSec).toBeGreaterThan(0);
  });

  it('resets failure count after a successful PIN check before lockout', () => {
    const ip = '192.168.1.51';
    expect(checkAndRecordPinAttempt(ip, false).allowed).toBe(true);
    expect(checkAndRecordPinAttempt(ip, false).allowed).toBe(true);
    expect(checkAndRecordPinAttempt(ip, true).allowed).toBe(true);
    expect(checkAndRecordPinAttempt(ip, false).allowed).toBe(true);
  });

  it('throws on token signing and rejects verification when SESSION_SECRET is empty in production', () => {
    const env = process.env as Record<string, string | undefined>;
    const prevNodeEnv = env.NODE_ENV;
    const prevSecret = env.SESSION_SECRET;
    try {
      const validToken = createFamilySessionToken();
      env.NODE_ENV = 'production';
      env.SESSION_SECRET = '';

      expect(() => createFamilySessionToken()).toThrow();
      expect(verifyFamilySessionToken(validToken)).toBe(false);
    } finally {
      env.NODE_ENV = prevNodeEnv;
      env.SESSION_SECRET = prevSecret;
    }
  });

  it('locks family auth after 5 failures per IP and locks global bucket after 15 failures across rotating IPs', () => {
    const fixedIp = '10.0.0.10';
    for (let i = 0; i < 5; i += 1) {
      const res = checkRateLimitedAttempt('family', fixedIp, false);
      expect(res.allowed).toBe(i < 4);
    }
    expect(checkRateLimitedAttempt('family', fixedIp, true).allowed).toBe(false);

    resetPinLimiterForTest();

    for (let i = 0; i < 15; i += 1) {
      const res = checkRateLimitedAttempt('family', `10.0.1.${i}`, false);
      expect(res.allowed).toBe(i < 14);
    }
    const globalBlocked = checkRateLimitedAttempt('family', '10.0.1.99', true);
    expect(globalBlocked.allowed).toBe(false);
    expect(globalBlocked.retryAfterSec).toBeGreaterThan(0);
  });

  it('prefers x-real-ip over x-forwarded-for in getClientIpKey', () => {
    const reqWithRealIp = new Request('http://localhost:3140/api/auth/family', {
      headers: {
        'x-real-ip': '203.0.113.5',
        'x-forwarded-for': '198.51.100.1, 10.0.0.2',
      },
    });
    expect(getClientIpKey(reqWithRealIp)).toBe('203.0.113.5');

    const reqWithForwarded = new Request('http://localhost:3140/api/auth/family', {
      headers: {
        'x-forwarded-for': '198.51.100.9, 10.0.0.2',
      },
    });
    expect(getClientIpKey(reqWithForwarded)).toBe('198.51.100.9');
  });
});

describe('Safe YouTube URL Validator', () => {
  it('converts watch and youtu.be URLs to youtube-nocookie embed URLs', () => {
    const fromShort = parseSafeYouTubeUrl('https://youtu.be/dQw4w9WgXcQ');
    expect(fromShort.ok).toBe(true);
    if (fromShort.ok) {
      expect(fromShort.videoId).toBe('dQw4w9WgXcQ');
      expect(fromShort.embedUrl).toBe(
        'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0&modestbranding=1&playsinline=1'
      );
    }

    const fromWatch = parseSafeYouTubeUrl(
      'https://www.youtube.com/watch?v=M7lc1UVf-VE&list=PL123'
    );
    expect(fromWatch.ok).toBe(true);
    if (fromWatch.ok) {
      expect(fromWatch.videoId).toBe('M7lc1UVf-VE');
    }
  });

  it('rejects YouTube Shorts unless allowShorts is explicitly enabled', () => {
    const blocked = parseSafeYouTubeUrl(
      'https://www.youtube.com/shorts/abc12345678'
    );
    expect(blocked.ok).toBe(false);

    const allowed = parseSafeYouTubeUrl(
      'https://www.youtube.com/shorts/abc12345678',
      { allowShorts: true }
    );
    expect(allowed.ok).toBe(true);
  });

  it('rejects non-YouTube domains and malformed IDs', () => {
    expect(parseSafeYouTubeUrl('https://evil-youtube.com/watch?v=dQw4w9WgXcQ').ok).toBe(false);
    expect(parseSafeYouTubeUrl('javascript:alert(1)').ok).toBe(false);
    expect(parseSafeYouTubeUrl('https://youtu.be/too-short').ok).toBe(false);
  });
});
