import { describe, expect, it } from 'vitest';
import { isSafeOfficialUrl } from '@/lib/security/safe-urls';

describe('Official Kemendikdasmen URL Allowlist', () => {
  it('allows HTTPS official root and subdomain URLs', () => {
    expect(isSafeOfficialUrl('https://murid.kemendikdasmen.go.id/modul')).toBe(
      true
    );
    expect(isSafeOfficialUrl('https://kemendikdasmen.go.id/')).toBe(true);
    expect(isSafeOfficialUrl('https://buku.pendidikan.go.id/pdf')).toBe(true);
    expect(isSafeOfficialUrl('https://static-sc.cloudapp.web.id/book.pdf')).toBe(
      true
    );
  });

  it('rejects suffix-spoofed domains, non-HTTPS, and malformed URLs', () => {
    expect(isSafeOfficialUrl('https://evilpendidikan.go.id/phish')).toBe(false);
    expect(isSafeOfficialUrl('https://fakekemendikdasmen.go.id/x')).toBe(false);
    expect(isSafeOfficialUrl('https://sub.static-sc.cloudapp.web.id/x')).toBe(
      false
    );
    expect(isSafeOfficialUrl('http://murid.kemendikdasmen.go.id/modul')).toBe(
      false
    );
    expect(isSafeOfficialUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeOfficialUrl(null)).toBe(false);
  });
});
