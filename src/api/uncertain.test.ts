import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { errorToast } from '@/test/error-toast';

import { UNCERTAIN_ERROR_MESSAGE } from './error-toast';
import { ApiError, isUncertainChange, SessionLostError } from './errors';
import { handleError } from './handle-error';
import { getQueryClient } from './query-client';
import { CHECKING_MESSAGE, confirmLost, UNCERTAIN_REREAD_MS } from './uncertain';

const lost = (route = 'POST hosts') => new ApiError(0, 'TIMEOUT', '', route);

describe('isUncertainChange', () => {
  it.each([
    [lost(), true],
    [new ApiError(0, 'NETWORK', '', 'DELETE me/gifts/:id'), true],
    [new ApiError(0, 'TIMEOUT', '', 'GET hosts/:id'), false],
    // S3 올리기 · 재발급 잠금은 우리 서버의 변경이 아니다
    [new ApiError(0, 'NETWORK', '', 'PUT s3'), false],
    [new ApiError(0, 'TIMEOUT', '', 'LOCK dd-refresh'), false],
    [new ApiError(400, 'HOST_400_20', '', 'POST hosts'), false],
    [new TypeError('x'), false],
  ])('%s → %s', (error, expected) => {
    expect(isUncertainChange(error)).toBe(expected);
  });

  it('공용 토스트는 "다시 시도"가 아니라 결과를 확인하라고 한다', () => {
    handleError(lost());
    expect(errorToast).toHaveBeenCalledWith(UNCERTAIN_ERROR_MESSAGE, 'mutation:TIMEOUT');
  });
});

describe('confirmLost — 끊긴 변경을 조회로 확인', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it('변경은 한 번만 보내고, 늦게 반영돼도 몇 번 다시 읽어 성공으로 잇는다', async () => {
    const send = vi.fn().mockRejectedValue(lost());
    const check = vi
      .fn<() => Promise<string | null>>()
      .mockRejectedValueOnce(lost('GET hosts/:id'))
      .mockResolvedValueOnce(null)
      .mockResolvedValue('done');
    const result = confirmLost(send, check)('body');
    await vi.runAllTimersAsync();
    await expect(result).resolves.toBe('done');
    expect(send).toHaveBeenCalledTimes(1);
    expect(send.mock.calls[0]![0]).toBe('body');
    expect(check).toHaveBeenCalledTimes(3);
    expect(check).toHaveBeenCalledWith('body');
    expect(errorToast).toHaveBeenCalledWith(CHECKING_MESSAGE, 'mutation:CHECKING');
  });

  it('끝까지 확인하지 못하면 원래 에러를 던진다', async () => {
    const error = lost();
    const result = confirmLost(
      () => Promise.reject(error),
      () => Promise.resolve(null),
    )(undefined);
    const thrown = expect(result).rejects.toBe(error);
    await vi.runAllTimersAsync();
    await thrown;
  });

  it('응답이 온 실패(4xx)는 확인하지 않는다', async () => {
    const error = new ApiError(400, 'Gift_400_3', '', 'POST gifts/:token/accept');
    const check = vi.fn();
    await expect(confirmLost(() => Promise.reject(error), check)(undefined)).rejects.toBe(error);
    expect(check).not.toHaveBeenCalled();
  });

  it('확인하다 세션을 잃으면 바로 멈춘다', async () => {
    const check = vi.fn().mockRejectedValue(new SessionLostError());
    await expect(confirmLost(() => Promise.reject(lost()), check)(undefined)).rejects.toThrow();
    expect(check).toHaveBeenCalledTimes(1);
  });
});

describe('공통 처리 — 끊긴 변경 뒤 보이는 조회를 다시 읽는다(주문 승인 · 취소 등 모든 변경)', () => {
  const qc = getQueryClient();
  beforeEach(() => {
    vi.useFakeTimers();
    vi.spyOn(console, 'warn').mockImplementation(() => {});
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    qc.clear();
  });
  const fail = (error: unknown, meta?: Record<string, unknown>) =>
    qc
      .getMutationCache()
      .build(qc, { mutationFn: () => Promise.reject(error), meta })
      .execute(undefined)
      .catch(() => {});

  it('바로 한 번, 서버가 늦게 끝낼 수 있어 조금 뒤 한 번 더', async () => {
    const invalidate = vi.spyOn(qc, 'invalidateQueries');
    await fail(lost('POST events/:id/orders/:uuid/approve'));
    expect(invalidate).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(UNCERTAIN_REREAD_MS);
    expect(invalidate).toHaveBeenCalledTimes(2);
  });

  it('응답이 온 실패와 `meta.rereadOnLost: false`는 다시 읽지 않는다', async () => {
    const invalidate = vi.spyOn(qc, 'invalidateQueries');
    await fail(new ApiError(400, 'Order_400_3', '', 'POST x'));
    await fail(lost('POST me/orders'), { rereadOnLost: false });
    await vi.runAllTimersAsync();
    expect(invalidate).not.toHaveBeenCalled();
  });
});
