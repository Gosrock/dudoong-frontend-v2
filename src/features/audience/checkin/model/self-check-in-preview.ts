import type { CheckInTicket, SelfCheckInPreview } from '@/api/check-in/schema';
import {
  type CheckInResultView,
  checkInResultView,
} from '@/features/shared/checkin-result/model/checkin-result';

export type SelfCheckInEvent = SelfCheckInPreview['event'];
type PreviewTicket = SelfCheckInPreview['tickets'][number];

export type PreviewStep =
  /** 입장할 티켓이 한 장 — 그 티켓을 보이고 [입장하기]. null이면 티켓을 모른다(모르는 상태뿐) — 토큰만 보내 서버가 정한다 */
  | { kind: 'confirm'; ticket: CheckInTicket | null }
  /** 두 장 이상 — 바로 고르기 */
  | { kind: 'select'; candidates: CheckInTicket[] }
  /** 입장할 수 있는 티켓이 없다 — 입장 요청 없이 결과 화면 */
  | { kind: 'result'; view: Extract<CheckInResultView, { kind: 'result' }> };

const ENTRANCE = {
  ENTERABLE: 'BEFORE',
  GIFT_PENDING: 'BEFORE',
  ALREADY_ENTERED: 'DONE',
  CANCELED: 'CANCELED',
  UNKNOWN: 'UNKNOWN',
} as const satisfies Record<PreviewTicket['state'], CheckInTicket['entrance']>;

const toTicket = ({ state, ...t }: PreviewTicket): CheckInTicket => ({
  ...t,
  // 미리보기는 주문자(선물 보낸 사람일 수 있다)를 주지 않는다
  buyerName: null,
  entrance: ENTRANCE[state],
});

/**
 * 미리보기(PQ-5b) → 첫 화면. 상태가 섞이면 **입장할 수 있는 티켓만** 보이고(🤖 섞인 그림은 GUI에 없다), 하나도 없으면
 * PQ-5에 토큰만 보냈을 때와 같은 순서로 결과를 고른다(`V2CheckInDomainService.selfCheckIn`): 선물 대기 → 이미 입장 → 취소(마지막 것) → 티켓 없음
 */
export function previewStep({ tickets }: SelfCheckInPreview): PreviewStep {
  const enterable = tickets.filter((t) => t.state === 'ENTERABLE').map(toTicket);
  if (enterable.length > 1) return { kind: 'select', candidates: enterable };
  if (enterable.length === 1) return { kind: 'confirm', ticket: enterable[0]! };
  if (tickets.some((t) => t.state === 'UNKNOWN')) return { kind: 'confirm', ticket: null };

  const shown =
    tickets.find((t) => t.state === 'GIFT_PENDING') ??
    tickets.find((t) => t.state === 'ALREADY_ENTERED') ??
    tickets.findLast((t) => t.state === 'CANCELED');
  const result =
    shown === undefined || shown.state === 'ENTERABLE' || shown.state === 'UNKNOWN'
      ? 'OTHER_EVENT'
      : shown.state;
  const view = checkInResultView(
    { result, ticket: shown ? toTicket(shown) : null, candidates: [] },
    'self',
  );
  // 위 결과 값은 모두 `result`다
  return view.kind === 'result' ? { kind: 'result', view } : { kind: 'confirm', ticket: null };
}
