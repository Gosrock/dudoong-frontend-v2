import { expect, type Locator } from '@playwright/test';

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

/**
 * 티켓 묶음 카드를 가운데로 넘긴다(이미 가운데면 누르지 않는다). QR은 열지 않는다.
 * `click()`을 쓰지 않는다 — 화면 밖 카드를 보이게 하려고 캐러셀을 먼저 스크롤하는데, 스크롤이 곧 "지금 카드"를 바꿔서
 * 그 뒤에 들어간 클릭이 가운데 카드를 누른 것이 되어 입장 QR 층을 연다(가끔만 — 다시 그리기가 클릭보다 빠를 때).
 */
export async function centerCard(item: Locator) {
  await settleCarousel(item);
  if ((await item.getAttribute('data-active')) !== 'true')
    await item.getByRole('button').dispatchEvent('click');
  await expect(item).toHaveAttribute('data-active', 'true');
  await settleCarousel(item);
}

/**
 * 입장 QR 층에서 n번째 티켓으로 넘긴다. PC는 옆 카드가 안 보여 [다음 티켓] 버튼(GUI 2322:89404), 모바일은 옆에 걸친 카드.
 * 층의 캐러셀도 같은 성질이라 `click()`이 먼저 스크롤하면 누르려던 버튼이 사라진다 — 화면에 보이는 부분을 마우스로 바로 누른다.
 */
export async function toLayerTicket(layer: Locator, n: number) {
  const page = layer.page();
  const { width } = page.viewportSize()!;
  const item = layer.locator('[data-carousel-item]').nth(n - 1);
  await settleCarousel(item);
  if (width >= 1024) {
    await layer.getByRole('button', { name: '다음 티켓' }).click();
  } else {
    const side = layer.getByRole('button', { name: `${n}번째 티켓으로` });
    await expect(side).toBeInViewport();
    const box = (await side.boundingBox())!;
    const x = (Math.max(box.x, 0) + Math.min(box.x + box.width, width)) / 2;
    await page.mouse.click(x, box.y + box.height / 2);
  }
  await expect(item).toHaveAttribute('data-active', 'true');
  await settleCarousel(item);
}
