'use client';

import * as Dialog from '@radix-ui/react-dialog';
import { VisuallyHidden } from '@radix-ui/react-visually-hidden';
import type { ReactNode } from 'react';

import { useCloseOnBack } from '../../hooks/useCloseOnBack';
import { useOnExited } from '../../hooks/useOnExited';
import { useQuietOpenFocus } from '../../hooks/useQuietOpenFocus';
import { useReturnFocus } from '../../hooks/useReturnFocus';
import { Icon } from '../../icons/Icon';
import { Txt } from '../../primitives/Txt';
import {
  type OverlayDescriptionStyle,
  overlayDescriptionText,
  type OverlayTitleSize,
  overlayTitleTypography,
} from '../../theme/overlay-text';
import * as s from './Modal.css';

export type ModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** 접근성 이름. 화면에 제목을 두지 않을 때도 넘기고 `hideTitle`을 준다 */
  title: ReactNode;
  hideTitle?: boolean;
  description?: ReactNode;
  children?: ReactNode;
  /** 하단 버튼 영역. 버튼은 같은 폭으로 나뉜다 */
  footer?: ReactNode;
  /** 오른쪽 위 ✕ (GUI `567:9468`). 기본 true */
  showClose?: boolean;
  /** false면 Esc·바깥 클릭·뒤로가기로 닫지 않는다(진행 중 잠금) */
  dismissible?: boolean;
  /** 뒤로가기로 닫기(useCloseOnBack). 바깥 컴포넌트가 맡으면 false. 기본 true */
  closeOnBack?: boolean;
  /** 닫힘 애니메이션 뒤. overlay-kit의 `unmount`를 넘긴다 */
  onExited?: () => void;
  /** @internal Popup이 쓴다 */
  role?: 'dialog' | 'alertdialog';
  /** @internal Popup이 쓴다 — 바깥 클릭으로 닫지 않는다 */
  closeOnOutsideClick?: boolean;
  /**
   * 크기 — 둘 다 흰 판 · 안쪽 24 · 묶음(머리 · 본문 · 버튼) 사이 24 · 모서리 16. 폭만 다르다.
   * `md`(기본) — 최대 480(GUI 예매자 주문 상세 `1029:6888`, 2026-11-08 `fm-ds-overlays` — 옛 회색 판 · 안쪽 16에서 바꿈).
   * `lg` — 520(GUI 호스팅 PC 티켓 옵션 모달 `956:3157` 등 13장, 2026-11-07 I-h1)
   * `sm` — 310(GUI 공연 상세 PC 문의하기 `1989:28800` "다이얼로그-버튼하나", 2026-11-22 #366)
   */
  size?: 'sm' | 'md' | 'lg';
  /**
   * 판 아래 여백 — 24(기본) · 32(멤버 권한 `1496:10001` · 연락처 `1495:9257` · 이미지 자르기 `1556:15687` · 선물하기 `2322:89973`) ·
   * 34(멤버 초대 `1496:11298` · 주소 검색 `1592:16568`)
   */
  bottomSpace?: 24 | 32 | 34;
  /**
   * 머리 글자(md · lg) — `md`(기본) 제목 20/700 · 설명 16/400(DS `Modal` `835:2889`, #842) ·
   * `sm` 제목 18/700 · 설명 14/400(멤버 권한 · 초대 · 연락처 · 이미지 자르기 — gui `1496:10001` · `1496:11298` · `1495:9257` · `1556:15687`, #890)
   */
  headSize?: 'sm' | 'md';
  /**
   * 제목 크기 — 모달(md · lg)은 `headSize`가 정해 쓰이지 않는다(`ResponsiveOverlay`가 시트와 같이 넘긴다).
   * 작은 모달(`size="sm"`) · `layout` 판만 따른다 — sm 16(기본) · label `Label/lg-emphasized`
   */
  titleSize?: OverlayTitleSize;
  /** 설명 글자(`theme/overlay-text`). 기본 `default` */
  descriptionStyle?: OverlayDescriptionStyle;
  /** 머리 줄 앞쪽(제목 앞) 슬롯 — GUI 옵션 상세 PC `956:5913` [✎ 수정] + ✕ 한 줄 */
  headerStart?: ReactNode;
  /**
   * @internal Popup이 쓴다.
   * `summary` — 입금 확인 창(GUI `567:9756`): 342 · 회색 판 · 안쪽 16 · 간격 8 · ✕
   * `compact` — 342 흰 판(모바일 · PC 같은 폭) · 안쪽 24 · 글자 묶음 → 버튼 24, ✕는 PC(1024~)에서만 오른쪽 위에 뜬다.
   *   확인 팝업(`Popup` 기본 — GUI Ready 확인 창 "다이얼로그 + 닫기" `1496:10812` 등, Q275) · 연락처 팝업 `1529:13695` · 로그인 필요 PC `1539:15046`
   */
  layout?: 'summary' | 'compact';
  /** 제목 정렬 — `center`는 연락처 팝업(`1529:13695` 타이틀 가운데). 기본 `start` */
  titleAlign?: 'start' | 'center';
  /**
   * @internal Popup이 쓴다. 본문이 입력칸 하나인 확인 창 — 글자 묶음 → 본문 8(확인 창 기본 24 대신).
   * GUI 탭 이름 바꾸기 `1336:1015`(`텍스트` 묶음 간격 8 안에 입력칸)
   */
  tightBody?: boolean;
};

const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * 확인 창(alertdialog) 첫 포커스 — 확인 버튼(버튼 줄의 마지막)에는 처음 포커스를 주지 않는다(Enter 한 번에 확정하지 않게).
 * 보이는 것 중 확인 버튼이 아닌 첫 요소([취소] · 본문 칸 · PC ✕)로 보낸다. PC에서 [취소]를 숨긴 창(`hideCancelOnDesktop`)은 ✕로 간다.
 * 그런 요소가 없으면(모바일 버튼 하나) Radix 기본대로
 */
function focusFirstNonConfirm(e: Event) {
  const content = e.currentTarget;
  if (!(content instanceof HTMLElement)) return;
  const visible = [...content.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
    (el) => el.getClientRects().length > 0,
  );
  const confirm = [...content.querySelectorAll<HTMLElement>(`.${s.footer} > *`)]
    .filter((el) => el.getClientRects().length > 0)
    .at(-1);
  const target = visible.find((el) => el !== confirm && !confirm?.contains(el));
  if (!target) return;
  e.preventDefault();
  target.focus();
}

/** `layout`이 있으면 그 판, 없으면 `size` 판 */
const LAYOUT_CLASS: Record<NonNullable<ModalProps['layout']>, string> = {
  summary: s.contentSummary,
  // FIGMA-CUSTOM: 확인 · 작은 팝업(gui 1496:10812 "다이얼로그 + 닫기" · 1529:13695 "연락처 팝업" · 1539:15046) — DS 다이얼로그(310 · ✕ 없음)와 다른 342 판 + PC만 ✕. DS 후보(design-system §3)
  compact: s.contentCompact,
};
const SIZE_CLASS: Record<NonNullable<ModalProps['size']>, string> = {
  sm: s.contentSmall,
  md: s.contentMedium,
  lg: s.contentLarge,
};

/**
 * 데스크탑 중앙 모달(Radix Dialog). 포커스 트랩·Esc·바깥 클릭 닫기·포커스 복귀는 Radix가 한다.
 * 모양은 GUI 예매자 주문 상세 `1029:6888` · 티켓 옵션 모달 `956:3281`(머리 = 제목 행 + 설명, 본문, 하단 버튼).
 *
 * ```tsx
 * overlay.open(({ isOpen, close, unmount }) => (
 *   <Modal open={isOpen} onOpenChange={(o) => !o && close()} onExited={unmount} title="주문 상세">…</Modal>
 * ));
 * ```
 */
export function Modal({
  open,
  onOpenChange,
  title,
  hideTitle,
  description,
  children,
  footer,
  showClose = true,
  dismissible = true,
  closeOnBack = true,
  onExited,
  role = 'dialog',
  closeOnOutsideClick = true,
  size = 'md',
  bottomSpace = 24,
  layout,
  headSize = 'md',
  titleSize = layout === 'summary' ? 'label' : 'sm',
  descriptionStyle = layout === 'summary' ? 'labelPrimary' : 'default',
  headerStart,
  titleAlign = 'start',
  tightBody = false,
}: ModalProps) {
  useCloseOnBack(open, () => onOpenChange(false), { enabled: closeOnBack, hold: !dismissible });
  useOnExited(open, onExited);
  const focus = useReturnFocus();
  const quiet = useQuietOpenFocus();

  // 머리 글자는 md · lg 판만 `headSize`를 따른다(제목 · 설명 같은 조건)
  const plain = !layout && size !== 'sm';
  const smallHead = plain && headSize === 'sm';
  // Txt는 id·ref를 넘기지 않으므로 Radix Title·Description을 바깥에 두고 Txt를 안에 넣는다
  const titleTypography = overlayTitleTypography[plain ? (smallHead ? 'md2' : 'md') : titleSize];
  const titleNode = (
    <Dialog.Title className={titleAlign === 'center' ? `${s.title} ${s.titleCenter}` : s.title}>
      <Txt typography={titleTypography}>{title}</Txt>
    </Dialog.Title>
  );
  // compact의 ✕는 판 오른쪽 위에 떠 있어(흐름 밖) DOM에서는 버튼 줄 뒤에 둔다 — 첫 포커스가 [취소]에 가게(Popup 계약)
  const floatingClose = layout === 'compact';
  const closeNode = showClose && (
    <Dialog.Close
      className={layout === 'compact' ? `${s.closeButton} ${s.closeCompact}` : s.closeButton}
      aria-label="닫기"
      disabled={!dismissible}
    >
      <Icon name="close" />
    </Dialog.Close>
  );
  const headerClose = floatingClose ? false : closeNode;
  const desc = overlayDescriptionText(
    descriptionStyle,
    layout === 'compact' ? 'popup' : smallHead ? 'modalSmall' : 'modal',
  );
  const contentClass = `${s.content} ${layout ? LAYOUT_CLASS[layout] : SIZE_CLASS[size]} ${s.bottomSpace[bottomSpace]}`;

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className={s.overlay} />
        <Dialog.Content
          role={role}
          className={contentClass}
          // 설명이 없으면 Radix의 aria-describedby 경고를 끈다
          {...(description ? {} : { 'aria-describedby': undefined })}
          {...focus}
          onOpenAutoFocus={(e) => {
            // 누르거나 탭해서 열었으면 첫 포커스([취소] · ✕ · 본문 칸)의 테두리는 키를 누를 때까지 감춘다(`1325:14881`)
            quiet.onOpenAutoFocus(e);
            focus.onOpenAutoFocus(e);
            if (role === 'alertdialog') focusFirstNonConfirm(e);
          }}
          onKeyDownCapture={quiet.onKeyDownCapture}
          onEscapeKeyDown={(e) => {
            if (!dismissible) e.preventDefault();
          }}
          onPointerDownOutside={(e) => {
            if (!dismissible || !closeOnOutsideClick) e.preventDefault();
          }}
        >
          {/* 머리 묶음 — 제목 행(앞 슬롯 · 제목 · ✕) + 설명. 보일 것이 없으면 묶음을 그리지 않는다(간격이 생기지 않게) */}
          {!(hideTitle && !headerStart && !headerClose && !description) ? (
            <div className={s.headGroup}>
              {hideTitle && !headerStart ? (
                <>
                  <VisuallyHidden asChild>{titleNode}</VisuallyHidden>
                  {headerClose && <div className={s.headerEnd}>{headerClose}</div>}
                </>
              ) : (
                <div className={s.header}>
                  {headerStart}
                  {hideTitle ? (
                    <VisuallyHidden asChild>{titleNode}</VisuallyHidden>
                  ) : (
                    <div className={s.headTitle}>{titleNode}</div>
                  )}
                  {headerClose}
                </div>
              )}
              {description && (
                <Dialog.Description className={[s.description, desc.gap].join(' ')}>
                  <Txt typography={desc.typography} color={desc.color}>
                    {description}
                  </Txt>
                </Dialog.Description>
              )}
            </div>
          ) : (
            <VisuallyHidden asChild>{titleNode}</VisuallyHidden>
          )}
          {children && (
            <div className={tightBody ? `${s.body} ${s.bodyTight}` : s.body}>{children}</div>
          )}
          {footer && <div className={s.footer}>{footer}</div>}
          {floatingClose && closeNode}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
