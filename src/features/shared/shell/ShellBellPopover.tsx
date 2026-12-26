'use client';

import * as Popover from '@radix-ui/react-popover';
import { type ComponentType, type MouseEvent, useEffect, useRef, useState } from 'react';

import { browserLocation } from '@/features/shared/auth/model/browser-location';
import { ScreenLoader } from '@/ui/components/Loader/Loader';
import { breakpoints } from '@/ui/theme/breakpoints';

import type { ShellMenuState } from './model/useShellMenu';
import * as s from './ShellBellPopover.css';
import { ShellBell } from './ShellParts';

type Panel = ComponentType<{ onNavigate: () => void }>;

/**
 * PC 상단 바의 벨 — 누르면 아래에 알림함 팝오버(GUI `2615:12730` 1440 · `2633:7060` 1024, Design Sync #721). 관객 · 호스팅 셸이 같이 쓴다.
 *
 * - 벨은 링크(`/mypage/notifications`) 그대로다 — ⌘/Ctrl 누르기 · 가운데 누르기는 새 탭으로 연다. 상단 바는 CSS로 1024부터만 보이므로
 *   (모바일 · 드로어의 벨은 `ShellBell`) 폭을 JS로 판정하지 않는다
 * - 이미 알림함 화면이면 팝오버를 열지 않는다 — 같은 목록이 두 겹이 된다(🤖). 링크 그대로 그 화면의 처음으로 간다
 * - 닫기: Esc · 바깥 · 벨 다시 누르기 · 알림을 눌러 이동 · 뒤로가기 · 폭이 1024 아래로 줄 때. 프로필 메뉴처럼 기록을 쌓지 않는다(patterns §6)
 * - 알림 목록은 누를 때 불러온다 — 셸은 모든 화면에 떠 있어 첫 번들을 가볍게 둔다. 못 불러오면 알림함 화면으로 간다
 */
export function ShellBellPopover({ state }: { state: ShellMenuState & { status: 'ready' } }) {
  const [open, setOpen] = useState(false);
  const [Panel, setPanel] = useState<Panel | null>(null);
  const bellRef = useRef<HTMLAnchorElement>(null);
  const { href } = state.menu.bell;

  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    const desktop = window.matchMedia(`(min-width: ${breakpoints.desktop}px)`);
    // 1024 이상으로 남은 채 오는 change(캡처 · 화면 배율이 잠깐 바뀔 때)는 닫지 않는다
    const onWidth = () => !desktop.matches && close();
    desktop.addEventListener('change', onWidth);
    window.addEventListener('popstate', close);
    return () => {
      desktop.removeEventListener('change', onWidth);
      window.removeEventListener('popstate', close);
    };
  }, [open]);

  const onBellClick = (e: MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (!open && window.location.pathname === href) return;
    e.preventDefault();
    setOpen(!open);
    if (Panel) return;
    void import('@/features/shared/notification/NotificationPopover').then(
      (m) => setPanel(() => m.NotificationPopover),
      () => browserLocation.assign(href),
    );
  };

  return (
    // 여는 것은 `onBellClick`만 한다 — Radix가 여는 요청(새 탭으로 연 누르기 등)은 받지 않는다
    <Popover.Root open={open} onOpenChange={(next) => !next && setOpen(false)}>
      <Popover.Trigger asChild onClick={onBellClick}>
        {/* `Trigger`가 버튼용으로 주는 `type`은 링크에 붙이지 않는다 */}
        <ShellBell ref={bellRef} state={state} type={undefined} />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          side="bottom"
          align="end"
          // 벨(40, 바 58 가운데) 아래 49 → 팝오버 위 70
          sideOffset={21}
          collisionPadding={16}
          aria-label="알림함"
          className={s.content}
          onOpenAutoFocus={(e) => {
            // 목록은 뒤에 온다 — 처음 누를 때와 다시 열 때 모두 팝오버 자체에 초점을 둔다
            e.preventDefault();
            if (e.currentTarget instanceof HTMLElement) e.currentTarget.focus();
          }}
          onCloseAutoFocus={(e) => {
            e.preventDefault();
            // 바깥을 눌러 닫으면 누른 곳이 초점을 가져간 뒤에 본다 — 아무것도 갖지 않았을 때만 벨로 돌려준다
            setTimeout(() => {
              const at = document.activeElement;
              if (!at || at === document.body) bellRef.current?.focus({ preventScroll: true });
            });
          }}
        >
          {Panel ? <Panel onNavigate={() => setOpen(false)} /> : <ScreenLoader />}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
