import { describe, expect, it } from 'vitest';
import {
  SEED_PROFILES,
  SEED_SUBJECTS_BY_CHILD,
  SEED_DEFAULT_SCHEDULES,
} from '@/lib/curriculum/seed-data';

describe('Kurikulum Merdeka Seed Data', () => {
  it('defines three children with exact age-appropriate UI modes', () => {
    const bySlug = Object.fromEntries(SEED_PROFILES.map((p) => [p.slug, p]));
    expect(SEED_PROFILES).toHaveLength(3);
    expect(bySlug.lutfi?.uiMode).toBe('JUNIOR');
    expect(bySlug.farid?.uiMode).toBe('JUNIOR');
    expect(bySlug.satria?.uiMode).toBe('SCHOLAR');
  });

  it('includes correct grades and IPAS for both Farid (3 SD) and Lutfi (5 SD), plus IPS for Satria', () => {
    const bySlug = Object.fromEntries(SEED_PROFILES.map((p) => [p.slug, p]));
    expect(bySlug.farid?.gradeLabel).toBe('Kelas 3 SD');
    expect(bySlug.lutfi?.gradeLabel).toBe('Kelas 5 SD');
    expect(bySlug.satria?.gradeLabel).toBe('Kelas 11 SMA IPS');

    const faridSubjects = SEED_SUBJECTS_BY_CHILD.farid.map((s) => s.code);
    expect(faridSubjects).toContain('ipas');
    expect(faridSubjects).toContain('matematika');

    const lutfiSubjects = SEED_SUBJECTS_BY_CHILD.lutfi.map((s) => s.code);
    expect(lutfiSubjects).toContain('ipas');
    expect(lutfiSubjects).toContain('matematika');

    const satriaSubjects = SEED_SUBJECTS_BY_CHILD.satria.map((s) => s.code);
    expect(satriaSubjects).toContain('ekonomi');
    expect(satriaSubjects).toContain('sosiologi');
    expect(satriaSubjects).toContain('geografi');
    expect(satriaSubjects).toContain('sejarah');
    expect(satriaSubjects).toContain('matematika');
  });

  it('provides at least one chapter with core concepts and weekly schedule for every day 0..6', () => {
    for (const slug of ['lutfi', 'farid', 'satria'] as const) {
      const subjects = SEED_SUBJECTS_BY_CHILD[slug];
      expect(subjects.length).toBeGreaterThanOrEqual(4);
      for (const subject of subjects) {
        expect(subject.chapters.length).toBeGreaterThanOrEqual(1);
        expect(subject.chapters.some((c) => c.isActiveThisWeek)).toBe(true);
        for (const ch of subject.chapters) {
          expect(ch.coreConceptsMd.trim().length).toBeGreaterThan(30);
        }
      }

      const schedule = SEED_DEFAULT_SCHEDULES[slug];
      const days = new Set(schedule.map((item) => item.dayOfWeek));
      for (let d = 0; d <= 6; d += 1) {
        expect(days.has(d)).toBe(true);
      }
    }
  });
});
