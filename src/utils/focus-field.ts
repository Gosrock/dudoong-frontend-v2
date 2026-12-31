/** 칸과 바 사이에 남기는 여백(px) */
const ROOM = 16;

/**
 * 칸이 고정 상단 바와 하단 바 사이에 다 보이는지. 위는 문서 `scroll-padding-top`(global.css — 바 + 공지 배너 높이),
 * 아래는 `bottomBar`의 윗변(없으면 화면 끝)까지다.
 */
function isInView(el: HTMLElement, bottomBar?: HTMLElement | null) {
  const { top, bottom } = el.getBoundingClientRect();
  const start = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
  const end = bottomBar?.getBoundingClientRect().top ?? window.innerHeight;
  return top >= start + ROOM && bottom <= end - ROOM;
}

/**
 * 고쳐야 할 칸으로 데려간다 — 보이지 않으면 화면 가운데로 스크롤하고 포커스를 옮긴다. 브라우저의 포커스 스크롤에 맡기지 않는다:
 * 고정 바 뒤에 숨은 칸도 "보인다"로 치고, iOS Safari는 버튼(라디오 · 체크박스)에 포커스해도 화면을 옮기지 않는 때가 있다.
 */
export function focusField(
  el: HTMLElement,
  { bottomBar }: { bottomBar?: HTMLElement | null } = {},
) {
  if (!isInView(el, bottomBar)) {
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
  }
  el.focus({ preventScroll: true });
}
