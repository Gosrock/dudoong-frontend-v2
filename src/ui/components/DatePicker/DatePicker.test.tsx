import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { TimePicker } from '../TimePicker/TimePicker';
import { DatePicker } from './DatePicker';

/** 실제로 이어 치는 것은 e2e `hosting-event.spec`(jsdom에는 날짜 칸 입력이 없다) */
describe('날짜 칸의 연도 자리(코드 전수 리뷰 2-7)', () => {
  it('max를 주지 않으면 9999-12-31 — 연도가 네 자리에서 월로 넘어간다', () => {
    render(<DatePicker aria-label="날짜" max={undefined} />);
    expect(screen.getByLabelText('날짜')).toHaveAttribute('max', '9999-12-31');
  });

  it('준 max는 그대로, 시각 칸에는 붙이지 않는다', () => {
    render(
      <>
        <DatePicker aria-label="날짜" max="2026-12-31" />
        <TimePicker aria-label="시각" />
      </>,
    );
    expect(screen.getByLabelText('날짜')).toHaveAttribute('max', '2026-12-31');
    expect(screen.getByLabelText('시각')).not.toHaveAttribute('max');
  });
});
