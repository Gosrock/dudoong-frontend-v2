import { describe, expect, it } from 'vitest';

import type { SelfCheckInPreview } from '@/api/check-in/schema';
import { SelfCheckInPreviewSchema } from '@/api/check-in/schema';

import { previewStep } from './self-check-in-preview';

const preview = (...states: string[]): SelfCheckInPreview =>
  SelfCheckInPreviewSchema.parse({
    event: { eventId: 1, name: '공연', posterImageUrl: null, startAt: '2026.10.17 19:00' },
    tickets: states.map((state, i) => ({
      ticketUuid: `t${i}`,
      issuedTicketNo: `T${i}`,
      ticketName: '일반',
      ownerName: '김두둥',
      state,
      enteredAt: state === 'ALREADY_ENTERED' ? '2026.10.17 18:40' : null,
    })),
  });

describe('previewStep — 미리보기 → 첫 화면', () => {
  it('섞이면 입장할 수 있는 티켓만', () => {
    expect(previewStep(preview('CANCELED', 'ENTERABLE', 'GIFT_PENDING'))).toMatchObject({
      kind: 'confirm',
      ticket: { ticketUuid: 't1', entrance: 'BEFORE' },
    });
    expect(previewStep(preview('ENTERABLE', 'ALREADY_ENTERED', 'ENTERABLE'))).toMatchObject({
      kind: 'select',
      candidates: [{ ticketUuid: 't0' }, { ticketUuid: 't2' }],
    });
  });

  it.each([
    [['CANCELED', 'ALREADY_ENTERED', 'GIFT_PENDING'], 'GIFT_PENDING', 'T2'],
    [['CANCELED', 'ALREADY_ENTERED', 'ALREADY_ENTERED'], 'ALREADY_ENTERED', 'T1'],
    [['CANCELED', 'CANCELED'], 'CANCELED', 'T1'],
    [[], 'OTHER_EVENT', null],
  ])('%j → %s(서버 PQ-5와 같은 순서)', (states, result, no) => {
    const step = previewStep(preview(...states));
    if (step.kind !== 'result') throw new Error(step.kind);
    expect(step.view.result).toBe(result);
    expect(step.view.ticket?.issuedTicketNo ?? null).toBe(no);
  });

  it('이미 입장이면 입장 시각을 보인다', () => {
    expect(previewStep(preview('ALREADY_ENTERED'))).toMatchObject({
      view: { description: '2026.10.17 18:40에 입장했어요.' },
    });
  });

  it('모르는 상태만 있으면 단정하지 않고 확인 단계(서버가 정한다)', () => {
    expect(previewStep(preview('CANCELED', 'SOMETHING_NEW'))).toEqual({
      kind: 'confirm',
      ticket: null,
    });
  });
});
