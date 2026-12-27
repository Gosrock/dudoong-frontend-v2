import { describe, expect, it, vi } from 'vitest';

import { errorToast } from '@/test/error-toast';

import {
  errorMessageOf,
  FALLBACK_ERROR_MESSAGE,
  toastError,
  VALIDATION_ERROR_MESSAGE,
} from './error-toast';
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
    ['BAD_REQUEST', '{"email":"비어 있을 수 없습니다"}'],
    ['BAD_REQUEST', 'Bad Request'],
    ['GLOBAL_400_1', '검증 오류'],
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

describe('서버 문구 그대로, 보여 줄 수 없는 것만 덮어쓴다(Backend #1122)', () => {
  it.each([
    ['Event_400_1', 'Host Not Auth Event.', '이 공연을 관리할 권한이 없어요.'],
    ['IssuedTicket_400_1', 'Not Auth', '내 티켓이 아니에요.'],
    [
      'Redisson_500_1',
      'can not get redisson lock',
      '요청이 몰려 처리하지 못했어요. 잠시 후 다시 시도해 주세요.',
    ],
    ['Ticket_Item_400_1', '재고가 부족합니다. ( … )', '남은 티켓이 부족해요.'],
    [
      'Ticket_Item_400_15',
      '값을 비우려면 null 대신 clear 에 …',
      '티켓 입력값을 다시 확인해 주세요.',
    ],
    ['Option_400_1', 'x', '옵션 답변을 다시 확인해 주세요.'],
    ['AUTH_401_2', 'x', '로그인이 필요해요.'],
    ['GLOBAL_500_2', 'x', FALLBACK_ERROR_MESSAGE],
    ['AOP_500_1', 'x', FALLBACK_ERROR_MESSAGE],
    ['INFRA_500_1', 'x', FALLBACK_ERROR_MESSAGE],
    ['Order_409_1', 'x', FALLBACK_ERROR_MESSAGE],
    ['Ticket_Item_409_1', 'x', FALLBACK_ERROR_MESSAGE],
    ['USER_409_1', 'x', FALLBACK_ERROR_MESSAGE],
    ['FEIGN_400_1', 'x', FALLBACK_ERROR_MESSAGE],
    ['KAKAO_KOE320', 'x', FALLBACK_ERROR_MESSAGE],
  ])('%s', (code, reason, shown) => {
    expect(errorMessageOf(new ApiError(400, code, reason))).toBe(shown);
  });

  it('합니다체는 그대로 보여 준다', () => {
    const reason = '같은 주문을 처리하고 있습니다. 잠시 후 주문내역을 확인해 주세요.';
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
