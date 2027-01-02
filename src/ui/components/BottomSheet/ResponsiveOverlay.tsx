'use client';

import { type ReactNode, useState } from 'react';

import { useCloseOnBack } from '../../hooks/useCloseOnBack';
import { useMediaQueries } from '../../hooks/useMediaQueries';
import type { OverlayDescriptionStyle, OverlayTitleSize } from '../../theme/overlay-text';
import { Modal, type ModalProps } from '../Modal/Modal';
import { BottomSheet, type BottomSheetProps, type BottomSheetVariant } from './BottomSheet';

export type ResponsiveOverlayProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  hideTitle?: boolean;
  description?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  /** false면 Esc·바깥 클릭·스와이프·✕·뒤로가기로 닫지 않는다(진행 중 잠금) */
  dismissible?: boolean;
  /** 뒤로가기도 잠그는지. 기본 `!dismissible` — 진행 중에도 뒤로가기는 "그만두기"로 받는 곳(가입 창)만 false */
  holdBack?: boolean;
  /**
   * `onOpenChange(false)`가 바로 닫지 않고 확인 창으로 묻는 동안 true(쓰던 내용이 있을 때) — 뒤로가기 기록을 남겨 두어
   * [계속 수정하기] 뒤의 뒤로가기도 다시 묻는다(`useCloseOnBack` `confirmsClose`)
   */
  confirmsClose?: boolean;
  /** 뒤로가기로 닫기. EasyOverlay가 직접 맡을 때 false. 기본 true */
  closeOnBack?: boolean;
  onExited?: () => void;
  /** PC 모달 크기(`Modal` `size`). 모바일 시트에는 영향 없음. 기본 `md` */
  modalSize?: 'sm' | 'md' | 'lg';
  /** `hideTitle`이어도 PC 모달에는 제목을 보인다(모바일 시트만 숨김 — GUI 문의하기 PC `1989:28800`) */
  showModalTitle?: boolean;
  /** 모바일 시트 모양(`BottomSheet` `variant`). PC 모달에는 영향 없음. 기본 `flat` */
  sheetVariant?: BottomSheetVariant;
  /** 모바일 시트 아래 여백(`BottomSheet` `bottomSpace`). 기본 32 */
  sheetBottomSpace?: BottomSheetProps['bottomSpace'];
  /** 모바일 시트 손잡이 → 머리(`BottomSheet` `headGap`) */
  sheetHeadGap?: BottomSheetProps['headGap'];
  /**
   * 모바일 시트 머리 ✕(`BottomSheet` `showClose`). 보기만 하는 시트(공유 · 문의 · 포스터 · 미리보기)는 false —
   * 바깥 누르기 · 끌어내리기 · 뒤로가기로 닫고, 입력이 있는 시트는 ✕를 둔다(사용자 결정 2027-01-01). PC 모달의 ✕는 그대로
   */
  sheetShowClose?: boolean;
  /** PC 모달 아래 여백(`Modal` `bottomSpace`). 기본 24 */
  modalBottomSpace?: ModalProps['bottomSpace'];
  /** PC 모달 머리 글자(`Modal` `headSize`). 모바일 시트에는 영향 없음. 기본 `md` */
  modalHeadSize?: ModalProps['headSize'];
  /** 제목 크기(모달 · 시트 둘 다). 없으면 각자 기본 */
  titleSize?: OverlayTitleSize;
  /** 설명 글자(모달 · 시트 둘 다). 없으면 각자 기본 */
  descriptionStyle?: OverlayDescriptionStyle;
  /** 머리 줄 앞쪽 슬롯(모달 · 시트 둘 다) */
  headerStart?: ReactNode;
};

/**
 * PC(≥1024) = Modal, 모바일 = BottomSheet. 오버레이는 열릴 때 마운트되므로 마운트 뒤 분기로 충분하다(patterns §1-3).
 * 판정 전(첫 렌더, `null`)에는 아무것도 그리지 않는다 — 한 프레임 뒤 열린다.
 * 뒤로가기 처리는 여기서 한 번만 한다(history 항목이 하나로 남게).
 * **열린 동안은 연 때의 모양을 유지한다** — 열린 채 폭이 1024를 넘나들면(태블릿 회전 · 창 크기) Modal ↔ Sheet가 바뀌며
 * 안의 입력(환불 계좌 · 선물 메시지 등)이 새로 마운트돼 지워졌다(직접 써 보기 2026-12-19). 닫혀 있을 때는 지금 폭을 따른다.
 */
export function ResponsiveOverlay({
  closeOnBack = true,
  holdBack,
  confirmsClose = false,
  modalSize,
  sheetVariant,
  sheetBottomSpace,
  sheetHeadGap,
  sheetShowClose,
  modalBottomSpace,
  modalHeadSize,
  showModalTitle = false,
  ...props
}: ResponsiveOverlayProps) {
  const live = useMediaQueries();
  // 열린 동안은 처음 판정을 붙든다(렌더 중 파생 — 열려 있으면 아직 판정 전일 때만, 닫혀 있으면 지금 폭으로 맞춘다)
  const [held, setHeld] = useState(live);
  if (props.open ? held === null && live !== null : held !== live) setHeld(live);
  const viewport = props.open ? held : live;
  useCloseOnBack(props.open, () => props.onOpenChange(false), {
    enabled: closeOnBack,
    hold: holdBack ?? props.dismissible === false,
    confirmsClose,
  });
  if (viewport === null) return null;
  return viewport === 'desktop' ? (
    <Modal
      {...props}
      hideTitle={showModalTitle ? false : props.hideTitle}
      size={modalSize}
      bottomSpace={modalBottomSpace}
      headSize={modalHeadSize}
      closeOnBack={false}
    />
  ) : (
    <BottomSheet
      {...props}
      variant={sheetVariant}
      bottomSpace={sheetBottomSpace}
      headGap={sheetHeadGap}
      showClose={sheetShowClose}
      closeOnBack={false}
    />
  );
}
