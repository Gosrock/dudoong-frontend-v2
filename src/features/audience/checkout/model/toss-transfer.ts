import type { Account, MyOrderDetail } from '@/api/order/schema';

import { isCompleteAccount } from './payment';

/**
 * 토스 송금(tech-decisions §22 "토스 송금 링크"). 주문을 만든 뒤에만 연다(B23).
 * 비공식 스킴이라 예고 없이 바뀔 수 있다 — 화면은 늘 계좌 복사를 같이 둔다.
 */

/**
 * `bankCode`(금융결제원 3자리, `GET /api/v2/banks`) → 토스 스킴 `bank` 값. 토스가 공개한 목록은 없다.
 *
 * - **근거 있음**: 공개 저장소 `leewonjunlee-eng/bill-ion-hsk`(`public/banks.js` · `test/banks.test.mjs`)가 2026-11-02 Android
 *   실기기에서 은행이 채워졌다고 기록한 표기. 같은 기록에서 "국민은행" · "농협은행" · "기업은행" · "K뱅크"는 토스가 에러를 냈다 —
 *   서버 `bankName`을 그대로 넣지 않는 이유다. **두둥이 실기기로 확인한 값은 아니다**(QA CHK-7)
 * - **추정**: 실기기 기록은 없고 공개 목록 여럿(`ivLis-Studio/nearclip` `spec/kinds.py` · `yeoziphab/jujeom` `src/lib/banks.ts` ·
 *   `areuhappy1/app` `toss.ts`)이 같은 이름을 쓴다
 * - 자료가 없는 은행(012 지역농·축협 · 050 저축은행 · 064 산림조합)은 넣지 않는다 → 링크가 없어 [토스간편송금]을 숨긴다
 */
const TOSS_BANK: Readonly<Record<string, string>> = {
  // 근거 있음(다른 프로젝트의 실기기 기록)
  '003': '기업',
  '004': '국민',
  '007': '수협',
  '011': '농협',
  '020': '우리',
  '023': 'SC제일',
  '031': '대구', // iM뱅크
  '032': '부산',
  '045': '새마을',
  '048': '신협',
  '071': '우체국',
  '081': '하나',
  '088': '신한',
  '089': '케이뱅크',
  '090': '카카오뱅크',
  '092': '토스뱅크',
  // 추정(공개 목록끼리 일치, 실기기 기록 없음)
  '002': '산업',
  '027': '씨티',
  '034': '광주',
  '035': '제주',
  '037': '전북',
  '039': '경남',
};

/**
 * `supertoss://send?bank=&accountNo=&amount=`. 금액은 서버 `totalAmount`(정수 원), 계좌번호는 숫자만.
 * 은행을 모르거나(`bankCode` null · 표에 없음) 계좌가 비었거나 금액이 0 이하면 `null` — 토스 송금을 보이지 않는다
 */
export function tossTransferLink(
  account: Account | null | undefined,
  amount: number,
): string | null {
  if (!isCompleteAccount(account)) return null;
  if (!Number.isSafeInteger(amount) || amount <= 0) return null;
  const bank = account.bankCode ? TOSS_BANK[account.bankCode] : undefined;
  const accountNo = account.accountNumber.replace(/\D/g, '');
  if (!bank || accountNo === '') return null;
  return `supertoss://send?${new URLSearchParams({ bank, accountNo, amount: String(amount) }).toString()}`;
}

/** 주문의 토스 송금 링크. 토스 송금을 고른 **승인 대기** 주문만 — 승인 · 거절 · 취소된 주문에 송금을 권하지 않는다 */
export function orderTossLink(
  order: Pick<MyOrderDetail, 'status' | 'paymentChannel' | 'payment'>,
): string | null {
  if (order.status !== 'PENDING_APPROVE' || order.paymentChannel !== 'TOSS_TRANSFER') return null;
  return tossTransferLink(order.payment?.account, order.payment?.totalAmount ?? 0);
}

/**
 * 방금 만든 주문의 토스를 완료 화면에서 **한 번만** 자동으로 연다. 주소(`?created=1`)로 판단하면 새로고침 · 뒤로가기마다 다시 열리므로
 * 메모리에만 둔다(새로고침하면 사라진다). 체크아웃이 주문 성공 + 금액 일치를 확인한 뒤에만 예약한다
 */
let autoOpenOrder: string | null = null;

export function reserveTossAutoOpen(orderUuid: string) {
  autoOpenOrder = orderUuid;
}

/** 이 주문이 예약돼 있었는지. 읽으면 예약은 사라진다(다른 주문이어도 — 지나간 예약을 남기지 않는다) */
export function takeTossAutoOpen(orderUuid: string): boolean {
  const reserved = autoOpenOrder === orderUuid;
  autoOpenOrder = null;
  return reserved;
}
