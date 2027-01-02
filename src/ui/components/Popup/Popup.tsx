'use client';

import type { ReactNode } from 'react';

import { Button } from '../Button/Button';
import { LoadingLabel } from '../Loader/Loader';
import { Modal, type ModalProps } from '../Modal/Modal';
import * as s from './Popup.css';

/**
 * 확인 버튼 색 — `kakaoLogin`은 로그인으로 가는 확인(카카오 로그인 버튼 가이드 — `Button variant="kakao"`).
 * `EasyOverlay`도 이 맵 하나를 쓴다(새 intent는 여기만 더한다)
 */
export const CONFIRM_VARIANT = {
  default: 'primary',
  delete: 'warning',
  kakaoLogin: 'kakao',
} as const;
export type ConfirmIntent = keyof typeof CONFIRM_VARIANT;

export type PopupProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  /** 설명 아래 추가 내용(결제 요약 등) */
  children?: ReactNode;
  confirmLabel?: string;
  /** null이면 버튼 하나(확인만) */
  cancelLabel?: string | null;
  onConfirm?: () => void;
  onCancel?: () => void;
  /** 확인이 진행 중 — 두 버튼과 Esc를 잠그고 확인 자리에 스피너 */
  loading?: boolean;
  /** 확인만 막는다(필수 체크 전 등). 취소·Esc는 그대로 */
  confirmDisabled?: boolean;
  /** 뒤로가기로 닫기. EasyOverlay가 직접 맡을 때 false. 기본 true */
  closeOnBack?: boolean;
  onExited?: () => void;
  /**
   * DS `다이얼로그_데스크탑`(`843:449`) `Property 1` — `default`(기본) = [확인] Primary, `delete`(삭제) = [확인] Warning.
   * 되돌리기 어려운 동작(삭제 · 취소 · 중단 · 거절 · 탈퇴)에 `delete`를 준다. 모바일 `다이얼로그`에도 같은 색을 쓴다(🤖 2026-11-08 #185).
   * `kakaoLogin` = [확인]이 카카오 로그인 버튼(로그인으로 가는 확인 — 디자이너 요청 2026-11-15, 카카오 가이드)
   */
  intent?: ConfirmIntent;
  /**
   * PC(1024~)에서 [취소]를 숨긴다 — ✕가 취소를 맡고 확인 버튼 하나가 꽉 찬다(GUI 권한 변경 PC `1496:10331` "[변경하기] 하나").
   * 모바일은 [취소][확인] 그대로(`1422:1121`)
   */
  hideCancelOnDesktop?: boolean;
  /**
   * 모양. `dialog`(기본) = GUI Ready 확인 창(Q275): 342 · 흰 판 · 안쪽 24 · 버튼 둘 꽉 찬 같은 폭 · PC만 오른쪽 위 ✕.
   * 모바일은 DS `다이얼로그` 그대로(폭만 342 — `1422:1395` 등), PC는 같은 판 + ✕("다이얼로그 + 닫기" `1496:10812` 등).
   * `summary` = 입금 확인 창(R1e — GUI `567:9756`): 342 · 회색 판 · 안쪽 16 · 간격 8 · 오른쪽 위 ✕ · 제목 `Label/lg-emphasized` ·
   * 설명 `Label/md` 진한색 · 버튼은 확인 하나를 꽉 차게(Large). 본문(children)에 흰 카드를 넣는다. `cancelLabel`은 쓰지 않는다(✕가 취소)
   */
  variant?: 'dialog' | 'summary';
  /**
   * 본문(children)이 입력칸 하나일 때 — 제목 묶음 → 본문 8(기본 24). GUI 탭 이름 바꾸기 `1336:1015`
   * (`텍스트` 묶음 간격 8 안에 제목 · 입력칸 — Ready 전수조사 2026-12-06)
   */
  tightBody?: boolean;
  /**
   * 제목 글자(`Modal` 같은 이름) — 기본 16(DS `다이얼로그` `758:1714`), `md2` 18.
   * FIGMA-CUSTOM: 로그인 필요(gui 1484:8106) · 호스트 설정 · 멤버 · 초대 수락 확인 창(gui 1549:15221 · 1422:1395 · 1470:5877 등, PC 1496:10812)이 DS 제목을 18로 덮어씀 → DS(변형)
   */
  titleSize?: ModalProps['titleSize'];
};

/** `variant` → Modal 판 */
const POPUP_LAYOUT = {
  // FIGMA-CUSTOM: 확인 창(gui 1496:10812 "다이얼로그 + 닫기" · 1422:1395 342) 커스텀 → DS 다이얼로그(310 · ✕ 없음)를 342 + PC ✕로. DS 후보(design-system §3)
  dialog: 'compact',
  summary: 'summary',
} as const satisfies Record<NonNullable<PopupProps['variant']>, ModalProps['layout']>;

/**
 * 확인 팝업 — GUI Ready 확인 창(Q275 🤖 기본안, 2026-12-06): 342 흰 판 · 안쪽 24 · 모서리 16, 제목 `Heading/sm - emphasized` ·
 * 본문 `Label/md`(DS 2026-12-28 #770 — 옛 `Label/sm` 12), [취소](Secondary medium)[확인] 같은 폭으로 꽉 차게. PC(1024~)도 같은 판에 오른쪽 위 ✕만 더한다
 * (모바일 `1422:1395` · `1422:1695` · `1476:7882` · `1470:5877` · `1549:15221` · `1551:104649`, PC `1496:10812` · `1496:11055` ·
 * `1496:12298` · `1556:15836`). 옛 판은 모바일 DS `다이얼로그` 310 · PC DS `다이얼로그_데스크탑` 420(버튼 오른쪽 글자 폭)이었다.
 * 진행 중은 `다이얼로그 - 로딩`(`772:1180`) — 취소 · ✕ Disabled, 확인은 Primary 색 그대로 + `Spinner` 20(코드 `size="base"`).
 * 사용자의 결정을 받는 창이라 `role="alertdialog"`이고, 바깥 클릭으로는 닫지 않는다(Esc · 취소 · ✕로 닫는다).
 * 첫 포커스는 [취소] — 되돌릴 수 없는 확인을 Enter 한 번에 하지 않게. 확인 버튼에는 처음 포커스를 주지 않는다(`Modal` alertdialog — 본문 칸이 있으면 그 칸, 취소가 없으면 PC는 ✕).
 * 확인을 눌러도 스스로 닫지 않는다. 서버 호출 후 닫기는 `EasyOverlay`의 `openConfirm`을 쓴다.
 */
export function Popup({
  open,
  onOpenChange,
  title,
  description,
  children,
  confirmLabel = '확인',
  cancelLabel = '취소',
  onConfirm,
  onCancel,
  loading,
  confirmDisabled,
  closeOnBack = true,
  onExited,
  intent = 'default',
  variant = 'dialog',
  hideCancelOnDesktop,
  tightBody,
  titleSize,
}: PopupProps) {
  const summary = variant === 'summary';
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      description={description}
      showClose
      dismissible={!loading}
      closeOnBack={closeOnBack}
      closeOnOutsideClick={false}
      onExited={onExited}
      role="alertdialog"
      layout={POPUP_LAYOUT[variant]}
      tightBody={tightBody}
      titleSize={titleSize}
      footer={
        <>
          {!summary && cancelLabel !== null && (
            <Button
              variant="secondary"
              size="md"
              className={hideCancelOnDesktop ? s.mobileOnly : undefined}
              disabled={loading}
              onClick={() => {
                onCancel?.();
                onOpenChange(false);
              }}
            >
              {cancelLabel}
            </Button>
          )}
          <Button
            variant={CONFIRM_VARIANT[intent]}
            size={summary ? 'lg' : 'md'}
            className={intent === 'kakaoLogin' ? s.kakaoConfirm : undefined}
            disabled={loading || confirmDisabled}
            aria-busy={loading || undefined}
            onClick={onConfirm}
          >
            <LoadingLabel loading={loading} size={summary ? 'md' : 'base'}>
              {confirmLabel}
            </LoadingLabel>
          </Button>
        </>
      }
    >
      {children}
    </Modal>
  );
}
