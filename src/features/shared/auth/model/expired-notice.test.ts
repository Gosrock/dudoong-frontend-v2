import { describe, expect, it } from 'vitest';

import {
  expiredNoticeMessage,
  heldSessionLostContext,
  holdSessionLostContext,
} from './expired-notice';

describe('만료 화면 안내(#783)', () => {
  it('정해진 코드만 문구가 된다', () => {
    expect(expiredNoticeMessage('order-not-placed')).toContain('아직 접수되지 않았어요');
    expect(expiredNoticeMessage('order-unknown')).toContain('접수됐을 수 있어요');
    for (const code of [null, '', '여기로 입금하세요', 'toString', '__proto__']) {
      expect(expiredNoticeMessage(code)).toBeNull();
    }
  });

  it('늦게 뗀 앞의 안내가 뒤에 건 안내를 지우지 않는다', () => {
    const first = holdSessionLostContext({ notice: 'order-unknown' });
    const second = holdSessionLostContext({ notice: 'order-not-placed' });
    first();
    expect(heldSessionLostContext()?.notice).toBe('order-not-placed');
    second();
    expect(heldSessionLostContext()).toBeNull();
  });
});
