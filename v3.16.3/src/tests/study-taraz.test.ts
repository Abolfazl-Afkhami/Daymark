import { describe, it, expect } from 'vitest';
import {
  validateTaraz,
  computeNormalizedTaraz,
  calculateTestMetrics,
} from '@/domain/study/study-engine';

describe('Study Engine & Exam Taraz Suite', () => {
  const GHALAMCHI_CEILING = 8283;
  const MAZE_CEILING = 13400;

  it('rejects taraz exceeding institute ceiling and accepts valid taraz', () => {
    // Ghalamchi tests
    expect(validateTaraz(7500, GHALAMCHI_CEILING)).toBe(true);
    expect(validateTaraz(8283, GHALAMCHI_CEILING)).toBe(true);
    expect(validateTaraz(8284, GHALAMCHI_CEILING)).toBe(false);
    expect(validateTaraz(-5, GHALAMCHI_CEILING)).toBe(false);

    // Maze tests
    expect(validateTaraz(12000, MAZE_CEILING)).toBe(true);
    expect(validateTaraz(13400, MAZE_CEILING)).toBe(true);
    expect(validateTaraz(13401, MAZE_CEILING)).toBe(false);
  });

  it('computes unified normalized taraz on 0-10,000 scale', () => {
    // Ghalamchi full ceiling 8283 -> 10,000
    expect(computeNormalizedTaraz(8283, GHALAMCHI_CEILING)).toBe(10000);

    // Maze full ceiling 13400 -> 10,000
    expect(computeNormalizedTaraz(13400, MAZE_CEILING)).toBe(10000);

    // Half ceiling in Maze: 6700 / 13400 -> 5000
    expect(computeNormalizedTaraz(6700, MAZE_CEILING)).toBe(5000);

    // 7000 in Ghalamchi: Math.round((7000 / 8283) * 10000) = 8451
    expect(computeNormalizedTaraz(7000, GHALAMCHI_CEILING)).toBe(8451);
  });

  it('computes standard 1/3 negative marking percentage accurately', () => {
    const res = calculateTestMetrics({
      totalQuestions: 30,
      correctCount: 20,
      wrongCount: 6,
      durationMinutes: 45,
    });
    // Raw percentage: 20/30 = 66.7%
    expect(res.rawPercentage).toBe(66.7);
    // Net percentage: (20*3 - 6) / 90 = 54/90 = 60.0%
    expect(res.netPercentage).toBe(60.0);
    // Average seconds per question: (45*60)/30 = 90 sec
    expect(res.secondsPerQuestion).toBe(90);
  });
});
