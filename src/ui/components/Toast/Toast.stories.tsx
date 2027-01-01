import type { Meta, StoryObj } from '@storybook/react-vite';
import { Activity } from 'react';
import { expect, screen, userEvent, waitFor, within } from 'storybook/test';

import { Icon } from '../../icons/Icon';
import { Flex } from '../../primitives/Flex';
import { Button } from '../Button/Button';
import { Fab } from '../Fab/Fab';
import { FAB_HIDDEN_ATTR } from '../Fab/fab-attrs';
import { toast, ToastBottomArea, Toaster, ToastNarrowArea } from './Toast';

function Demo() {
  return (
    <Flex gap={2}>
      <Button onClick={() => toast('새로운 공연이 추가되었습니다!')}>토스트</Button>
      <Button
        variant="secondary"
        onClick={() => toast('잠시 후 다시 시도해 주세요', { id: 'dup' })}
      >
        같은 id 토스트
      </Button>
      <Button
        variant="secondary"
        onClick={() => toast('링크가 클립보드에 복사되었습니다!', { position: 'top' })}
      >
        위 자리 토스트
      </Button>
      <Button
        variant="secondary"
        onClick={() =>
          toast('티켓은 한 주문당 한 종류만 구매할 수 있습니다.', {
            tone: 'danger',
            description: '다른 티켓의 구매를 원하실 경우 티켓 선택을 취소해주세요.',
            position: 'top',
          })
        }
      >
        경고 토스트
      </Button>
      <Toaster />
    </Flex>
  );
}

const meta = { title: 'Components/Toast', component: Demo } satisfies Meta<typeof Demo>;
export default meta;

type Story = StoryObj<typeof meta>;

/** Figma Toast popup `303:2665` — 358×54, 가운데 정렬, 성공·에러 구분 없음. 같은 id는 하나만 뜬다 */
export const Default: Story = {
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await userEvent.click(c.getByRole('button', { name: '토스트' }));
    const first = await screen.findByText('새로운 공연이 추가되었습니다!');
    await waitFor(() => expect(first).toBeVisible());
    await userEvent.click(c.getByRole('button', { name: '같은 id 토스트' }));
    await userEvent.click(c.getByRole('button', { name: '같은 id 토스트' }));
    await screen.findByText('잠시 후 다시 시도해 주세요');
    await expect(screen.getAllByText('잠시 후 다시 시도해 주세요')).toHaveLength(1);
  },
};

function FabDemo({ hidden = false, message }: { hidden?: boolean; message: string }) {
  return (
    <>
      <Button onClick={() => toast(message)}>토스트</Button>
      <Fab
        icon={<Icon name="add" />}
        aria-label="새 티켓 만들기"
        style={{ position: 'fixed', right: 24, bottom: 24 }}
        {...(hidden ? { [FAB_HIDDEN_ATTR]: '' } : {})}
      />
      <Toaster />
    </>
  );
}

const toasterBottom = () =>
  getComputedStyle(document.querySelector('[data-sonner-toaster]') as HTMLElement).bottom;

/**
 * 모바일(~1023)에 FAB가 있으면 토스트가 그 위 16으로(GUI `958:20841` — 아래 24 + FAB 56 + 16 = 96, I-h2).
 * PC는 FAB가 오른쪽 끝이라 그대로
 */
export const AboveFab: Story = {
  render: () => <FabDemo message="티켓 판매를 중단했어요." />,
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: '토스트' }));
    await screen.findByText('티켓 판매를 중단했어요.');
    if (window.innerWidth < 1024) await waitFor(() => expect(toasterBottom()).toBe('96px'));
  },
};

/** 그려 두고 숨긴 FAB(`data-fab-hidden` — 맨 위로 버튼의 스크롤 전)는 토스트를 올리지 않는다 */
export const HiddenFab: Story = {
  render: () => <FabDemo hidden message="티켓 판매를 다시 시작했어요." />,
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: '토스트' }));
    await screen.findByText('티켓 판매를 다시 시작했어요.');
    if (window.innerWidth <= 600) await waitFor(() => expect(toasterBottom()).toBe('16px'));
  },
};

/** 위 자리(링크 복사 — GUI `908:21508`): 기본 모양 그대로(흰 판 · 회색 테두리 · 모서리 12 · 높이 54), 머리 아래(위 93) */
export const Top: Story = {
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: '위 자리 토스트' }));
    const item = await screen.findByText('링크가 클립보드에 복사되었습니다!');
    const el = item.closest('[data-sonner-toast]') as HTMLElement;
    await waitFor(() => expect(el.getAttribute('data-y-position')).toBe('top'));
    const css = getComputedStyle(el);
    await expect(css.backgroundColor).toBe('rgb(255, 255, 255)');
    await expect(css.borderTopColor).toBe('rgb(142, 141, 137)');
    await expect(css.borderTopLeftRadius).toBe('12px');
    await expect(Math.round(el.offsetHeight)).toBe(54);
  },
};

/** 화면이 정한 모바일 자리(`ToastBottomArea`) — FAB가 있어도 이 값이 이긴다(멤버 화면 `1422:1164` 106) */
export const BottomArea: Story = {
  render: () => (
    <>
      <ToastBottomArea bottom={106} />
      <FabDemo message="멤버의 권한을 변경하였습니다." />
    </>
  ),
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: '토스트' }));
    await screen.findByText('멤버의 권한을 변경하였습니다.');
    if (window.innerWidth < 1024) await waitFor(() => expect(toasterBottom()).toBe('106px'));
  },
};

/**
 * 터치한 알림도 시간이 지나면 사라진다(#803) — 터치 뒤 브라우저가 만드는 마우스 이벤트를 막아, sonner가 "마우스가 올라와 있음"으로
 * 보고 시간을 멈추지 않게 한다. 실제 터치로 사라지는 것까지는 QA `HE-4`(모바일)가 본다
 */
export const Touched: Story = {
  render: () => <FabDemo hidden message="터치해도 사라져요" />,
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: '토스트' }));
    const item = await screen.findByText('터치해도 사라져요');
    const end = new Event('touchend', { bubbles: true, cancelable: true });
    item.dispatchEvent(end);
    await expect(end.defaultPrevented).toBe(true);
  },
};

/** 숨은 화면(Activity) 안에서 만들어진 자리 표시는 지금 화면의 토스트를 옮기지 않는다 */
export const HiddenBottomArea: Story = {
  render: () => (
    <>
      <Activity mode="hidden">
        <ToastBottomArea bottom={97} />
      </Activity>
      <FabDemo hidden message="저장했어요" />
    </>
  ),
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: '토스트' }));
    await screen.findByText('저장했어요');
    await expect(document.querySelector('[data-toast-bottom]')).toBeNull();
    if (window.innerWidth <= 600) await waitFor(() => expect(toasterBottom()).toBe('16px'));
  },
};

/** 경고 토스트(GUI 공연 상세 "다른 티켓 선택" `759:22289`): 연한 빨강 판 · 빨강 제목 16 Bold + 설명 12 · 모서리 16 · 왼쪽 정렬 · 머리 아래 */
export const Danger: Story = {
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: '경고 토스트' }));
    const title = await screen.findByText('티켓은 한 주문당 한 종류만 구매할 수 있습니다.');
    await screen.findByText('다른 티켓의 구매를 원하실 경우 티켓 선택을 취소해주세요.');
    const el = title.closest('[data-sonner-toast]') as HTMLElement;
    await waitFor(() => expect(el.getAttribute('data-y-position')).toBe('top'));
    const css = getComputedStyle(el);
    await expect(css.backgroundColor).toBe('rgb(254, 237, 236)');
    await expect(css.color).toBe('rgb(232, 66, 48)');
    await expect(css.fontWeight).toBe('700');
    await expect(css.borderTopLeftRadius).toBe('16px');
  },
};

const toastWidth = (text: string) =>
  (screen.getByText(text).closest('[data-sonner-toast]') as HTMLElement).getBoundingClientRect()
    .width;

/** 폭 — DS 358(모바일 390에서 좌우 16, 그보다 넓으면 358) */
export const Width: Story = {
  render: () => (
    <>
      <Button onClick={() => toast('공연을 등록했어요.')}>토스트</Button>
      <Toaster />
    </>
  ),
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: '토스트' }));
    await screen.findByText('공연을 등록했어요.');
    const expected = window.innerWidth <= 600 ? window.innerWidth - 32 : 358;
    await waitFor(() => expect(toastWidth('공연을 등록했어요.')).toBe(expected));
  },
};

/**
 * 좁은 토스트(`ToastNarrowArea`) — 호스트 홈 Ready(`1522:35609`)가 DS 358을 342로 덮어씀(FIGMA-CUSTOM). 멤버 화면은 #568로 358.
 * 모바일 390에서 좌우 24
 */
export const Narrow: Story = {
  render: () => (
    <>
      <ToastNarrowArea />
      <Button onClick={() => toast('멤버를 삭제했어요.')}>토스트</Button>
      <Toaster />
    </>
  ),
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: '토스트' }));
    await screen.findByText('멤버를 삭제했어요.');
    const expected = window.innerWidth <= 600 ? window.innerWidth - 48 : 342;
    await waitFor(() => expect(toastWidth('멤버를 삭제했어요.')).toBe(expected));
  },
};
