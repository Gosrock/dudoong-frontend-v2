import type { CreateOptionRequest } from '@/api/option/schema';
import type { AppliedTicketOption } from '@/api/ticket-item/schema';

/**
 * [티켓 옵션 추가] 시트의 예시 질문(#579 — 서버에 공용 목록이 없어 프론트가 정한다). 고르면 O-6으로 이 티켓에 새 옵션을 만든다.
 *
 * 🤖 Claude 판단(2026-12-23): Ready `931:1291` · `956:3281`의 다섯 질문 중 두 개 + 옵션 가이드(`924:1281`) "예시1" 학번.
 * 뺀 것 — "입금자명" · "환불계좌": 옵션으로 서비스 밖에서 대금을 받게 이끄는 문구를 두지 않는다(약관 제19조⑥, legal-copy "v2 호스팅 금지
 * 문구"). 환불 계좌는 두둥이 따로 받는다 · "전화번호": 주문에 이미 있다. 설명은 Figma에 없고 서버 필수(1~50자)라 정했다.
 * 모두 추가금이 없어 무료 티켓에도 쓸 수 있다
 */
export const EXAMPLE_OPTIONS: readonly CreateOptionRequest[] = [
  {
    name: '어느 팀을 보러 오셨나요?',
    description: '보러 온 팀 이름을 적어 주세요.',
    type: 'SUBJECTIVE',
  },
  {
    name: '학번을 입력해 주세요',
    description: '학번을 숫자로 적어 주세요.',
    type: 'SUBJECTIVE',
  },
  {
    name: '뒤풀이에 참여하시겠어요?',
    description: '공연이 끝난 뒤 뒤풀이가 있어요.',
    type: 'YES_NO',
    yesAdditionalPrice: 0,
  },
];

/** 아직 이 티켓에 없는 예시 — 이름과 응답 형식이 같은 옵션이 붙어 있으면 뺀다(같은 질문을 두 번 묻지 않게) */
export const remainingExamplesOf = (
  attached: readonly Pick<AppliedTicketOption, 'name' | 'type'>[],
): CreateOptionRequest[] =>
  EXAMPLE_OPTIONS.filter((e) => !attached.some((o) => o.name === e.name && o.type === e.type));
