/** 누른 뒤 스크롤이 한 번도 없으면(이미 그 자리) 이만큼 뒤 끝난 것으로 본다 */
const NO_SCROLL_MS = 1000;
/** `scrollend`가 없는 브라우저(예전 Safari) — 스크롤 이벤트가 이만큼 멈추면 옮기기가 끝난 것으로 본다 */
const SCROLL_IDLE_MS = 150;
/** 사용자가 직접 움직이기 시작했다는 신호(`pointerdown`은 터치 포함). 신호가 없는 스크롤바 · iOS 상태 줄은 `onScroll`이 가려낸다 */
const USER_INPUT = ['wheel', 'pointerdown', 'keydown'] as const;

/** 요소 머리가 `scrollIntoView({ block: 'start' })`로 가는 문서 자리 — 페이지 끝이면 거기까지만 */
function scrollTargetOf(el: HTMLElement) {
  const root = document.documentElement;
  const space =
    (parseFloat(getComputedStyle(el).scrollMarginTop) || 0) +
    (parseFloat(getComputedStyle(root).scrollPaddingTop) || 0);
  const top = el.getBoundingClientRect().top + window.scrollY - space;
  return Math.max(0, Math.min(top, root.scrollHeight - window.innerHeight));
}

/**
 * 요소 머리를 화면 위로 옮기고, **사용자가 움직이기 전까지** 그 자리에 붙들어 둔다. 부드러운 스크롤은 부를 때의 자리를 목적지로
 * 굳혀서, 옮기는 사이 위쪽 높이가 바뀌면(늦게 온 티켓 목록 · 크기 없는 본문 이미지) 그만큼 어긋난 곳에서 멈춘다.
 *
 * - 옮기는 중 요소 자리가 바뀌면 새 자리로 다시 옮긴다. 멈춘 뒤 바뀌면 바로 맞춘다(스크롤 앵커링이 없는 브라우저).
 * - 도착하기 전에 온 끝 신호는 믿지 않고 이어서 옮긴다 — 누르기 직전 스크롤의 `scrollend`가 누른 뒤에 오거나, 느린 기기에서 스크롤
 *   이벤트가 잠깐 끊긴다.
 * - 사용자 입력이 있거나, 높이 변화 없이 옮기는 중 목적지에서 멀어지거나 멈춘 뒤 자리가 달라지면(스크롤바 · 화면 읽기 도구 · 다른
 *   코드의 스크롤) 더는 맞추지 않는다.
 * - 문서가 스크롤되는 화면 전용(안쪽 스크롤 영역은 목적지 계산이 다르다).
 * - `onMoving` — 옮기기 시작(true) · 끝(false).
 *
 * @returns 모두 그만두고 리스너를 뗀다
 */
export function scrollToAndHold(
  el: HTMLElement,
  behavior: ScrollBehavior,
  onMoving: (moving: boolean) => void,
) {
  let moving = false;
  let holding = true;
  let timer: ReturnType<typeof setTimeout> | undefined;
  /** 마지막으로 본 값 — 문서 안 자리 · 화면 안 자리 · 문서 높이 · 목적지까지 남은 거리 */
  let docTop = 0;
  let viewTop = 0;
  let docHeight = 0;
  let distance = 0;
  /** 마지막으로 옮기기를 부른 때의 스크롤 위치 */
  let startY = 0;

  const distanceToTarget = () => Math.abs(window.scrollY - scrollTargetOf(el));
  const remember = () => {
    viewTop = el.getBoundingClientRect().top;
    docTop = viewTop + window.scrollY;
    docHeight = document.documentElement.scrollHeight;
    distance = distanceToTarget();
  };
  const finish = () => {
    moving = false;
    clearTimeout(timer);
    onMoving(false);
  };
  const startMoving = (how: ScrollBehavior) => {
    remember();
    if (!moving) {
      moving = true;
      onMoving(true);
    }
    clearTimeout(timer);
    timer = setTimeout(finish, NO_SCROLL_MS);
    startY = window.scrollY;
    el.scrollIntoView({ behavior: how, block: 'start' });
  };
  const atTarget = () => distanceToTarget() <= 1;
  const settle = () => {
    if (!moving) return;
    if (holding && !atTarget()) {
      startMoving(behavior);
      return;
    }
    finish();
    remember();
  };
  // 다시 부르면 끊긴 앞 스크롤의 `scrollend`가 온다 — 부른 뒤 움직이지 않았으면 그것이다(믿고 또 부르면 iOS Safari에서 되풀이된다)
  const onScrollEnd = () => {
    if (atTarget() || !holding || Math.abs(window.scrollY - startY) >= 1) settle();
  };
  const onScroll = () => {
    const sameHeight = document.documentElement.scrollHeight === docHeight;
    if (moving) {
      clearTimeout(timer);
      timer = setTimeout(settle, SCROLL_IDLE_MS);
      const left = distanceToTarget();
      if (holding && sameHeight && left > distance + 1) letGo();
      distance = left;
    } else if (holding && sameHeight && Math.abs(el.getBoundingClientRect().top - viewTop) > 1) {
      letGo();
    }
  };
  const onResize = () => {
    if (!moving) {
      if (atTarget()) remember();
      else {
        startMoving('auto');
        remember(); // 'auto'는 부르자마자 옮겨진다 — 옮긴 뒤의 값으로
      }
      return;
    }
    const top = el.getBoundingClientRect().top + window.scrollY;
    if (Math.abs(top - docTop) >= 1) startMoving(behavior);
  };
  const resize = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(onResize);
  const letGo = () => {
    holding = false;
    resize?.disconnect();
    for (const type of USER_INPUT) window.removeEventListener(type, letGo, true);
  };

  for (const type of USER_INPUT)
    window.addEventListener(type, letGo, { capture: true, passive: true });
  window.addEventListener('scrollend', onScrollEnd);
  window.addEventListener('scroll', onScroll, { passive: true });
  startMoving(behavior);
  resize?.observe(document.body);

  return () => {
    letGo();
    window.removeEventListener('scrollend', onScrollEnd);
    window.removeEventListener('scroll', onScroll);
    if (moving) finish();
  };
}
