import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { expect, fn, screen, userEvent, waitFor, within } from 'storybook/test';

import { playOverlayBasics } from '../../stories/overlayPlay';
import { Button } from '../Button/Button';
import { Popup, type PopupProps } from './Popup';

type DemoProps = Omit<PopupProps, 'open' | 'onOpenChange'> & { defaultOpen?: boolean };

function Demo({ defaultOpen = false, onConfirm, ...props }: DemoProps) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <>
      <Button onClick={() => setOpen(true)}>열기</Button>
      <Popup
        {...props}
        open={open}
        onOpenChange={setOpen}
        onConfirm={() => {
          onConfirm?.();
          setOpen(false);
        }}
      />
    </>
  );
}

const meta = {
  title: 'Components/Popup',
  component: Demo,
  args: {
    title: '주문 완료하기',
    description: '입금 하셨나요?\n확인을 누르면 즉시 호스트에게 주문이 전달됩니다.',
    onConfirm: fn(),
    onCancel: fn(),
  },
} satisfies Meta<typeof Demo>;
export default meta;

type Story = StoryObj<typeof meta>;

/** 확인 팝업 — [취소][확인]. alertdialog, 첫 포커스는 [취소] */
export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    await playOverlayBasics({
      canvasElement,
      trigger: '열기',
      name: '주문 완료하기',
      role: 'alertdialog',
    });
    const c = within(canvasElement);
    await userEvent.click(c.getByRole('button', { name: '열기' }));
    const dialog = await screen.findByRole('alertdialog', { name: '주문 완료하기' });
    await expect(dialog).toHaveAccessibleDescription(/입금 하셨나요/);
    await waitFor(() => expect(within(dialog).getByRole('button', { name: '취소' })).toHaveFocus());
    await userEvent.click(within(dialog).getByRole('button', { name: '확인' }));
    await expect(args.onConfirm).toHaveBeenCalled();
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
  },
};

export const Opened: Story = { args: { defaultOpen: true } };

/** 버튼 하나 */
export const ConfirmOnly: Story = { args: { defaultOpen: true, cancelLabel: null } };

/** 진행 중 — 버튼 잠금 + 스피너 20(디자인 시스템 `다이얼로그 - 로딩` `772:1180`) */
export const Loading: Story = {
  args: { defaultOpen: true, loading: true },
  play: async () => {
    const dialog = await screen.findByRole('alertdialog');
    const spinner = within(dialog).getByRole('button', { name: '확인' }).querySelector('svg');
    // 열림 애니메이션(scale) 중이라 화면 크기가 아니라 계산된 폭으로 본다
    await expect(spinner && getComputedStyle(spinner).width).toBe('20px');
    await expect(within(dialog).getByRole('button', { name: '확인' })).toBeDisabled();
    await expect(within(dialog).getByRole('button', { name: '취소' })).toBeDisabled();
    await userEvent.keyboard('{Escape}');
    await expect(screen.getByRole('alertdialog')).toBeInTheDocument();
  },
};

/** 확인만 막기(`confirmDisabled`) — 필수 선택 전(호스팅 구역 탭 메뉴). 취소는 그대로 */
export const ConfirmDisabled: Story = {
  args: { confirmDisabled: true },
  play: async ({ canvasElement, args }) => {
    const c = within(canvasElement);
    await userEvent.click(c.getByRole('button', { name: '열기' }));
    const dialog = await screen.findByRole('alertdialog', { name: '주문 완료하기' });
    await expect(within(dialog).getByRole('button', { name: '확인' })).toBeDisabled();
    await expect(within(dialog).getByRole('button', { name: '취소' })).toBeEnabled();
    await userEvent.click(within(dialog).getByRole('button', { name: '취소' }));
    await expect(args.onConfirm).not.toHaveBeenCalled();
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
  },
};

const isDesktop = () => window.matchMedia('(min-width: 1024px)').matches;

/**
 * 삭제(`intent="delete"`) — [확인]이 Warning(DS `다이얼로그_데스크탑` `Property 1=삭제` `843:375`, #185 · #187).
 * 모양은 Ready 확인 창(Q275): 모바일 · PC 모두 342 · 제목 16 · 본문 14 · 같은 폭 버튼, PC만 오른쪽 위 ✕(`1496:10812` "다이얼로그 + 닫기")
 */
export const Delete: Story = {
  args: {
    defaultOpen: true,
    intent: 'delete',
    title: '[얼리버드] 티켓을 삭제할까요?',
    description: '삭제한 티켓은 복구할 수 없어요.',
    confirmLabel: '삭제',
  },
  play: async () => {
    const dialog = await screen.findByRole('alertdialog');
    const confirm = within(dialog).getByRole('button', { name: '삭제' });
    // brand/accent — Coral-red 400
    await expect(getComputedStyle(confirm).backgroundColor).toBe('rgb(232, 66, 48)');
    const css = getComputedStyle(dialog);
    const title = within(dialog).getByText('[얼리버드] 티켓을 삭제할까요?');
    await expect(css.maxWidth).toBe('342px');
    await expect(getComputedStyle(title).fontSize).toBe('16px');
    // 본문 `Label/md` 14/500 보조색, 제목 아래 8(DS `758:1714` · `843:449`, #770)
    const body = getComputedStyle(within(dialog).getByText('삭제한 티켓은 복구할 수 없어요.'));
    await expect([body.fontSize, body.fontWeight, body.color]).toEqual([
      '14px',
      '500',
      'rgb(95, 94, 90)',
    ]);
    await expect(getComputedStyle(confirm).flexGrow).toBe('1');
    // ✕는 PC만(흐름 밖에 떠서 계산값은 flex)
    const close = within(dialog).getByRole('button', { name: '닫기', hidden: true });
    await expect(getComputedStyle(close).display).toBe(isDesktop() ? 'flex' : 'none');
  },
};

/**
 * PC만 [취소] 숨김(`hideCancelOnDesktop`) — 권한 변경 PC `1496:10331`: ✕ + 확인 하나 꽉 참. 모바일은 [취소][확인](`1422:1121`)
 */
export const HideCancelOnDesktop: Story = {
  args: {
    defaultOpen: true,
    hideCancelOnDesktop: true,
    title: '멤버 권한 변경',
    description: '멤버의 권한이 다음과 같이 변경됩니다.',
    confirmLabel: '변경하기',
  },
  play: async () => {
    const dialog = await screen.findByRole('alertdialog');
    // 숨은 버튼은 접근 이름이 비어 글자로 찾는다. 버튼 줄의 flex 항목이라 계산값은 flex
    const cancel = within(dialog).getByText('취소').closest('button');
    await expect(cancel && getComputedStyle(cancel).display).toBe(isDesktop() ? 'none' : 'flex');
    // 첫 포커스는 확인 버튼이 아니다 — PC는 ✕, 모바일은 [취소]
    const close = within(dialog).getByRole('button', { name: '닫기', hidden: true });
    await waitFor(() => expect(isDesktop() ? close : cancel).toHaveFocus());
  },
};

/**
 * 입금 확인 창 `variant="summary"`(GUI `567:9756`, R1e): 342 · 회색 판 · 안쪽 16 · ✕ · 버튼 하나(Large).
 * 본문에는 화면이 흰 카드를 넣는다
 */
export const Summary: Story = {
  args: {
    variant: 'summary',
    confirmLabel: '주문 완료하기',
    children: (
      <div
        style={{
          height: 120,
          borderRadius: 12,
          background: '#ffffff',
          border: '1px solid #dddcda',
        }}
      />
    ),
  },
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: '열기' }));
    const dialog = await screen.findByRole('alertdialog', { name: '주문 완료하기' });
    await waitFor(() => expect(dialog).toBeVisible());
    await expect(within(dialog).queryByRole('button', { name: '취소' })).toBeNull();
    const css = getComputedStyle(dialog);
    await expect(css.paddingTop).toBe('16px');
    await expect(css.maxWidth).toBe('342px');
    await userEvent.click(within(dialog).getByRole('button', { name: '닫기' }));
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
  },
};
