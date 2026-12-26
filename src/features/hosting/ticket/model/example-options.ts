import type { CreateOptionRequest } from '@/api/option/schema';
import type { AppliedTicketOption } from '@/api/ticket-item/schema';

/**
 * [티켓 옵션 추가] 시트의 예시 질문(#579 — 서버에 공용 목록이 없어 프론트가 둔다). 고르면 O-6으로 이 티켓에 새 옵션을 만든다.
 *
 * 질문 · 응답 형식 · 순서는 Ready 프레임 그대로 세 개다(모바일 `931:1291` · PC `956:3281`, Design Sync #649).
 * 입금자명 · 환불계좌처럼 서비스 밖에서 대금을 받게 이끄는 질문은 두지 않는다(약관 제19조⑥, legal-copy "v2 호스팅 금지 문구").
 * 🤖 설명은 Figma에 없는데 서버 필수(1~50자)라 정했다. 모두 추가금이 없어 무료 티켓에도 쓸 수 있다
 */
export const EXAMPLE_OPTIONS: readonly CreateOptionRequest[] = [
  {
    name: '학번을 입력해 주세요.',
    description: '학번을 숫자로 적어 주세요.',
    type: 'SUBJECTIVE',
  },
  {
    name: '어느 팀을 보러 오셨나요?',
    description: '보러 온 팀 이름을 적어 주세요.',
    type: 'SUBJECTIVE',
  },
  {
    name: '뒤풀이에 참여하시겠어요?',
    description: '공연이 끝난 뒤 뒤풀이가 있어요.',
    type: 'YES_NO',
    yesAdditionalPrice: 0,
  },
];

type OptionQuestion = Pick<AppliedTicketOption, 'name' | 'type'>;

/** 같은 질문인지 — 이름과 응답 형식이 둘 다 같아야 한다 */
const isSameQuestion = (a: OptionQuestion, b: OptionQuestion) =>
  a.name === b.name && a.type === b.type;

/** 아직 이 티켓에 없는 예시 — 같은 질문이 붙어 있으면 뺀다(같은 질문을 두 번 묻지 않게) */
export const remainingExamplesOf = (attached: readonly OptionQuestion[]): CreateOptionRequest[] =>
  EXAMPLE_OPTIONS.filter((e) => !attached.some((o) => isSameQuestion(o, e)));

export type OptionPickRow =
  | { kind: 'attached'; option: AppliedTicketOption }
  | { kind: 'example'; example: CreateOptionRequest };

/**
 * [티켓 옵션 추가] 시트의 줄 순서(GUI `940:13011` · `956:3525`, #649) — 예시에 없는 붙은 옵션이 위, 그 아래 예시 순서 그대로.
 * 예시와 같은 질문이 붙어 있으면 그 예시 자리에 붙은 옵션을 둔다. 같은 질문이 둘 이상 붙어 있으면 모두 그 자리에 잇는다
 */
export const optionPickRowsOf = (attached: readonly AppliedTicketOption[]): OptionPickRow[] => {
  const toRow = (option: AppliedTicketOption): OptionPickRow => ({ kind: 'attached', option });
  const custom = attached.filter((o) => !EXAMPLE_OPTIONS.some((e) => isSameQuestion(o, e)));
  return [
    ...custom.map(toRow),
    ...EXAMPLE_OPTIONS.flatMap((example): OptionPickRow[] => {
      const same = attached.filter((o) => isSameQuestion(o, example));
      return same.length > 0 ? same.map(toRow) : [{ kind: 'example', example }];
    }),
  ];
};
