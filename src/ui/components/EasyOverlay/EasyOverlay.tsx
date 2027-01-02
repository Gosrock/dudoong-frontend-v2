'use client';

import { overlay } from 'overlay-kit';
import { type ReactNode, useEffect, useRef, useState } from 'react';

import { useCloseOnBack } from '../../hooks/useCloseOnBack';
import type { BottomSheetVariant } from '../BottomSheet/BottomSheet';
import { ResponsiveOverlay } from '../BottomSheet/ResponsiveOverlay';
import { Button } from '../Button/Button';
import { LoadingLabel } from '../Loader/Loader';
import { CONFIRM_VARIANT, type ConfirmIntent, Popup, type PopupProps } from '../Popup/Popup';

export type ConfirmOptions = {
  title: ReactNode;
  description?: ReactNode;
  /** 설명 아래 내용(사유 선택 등) */
  content?: ReactNode;
  confirmLabel?: string;
  /** null이면 확인 버튼만 */
  cancelLabel?: string | null;
  /**
   * 확인을 누르면 부른다. 도는 동안 버튼·Esc·바깥 클릭·스와이프·뒤로가기를 잠근다(patterns §6 확인 창 계약).
   * - **`false`로 resolve → 열린 채 남는다**(실패). model 훅의 `Promise<boolean>`(실패면 `handleError` 뒤 `false`)을 그대로 넘긴다:
   *   `onConfirm: () => m.remove(id)`
   * - reject(throw) → 열린 채 남는다(`false`와 같다)
   * - 그 밖의 값(`true`·`undefined` …)으로 resolve → 닫히고 `openConfirm`은 `true`
   *
   * 실패 안내는 onConfirm 쪽이 맡는다(`handleError` — patterns §4-5).
   */
  onConfirm?: () => Promise<unknown>;
  /**
   * [취소] 버튼을 **직접** 눌렀을 때만 부른다(Esc · ✕ · 바깥 · 뒤로가기는 아니다). [취소] 자리가 되돌릴 수 없는 쪽일 때 —
   * 예: [닫기]가 입력을 버리는 "그만둘까요?" 창(`confirmDiscard`). 창은 그대로 닫히고 결과는 `false`다
   */
  onCancel?: () => void;
  /**
   * 창이 실제로 열렸을 때 부른다. `openConfirm()`을 부른 뒤 한 프레임쯤은 창이 없어 뒤의 버튼이 눌린다 — 누름을 그때까지 막는 쪽이
   * 쓴다(`logoutOrRetry`). 열리기 전에 경로 이동으로 사라지면 부르지 않는다 — 기다리는 쪽이 끝을 정한다
   */
  onOpened?: () => void;
  /** popup(기본) = 확인 팝업(342 · PC만 ✕ — Q275), responsive = PC 모달 · 모바일 바텀시트 */
  variant?: 'popup' | 'responsive';
  /** popup에서 PC(1024~)만 [취소]를 숨긴다 — ✕가 취소, 확인 하나가 꽉 참(GUI 권한 변경 PC `1496:10331`, `Popup` 같은 이름) */
  hideCancelOnDesktop?: boolean;
  /**
   * 확인 버튼 색 — `delete`면 Warning(DS `다이얼로그_데스크탑` `Property 1=삭제`, #185 · #187). 되돌리기 어려운 동작에 준다.
   * `kakaoLogin`이면 카카오 로그인 버튼(로그인으로 가는 확인). popup · responsive 둘 다
   */
  intent?: ConfirmIntent;
  /** popup의 제목 글자(`Popup` 같은 이름). responsive에는 영향 없음 */
  titleSize?: PopupProps['titleSize'];
  /**
   * responsive의 모바일 시트 모양(`BottomSheet` `variant`). 기본 `raised` — 확인 시트(GUI 선물 거절 `2301:71913`):
   * 막대 손잡이 · 제목 24 · 설명 가운데 · 버튼 사이 12(O17, 2026-11-08)
   */
  sheetVariant?: BottomSheetVariant;
};

export type EasyOverlayProps = ConfirmOptions & {
  open: boolean;
  /** 결과와 함께 닫는다. overlay-kit openAsync의 `close` */
  onResult: (confirmed: boolean) => void;
  onExited?: () => void;
};

/**
 * "확인 누르면 서버 호출 후 닫힘"(patterns §6). 보통 `openConfirm()`으로 연다.
 *
 * 뒤로가기: 여기서 한 번 처리한다(안쪽 Popup·ResponsiveOverlay는 끈다). 진행 중 뒤로가기는 닫지 않고 history 항목을
 * 다시 넣는다 — 요청은 이미 서버로 갔으니 결과를 보여 줘야 한다. 성공하면 history 항목을 먼저 소비하고(popstate까지 기다림)
 * 그다음 `true`로 닫는다. 호출한 쪽이 이어서 `router.push`해도 `history.back()`과 엇갈리지 않는다.
 */
export function EasyOverlay({
  open,
  onResult,
  onExited,
  title,
  description,
  content,
  confirmLabel = '확인',
  cancelLabel = '취소',
  onConfirm,
  onCancel,
  onOpened,
  variant = 'popup',
  hideCancelOnDesktop,
  intent = 'default',
  titleSize,
  sheetVariant = 'raised',
}: EasyOverlayProps) {
  const [pending, setPending] = useState(false);
  // 두 번 빨리 누르면 버튼이 잠기기(다시 그리기) 전에 둘째 클릭이 들어올 수 있다 — state가 아니라 ref로 막는다(직접 써 보기 2026-12-19)
  const running = useRef(false);
  const { release } = useCloseOnBack(open, () => onResult(false), { hold: pending });

  useEffect(() => {
    if (open) onOpened?.();
  }, [open, onOpened]);

  const handleOpenChange = (next: boolean) => {
    if (!next && !pending) onResult(false);
  };

  const handleConfirm = async () => {
    if (running.current) return;
    running.current = true;
    setPending(true);
    let result: unknown;
    try {
      result = await onConfirm?.();
    } catch {
      result = false;
    }
    if (result === false) {
      // 실패: 열린 채 둔다. 안내는 onConfirm이 맡는다(handleError)
      running.current = false;
      setPending(false);
      return;
    }
    await release();
    // 성공하면 닫히므로 running은 그대로 둔다(닫히는 동안 다시 눌러도 부르지 않게)
    setPending(false);
    onResult(true);
  };

  if (variant === 'popup') {
    return (
      <Popup
        open={open}
        onOpenChange={handleOpenChange}
        title={title}
        description={description}
        confirmLabel={confirmLabel}
        cancelLabel={cancelLabel}
        onConfirm={handleConfirm}
        onCancel={onCancel}
        loading={pending}
        closeOnBack={false}
        onExited={onExited}
        intent={intent}
        titleSize={titleSize}
        hideCancelOnDesktop={hideCancelOnDesktop}
      >
        {content}
      </Popup>
    );
  }

  return (
    <ResponsiveOverlay
      open={open}
      onOpenChange={handleOpenChange}
      title={title}
      description={description}
      dismissible={!pending}
      closeOnBack={false}
      onExited={onExited}
      sheetVariant={sheetVariant}
      footer={
        <>
          {cancelLabel !== null && (
            <Button
              variant="secondary"
              size="lg"
              disabled={pending}
              onClick={() => {
                onCancel?.();
                handleOpenChange(false);
              }}
            >
              {cancelLabel}
            </Button>
          )}
          <Button
            variant={CONFIRM_VARIANT[intent]}
            size="lg"
            disabled={pending}
            aria-busy={pending || undefined}
            onClick={handleConfirm}
          >
            <LoadingLabel loading={pending} size="md">
              {confirmLabel}
            </LoadingLabel>
          </Button>
        </>
      }
    >
      {content}
    </ResponsiveOverlay>
  );
}

/**
 * 확인 오버레이를 열고 결과를 기다린다. 확인(+ onConfirm 성공)이면 true, 취소·Esc·뒤로가기면 false.
 * "실패하면 열린 채, 성공하면 닫힘"(patterns §6) — 훅이 `Promise<boolean>`을 돌려주면 그대로 넘긴다.
 *
 * ```ts
 * // model 훅: 성공 true, 실패면 handleError 뒤 false
 * const ok = await openConfirm({
 *   title: '주문을 승인할까요?',
 *   onConfirm: () => guests.approve(orderUuid), // false → 열린 채(토스트는 훅이 띄웠다)
 * });
 * if (ok) toast('승인했어요');
 * ```
 *
 * 경로가 바뀌어 `unmountAll`로 사라지면 Promise는 끝나지 않는다(기다리던 화면도 함께 사라진다).
 */
export function openConfirm(options: ConfirmOptions): Promise<boolean> {
  return overlay.openAsync<boolean>(({ isOpen, close, unmount }) => (
    <EasyOverlay {...options} open={isOpen} onResult={close} onExited={unmount} />
  ));
}
