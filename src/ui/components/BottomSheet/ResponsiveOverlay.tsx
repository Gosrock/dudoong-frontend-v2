'use client';

import { type ReactNode, useState } from 'react';

import { useCloseOnBack } from '../../hooks/useCloseOnBack';
import { useMediaQueries } from '../../hooks/useMediaQueries';
import type { OverlayDescriptionStyle, OverlayTitleSize } from '../../theme/overlay-text';
import { Modal } from '../Modal/Modal';
import { BottomSheet, type BottomSheetVariant } from './BottomSheet';

export type ResponsiveOverlayProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  hideTitle?: boolean;
  description?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  dismissible?: boolean;
  /** 뒤로가기로 닫기. EasyOverlay가 직접 맡을 때 false. 기본 true */
  closeOnBack?: boolean;
  onExited?: () => void;
  /** PC 모달 크기(`Modal` `size`). 모바일 시트에는 영향 없음. 기본 `md` */
  modalSize?: 'sm' | 'md' | 'lg';
  /** `hideTitle`이어도 PC 모달에는 제목을 보인다(모바일 시트만 숨김 — GUI 문의하기 PC `1989:28800`) */
  showModalTitle?: boolean;
  /** 모바일 시트 모양(`BottomSheet` `variant`). PC 모달에는 영향 없음. 기본 `default` */
  sheetVariant?: BottomSheetVariant;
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
  modalSize,
  sheetVariant,
  showModalTitle = false,
  ...props
}: ResponsiveOverlayProps) {
  const live = useMediaQueries();
  // 열린 동안은 처음 판정을 붙든다(렌더 중 파생 — 열려 있으면 아직 판정 전일 때만, 닫혀 있으면 지금 폭으로 맞춘다)
  const [held, setHeld] = useState(live);
  if (props.open ? held === null && live !== null : held !== live) setHeld(live);
  const viewport = props.open ? held : live;
  useCloseOnBack(props.open, () => props.onOpenChange(false), { enabled: closeOnBack });
  if (viewport === null) return null;
  return viewport === 'desktop' ? (
    <Modal
      {...props}
      hideTitle={showModalTitle ? false : props.hideTitle}
      size={modalSize}
      closeOnBack={false}
    />
  ) : (
    <BottomSheet {...props} variant={sheetVariant} closeOnBack={false} />
  );
}
