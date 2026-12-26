import type { Locator } from '@playwright/test';

/**
 * 카드를 넘긴 뒤 캐러셀이 멈추고 카드가 커지는 전환이 끝날 때까지 기다린다.
 * 도중에 누르면 Playwright가 누를 곳을 찾느라 캐러셀을 끝까지 민다(실제 마우스 입력은 그대로).
 */
export const settleCarousel = (item: Locator) =>
  item.evaluate(async (el) => {
    const root = el.parentElement!;
    let last = -1;
    let still = 0;
    // 다섯 프레임 연속 같은 자리면 멈춘 것
    while (still < 5) {
      await new Promise(requestAnimationFrame);
      still = root.scrollLeft === last ? still + 1 : 0;
      last = root.scrollLeft;
    }
    await Promise.all(el.getAnimations({ subtree: true }).map((a) => a.finished));
  });
