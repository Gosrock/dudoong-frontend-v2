'use client';

import { overlay } from 'overlay-kit';
import type { KeyboardEvent } from 'react';

import type { HostContactType } from '@/api/host/schema';
import { HOST_CONTACT_OPTIONS } from '@/features/hosting/shared/model/host-fields';
import { BottomSheet } from '@/ui/components/BottomSheet/BottomSheet';
import { Icon } from '@/ui/icons/Icon';
import { Txt } from '@/ui/primitives/Txt';

import * as s from './ContactTypeSheet.css';

const TITLE = '연락처 유형을 선택해 주세요.';

/** ↑ ↓ · Home · End로 줄을 옮긴다(목록 안은 탭 한 번 — 고른 줄, 없으면 첫 줄로 들어온다) */
function moveFocus(e: KeyboardEvent<HTMLDivElement>) {
  const options = [...e.currentTarget.querySelectorAll<HTMLElement>('[role="option"]')];
  const at = options.findIndex((o) => o === document.activeElement);
  const next = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: options.length - 1 }[e.key];
  if (next === undefined) return;
  e.preventDefault();
  options[Math.min(Math.max(next, 0), options.length - 1)]?.focus();
}

/**
 * 연락처 유형 고르기 바텀시트 — GUI `2783:110000`(새 호스트 만들기 모바일, Design Sync #825) · `2991:69863`(공연 기본 정보 모바일, #904). 줄을 누르면 고르고 닫는다.
 * 시안은 다섯 줄이지만 앱에는 유튜브도 있어 여섯 줄이다(Q8)
 */
export function openContactTypeSheet(
  selected: HostContactType | null,
  onSelect: (type: HostContactType) => void,
) {
  overlay.open(({ isOpen, close, unmount }) => (
    <BottomSheet
      open={isOpen}
      onOpenChange={(open) => !open && close()}
      onExited={unmount}
      title={TITLE}
      titleSize="md"
      headGap="wide"
      bottomSpace={28}
      showClose={false}
    >
      <div role="listbox" aria-label={TITLE} className={s.list} onKeyDown={moveFocus}>
        {HOST_CONTACT_OPTIONS.map((o, i) => (
          <button
            key={o.type}
            type="button"
            role="option"
            aria-selected={o.type === selected}
            tabIndex={(selected ? o.type === selected : i === 0) ? 0 : -1}
            className={s.option}
            onClick={() => {
              onSelect(o.type);
              close();
            }}
          >
            <Txt typography="headingMd2">{o.label}</Txt>
            {o.type === selected && (
              <span className={s.check}>
                <Icon name="check" />
              </span>
            )}
          </button>
        ))}
      </div>
    </BottomSheet>
  ));
}
