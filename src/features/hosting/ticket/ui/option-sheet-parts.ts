import { openConfirm } from '@/ui/components/EasyOverlay/EasyOverlay';

/** 옵션 추가·수정 완료 토스트(GUI `940:12677` · `940:12844`) */
export const OPTION_ADDED = '옵션을 추가했어요.';
export const OPTION_EDITED = '옵션을 수정했어요.';

const DISCARD_COPY = {
  create: {
    title: '옵션 만들기를 그만둘까요?',
    description: '지금 닫으면 입력한 내용은 저장되지 않아요.',
  },
  edit: {
    title: '수정을 그만둘까요?',
    description: '지금 닫으면 수정한 내용이 저장되지 않아요.',
  },
} as const;

/**
 * 닫기 확인(GUI `940:8060` · `944:2455`, DS 다이얼로그 · PC는 DS `다이얼로그_데스크탑`(#187, 옛 R1f 520 `956:4063` · `956:6422`)) — `true`면 닫는다.
 * [닫기]를 **눌렀을 때만** 버린다 — Esc · ✕ · 뒤로가기는 묻는 창만 닫고 입력을 남긴다(전수 리뷰 7-5)
 */
export const confirmDiscard = async (kind: keyof typeof DISCARD_COPY) => {
  let discard = false;
  await openConfirm({
    ...DISCARD_COPY[kind],
    confirmLabel: '계속 수정하기',
    cancelLabel: '닫기',
    onCancel: () => {
      discard = true;
    },
  });
  return discard;
};
