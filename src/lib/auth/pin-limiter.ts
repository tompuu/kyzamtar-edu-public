interface AttemptRecord {
  failures: number;
  lockedUntilMs: number;
}

const MAX_FAILURES_PER_IP = 5;
const MAX_FAILURES_GLOBAL = 15;
const LOCK_DURATION_MS = 5 * 60 * 1000;
const attempts = new Map<string, AttemptRecord>();

function evaluateAttempt(
  key: string,
  isValid: boolean,
  maxFailures: number,
  nowMs: number
): { allowed: boolean; retryAfterSec: number } {
  const existing = attempts.get(key) ?? { failures: 0, lockedUntilMs: 0 };

  if (existing.lockedUntilMs > nowMs) {
    return {
      allowed: false,
      retryAfterSec: Math.ceil((existing.lockedUntilMs - nowMs) / 1000),
    };
  }

  if (isValid) {
    attempts.delete(key);
    return { allowed: true, retryAfterSec: 0 };
  }

  const nextFailures = existing.failures + 1;
  if (nextFailures >= maxFailures) {
    const lockedUntilMs = nowMs + LOCK_DURATION_MS;
    attempts.set(key, { failures: nextFailures, lockedUntilMs });
    return {
      allowed: false,
      retryAfterSec: Math.ceil(LOCK_DURATION_MS / 1000),
    };
  }

  attempts.set(key, { failures: nextFailures, lockedUntilMs: 0 });
  return { allowed: true, retryAfterSec: 0 };
}

export function checkAndRecordPinAttempt(
  key: string,
  isValid: boolean,
  nowMs: number = Date.now()
): { allowed: boolean; retryAfterSec: number } {
  return evaluateAttempt(key, isValid, MAX_FAILURES_PER_IP, nowMs);
}

/**
 * Checks both per-IP and global failure buckets so spoofed proxy headers
 * cannot bypass brute-force lockout across a small family deployment.
 */
export function checkRateLimitedAttempt(
  scope: 'pin' | 'family',
  ipKey: string,
  isValid: boolean,
  nowMs: number = Date.now()
): { allowed: boolean; retryAfterSec: number } {
  const ipResult = evaluateAttempt(
    `${scope}:${ipKey}`,
    isValid,
    MAX_FAILURES_PER_IP,
    nowMs
  );
  const globalResult = evaluateAttempt(
    `${scope}:__global`,
    isValid,
    MAX_FAILURES_GLOBAL,
    nowMs
  );

  if (!ipResult.allowed || !globalResult.allowed) {
    return {
      allowed: false,
      retryAfterSec: Math.max(ipResult.retryAfterSec, globalResult.retryAfterSec),
    };
  }
  return { allowed: true, retryAfterSec: 0 };
}

export function resetPinLimiterForTest(): void {
  attempts.clear();
}
