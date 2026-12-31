'use client';

import { useEffect, useRef, useState } from 'react';

import { SHEET_BOTTOM_VAR, SHEET_KEYBOARD_ATTR, SHEET_VISIBLE_VAR } from './sheet-keyboard';

/** 가려진 높이가 이보다 작으면 키보드로 보지 않는다(주소창이 접히고 펴지는 것 · 소수점) */
const KEYBOARD_MIN = 120;
/** 누른 칸 위(라벨) · 아래(에러 · 글자 수)로 같이 보일 자리 */
const ROOM_ABOVE = 36;
const ROOM_BELOW = 24;

export type VisibleArea = Pick<VisualViewport, 'height' | 'offsetTop' | 'scale'>;

/**
 * 키보드가 가린 화면에서 시트가 놓일 자리. 키보드가 없으면 `null`.
 * - `layoutHeight`는 지금 `position: fixed`의 기준 높이. 보이는 범위는 그 안의 `offsetTop` ~ `offsetTop + height`다.
 * - `fullHeight`는 키보드가 없을 때의 기준 높이. `interactiveWidget: 'resizes-content'`를 따르는 브라우저(Android Chrome · 최신
 *   iOS Safari)는 키보드가 올라오면 `layoutHeight`도 같이 줄어, 이것과 견줘야 키보드인지 안다.
 * - 손가락으로 확대만 한 것은 키보드가 아니다 — 확대를 되돌린 높이(`height × scale`)로 가른다.
 */
export function sheetFrame(
  layoutHeight: number,
  { height, offsetTop, scale }: VisibleArea,
  fullHeight = layoutHeight,
) {
  if (Math.max(fullHeight, layoutHeight) - height * scale < KEYBOARD_MIN) return null;
  return { bottom: Math.max(0, layoutHeight - offsetTop - height), height };
}

const NO_KEYBOARD_TYPES = /^(button|checkbox|color|file|image|radio|range|reset|submit)$/;
const isTextField = (el: Element | null): el is HTMLElement =>
  (el instanceof HTMLInputElement && !NO_KEYBOARD_TYPES.test(el.type)) ||
  el instanceof HTMLTextAreaElement ||
  (el instanceof HTMLElement && el.isContentEditable);

/** 누른 칸이 버튼 줄 뒤나 시트 위로 넘어가 있으면 시트 안에서만 스크롤한다(`scrollIntoView`는 페이지까지 민다) */
function reveal(sheet: HTMLElement, footer: Element | null) {
  const field = document.activeElement;
  if (!isTextField(field) || !sheet.contains(field)) return;
  const box = sheet.getBoundingClientRect();
  const end = footer?.getBoundingClientRect().top ?? box.bottom;
  const { top, bottom } = field.getBoundingClientRect();
  const down = bottom + ROOM_BELOW - end;
  const up = top - ROOM_ABOVE - box.top;
  // 칸이 보이는 자리보다 길면 윗부분을 보인다
  if (down > 0) sheet.scrollTop += Math.min(down, Math.max(up, 0));
  else if (up < 0) sheet.scrollTop += up;
}

/**
 * 화면 키보드가 올라온 동안 바텀시트를 **보이는 범위의 아래 끝**에 맞춘다(iOS Safari — 실기기 2026-12-31).
 *
 * vaul 1.1.2의 `repositionInputs`는 키보드 높이만큼 시트를 올리지만 Safari가 화면을 민 만큼(`visualViewport.offsetTop`)을 빼지 않아
 * 두 번 올라가고, 줄인 높이에서 머리 · 버튼이 자리를 다 차지하면 본문이 0이 된다. 그래서 자리는 여기서 정하고(css가 vaul의 인라인 값을
 * `!important`로 이긴다) vaul에는 Safari가 화면을 밀지 않게 하는 처리와 스크롤 잠금만 남긴다.
 *
 * 키보드에 맞춰 기준 높이 자체가 줄어드는 브라우저(위 `fullHeight`)는 시트가 이미 제자리지만, 본문이 0이 되는 것은 같아
 * 똑같이 시트 전체를 스크롤하고 누른 칸을 보인다(iPhone 17 · iOS 27.3 시뮬레이터 2026-12-31).
 */
export function useSheetKeyboard() {
  const [sheet, setSheet] = useState<HTMLElement | null>(null);
  const [overlay, setOverlay] = useState<HTMLElement | null>(null);
  const [footer, setFooter] = useState<HTMLElement | null>(null);
  // 키보드가 없을 때의 기준 높이 — 버튼 줄이 바뀌어 effect가 다시 돌아도 남기고, 시트를 다시 열면(딤이 바뀌면) 새로 잰다
  const full = useRef<{ overlay: HTMLElement | null; width: number; height: number }>({
    overlay: null,
    width: 0,
    height: 0,
  });

  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport || !sheet || !overlay) return;

    const clear = () => {
      sheet.removeAttribute(SHEET_KEYBOARD_ATTR);
      sheet.style.removeProperty(SHEET_BOTTOM_VAR);
      sheet.style.removeProperty(SHEET_VISIBLE_VAR);
    };
    const place = () => {
      // 딤(fixed · inset 0)의 높이가 fixed의 기준 높이다 — `innerHeight`는 iOS에서 확대하면 줄고, 딤의 `bottom`은 화면이 밀린
      // 만큼 달라져 쓸 수 없다. 시트는 키보드보다 먼저 열리므로 가장 컸던 높이가 키보드 없는 높이다(화면을 돌리면 다시 잰다)
      const layout = overlay.getBoundingClientRect();
      if (
        full.current.overlay !== overlay ||
        layout.width !== full.current.width ||
        layout.height > full.current.height
      ) {
        full.current = { overlay, width: layout.width, height: layout.height };
      }
      const position = sheetFrame(layout.height, viewport, full.current.height);
      if (!position) return clear();
      const typing = isTextField(document.activeElement) && sheet.contains(document.activeElement);
      // 다른 창(시트 위 확인 창)의 키보드에는 움직이지 않는다. 이미 맞춘 시트는 키보드가 내려갈 때까지 따라간다
      if (!typing && !sheet.hasAttribute(SHEET_KEYBOARD_ATTR)) return;
      sheet.setAttribute(SHEET_KEYBOARD_ATTR, '');
      sheet.style.setProperty(SHEET_BOTTOM_VAR, `${position.bottom}px`);
      sheet.style.setProperty(SHEET_VISIBLE_VAR, `${position.height}px`);
    };
    const placeAndReveal = () => {
      place();
      if (sheet.hasAttribute(SHEET_KEYBOARD_ATTR)) reveal(sheet, footer);
    };

    // vaul이 포커스 순간 칸을 화면 밖으로 옮겼다가 다음 프레임에 되돌린다 — 그 뒤에 잰다
    let frame = 0;
    const onFocusIn = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(placeAndReveal);
    };
    // 키보드가 올라온 채 버튼 줄이 생기거나 사라지면 이 effect가 다시 돈다 — 자리를 바로 다시 맞춘다
    place();
    viewport.addEventListener('resize', placeAndReveal);
    viewport.addEventListener('scroll', place);
    // 기준 높이는 `visualViewport`보다 늦게 줄 수 있다
    const layoutResize = new ResizeObserver(placeAndReveal);
    layoutResize.observe(overlay);
    sheet.addEventListener('focusin', onFocusIn);
    return () => {
      cancelAnimationFrame(frame);
      layoutResize.disconnect();
      viewport.removeEventListener('resize', placeAndReveal);
      viewport.removeEventListener('scroll', place);
      sheet.removeEventListener('focusin', onFocusIn);
      clear();
    };
  }, [sheet, overlay, footer]);

  return { setSheet, setOverlay, setFooter };
}
