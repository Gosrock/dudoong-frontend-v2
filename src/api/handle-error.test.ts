import { describe, expect, it, vi } from 'vitest';

import { sentEvents } from '@/test/analytics';
import { errorToast } from '@/test/error-toast';

import { FALLBACK_ERROR_MESSAGE, toastError, VALIDATION_ERROR_MESSAGE } from './error-toast';
import { ApiError, SessionLostError } from './errors';
import { handleError, handlersFrom } from './handle-error';

describe('handleError', () => {
  it('표에 있는 코드는 그 처리만 하고 토스트하지 않는다', () => {
    const a = vi.fn();
    const b = vi.fn();
    const e = new ApiError(400, 'Order_400_22', '입금자명');
    handleError(e, { Order_400_22: a, Order_400_23: b });
    expect(a).toHaveBeenCalledWith(e);
    expect(b).not.toHaveBeenCalled();
    expect(errorToast).not.toHaveBeenCalled();
  });

  it('표에 없으면 공용 토스트(reason), id는 mutation:<코드>', () => {
    handleError(new ApiError(400, 'Order_400_24', '취소할 수 없어요'), { Order_400_22: vi.fn() });
    expect(errorToast).toHaveBeenCalledWith('취소할 수 없어요', 'mutation:Order_400_24');
  });

  it('reason이 비었거나 ApiError가 아니면 고정 문구', () => {
    handleError(new ApiError(0, 'NETWORK', ''));
    expect(errorToast).toHaveBeenLastCalledWith(FALLBACK_ERROR_MESSAGE, 'mutation:NETWORK');
    handleError(new TypeError('boom'));
    expect(errorToast).toHaveBeenLastCalledWith(FALLBACK_ERROR_MESSAGE, 'mutation:UNKNOWN');
  });

  it.each([
    ['BAD_REQUEST', '{"email":"필수 항목을 입력해 주세요."}'],
    ['BAD_REQUEST', '요청을 처리할 수 없어요. 입력한 내용을 다시 확인해 주세요.'],
    ['GLOBAL_400_1', '입력한 내용을 다시 확인해 주세요.'],
  ])('검증 실패(%s)는 reason(%s)이 아니라 고정 문구', (code, reason) => {
    handleError(new ApiError(400, code, reason));
    expect(errorToast).toHaveBeenCalledWith(VALIDATION_ERROR_MESSAGE, `mutation:${code}`);
  });

  it('세션 상실은 아무것도 하지 않는다(표·otherwise도 부르지 않는다)', () => {
    const handler = vi.fn();
    const otherwise = vi.fn();
    handleError(new SessionLostError(), { SESSION_LOST: handler }, { otherwise });
    expect(handler).not.toHaveBeenCalled();
    expect(otherwise).not.toHaveBeenCalled();
    expect(errorToast).not.toHaveBeenCalled();
  });

  it('otherwise가 있으면 표에 없는 에러를 토스트 대신 맡는다', () => {
    const otherwise = vi.fn();
    const e = new ApiError(500, 'X', 'x');
    handleError(e, {}, { otherwise });
    expect(otherwise).toHaveBeenCalledWith(e);
    expect(errorToast).not.toHaveBeenCalled();
  });

  it('프로토타입 키·ApiError가 아닌 값은 표와 맞추지 않는다', () => {
    const handler = vi.fn();
    handleError(new ApiError(400, 'toString', ''), {});
    handleError(null, { toString: handler });
    expect(handler).not.toHaveBeenCalled();
    expect(errorToast).toHaveBeenCalledTimes(2);
  });
});

describe('서버 문구 그대로', () => {
  it('서버 reason을 바꾸지 않고 보여 준다', () => {
    const reason = '같은 주문을 처리하고 있어요. 잠시 후 주문내역을 확인해 주세요.';
    toastError(new ApiError(400, 'Order_400_26', reason));
    expect(errorToast).toHaveBeenCalledWith(reason, 'mutation:Order_400_26');
  });

  it('세션 상실은 알리지 않는다', () => {
    toastError(new SessionLostError());
    expect(errorToast).not.toHaveBeenCalled();
  });
});

describe('handlersFrom', () => {
  const TABLE = {
    Option_400_1: { field: 'name', message: '이름을 확인해 주세요' },
    Option_400_2: { field: 'price', message: '금액을 확인해 주세요' },
  } as const;

  it('표의 값·코드·에러로 처리기를 만든다', () => {
    const onCode = vi.fn();
    const e = new ApiError(400, 'Option_400_2', '금액');
    handleError(e, handlersFrom(TABLE, onCode));
    expect(onCode).toHaveBeenCalledExactlyOnceWith(TABLE.Option_400_2, 'Option_400_2', e);
    expect(errorToast).not.toHaveBeenCalled();
  });

  it('다른 처리기와 펼쳐 합칠 수 있고, 표에 없는 코드는 공용 토스트', () => {
    const onCode = vi.fn();
    const ended = vi.fn();
    const handlers = { ...handlersFrom(TABLE, onCode), Event_400_17: ended };
    handleError(new ApiError(400, 'Event_400_17', '끝난 공연'), handlers);
    expect(ended).toHaveBeenCalledOnce();
    handleError(new ApiError(400, 'Option_400_9', '다른 실패'), handlers);
    expect(onCode).not.toHaveBeenCalled();
    expect(errorToast).toHaveBeenCalledWith('다른 실패', 'mutation:Option_400_9');
  });
});

describe('통계(error_shown)', () => {
  const sent = (code: string) => ['error_shown', { error_code: code }];

  it('토스트 · 표의 처리 · 화면이 맡는 것 모두 한 실패에 한 번', () => {
    const e = new ApiError(400, 'Order_400_9', '김두둥 님의 주문은 취소할 수 없어요');
    handleError(e, { Order_400_9: toastError });
    toastError(e);
    handleError(new ApiError(400, 'Event_400_2', ''), { Event_400_2: () => {} });
    handleError(new ApiError(0, 'NETWORK', ''), {}, { otherwise: () => {} });
    expect(sentEvents()).toEqual([sent('Order_400_9'), sent('Event_400_2'), sent('NETWORK')]);
  });

  it('다시 실패하면 또 세고, 코드 모양이 아니면 UNKNOWN', () => {
    toastError(new ApiError(400, 'Order_400_9', ''));
    toastError(new ApiError(400, 'Order_400_9', ''));
    toastError(new ApiError(400, '이상한 값', ''));
    toastError(new TypeError('boom'));
    expect(sentEvents()).toEqual([
      sent('Order_400_9'),
      sent('Order_400_9'),
      sent('UNKNOWN'),
      sent('UNKNOWN'),
    ]);
  });

  it('세션 상실은 세지 않는다', () => {
    handleError(new SessionLostError());
    toastError(new SessionLostError());
    expect(sentEvents()).toEqual([]);
  });
});
