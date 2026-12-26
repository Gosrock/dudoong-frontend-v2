import { describe, expect, it } from 'vitest';

import { formatDday } from './Chip';

describe('formatDday', () => {
  it('0은 D-day', () => expect(formatDday(0)).toBe('D-day'));
  it('남은 날', () => expect(formatDday(7)).toBe('D-7'));
  it('지난 날', () => expect(formatDday(-2)).toBe('D+2'));
});
