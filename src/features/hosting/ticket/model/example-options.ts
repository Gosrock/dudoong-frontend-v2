import type { CreateOptionRequest } from '@/api/option/schema';
import type { AppliedTicketOption } from '@/api/ticket-item/schema';

/**
 * [티켓 옵션 추가] 시트의 예시 질문(#579 — 서버에 공용 목록이 없어 프론트가 둔다). 고르면 O-6으로 이 티켓에 새 옵션을 만든다.
 *
 * 학번 · 어느 팀 · 뒤풀이는 Ready 프레임 그대로다(모바일 `931:1291` · PC `956:3281`, Design Sync #649).
 * 입금자명 · 환불계좌는 디자이너 요청(Figma 코멘트 `2059270807`)으로 넣었다. 약관과 문제없다(사용자 결정 2026-12-27).
 * 문구 · 순서는 프레임의 2026-12-26 전 판 그대로다
 * 🤖 설명은 Figma에 없는데 서버 필수(1~50자)라 정했다. 모두 추가금이 없어 무료 티켓에도 쓸 수 있다
 */
export const EXAMPLE_OPTIONS: readonly CreateOptionRequest[] = [
  {
    name: '학번을 입력해 주세요.',
    description: '학번을 숫자로 적어 주세요.',
    type: 'SUBJECTIVE',
  },
  {
    name: '입금자명을 입력해 주세요.',
    description: '입금하실 분의 이름을 적어 주세요.',
    type: 'SUBJECTIVE',
  },
  {
    name: '환불계좌를 입력해 주세요.',
    description: '은행, 계좌번호, 예금주를 적어 주세요.',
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
